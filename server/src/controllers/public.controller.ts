import type { Request, Response } from 'express'
import { CATEGORY_LABEL } from '@shared/labels'
import { orderSummaryName } from '@shared/order-rules'
import { normalizeWhatsapp } from '@shared/phone'
import { cached } from '../lib/cache'
import { AppError, parse } from '../lib/errors'
import { ok } from '../lib/http'
import { prisma } from '../lib/prisma'
import { dateOnlyToDb, toProduct } from '../lib/serialize'
import { assertImageContents } from '../middleware/upload'
import { isOwnImageUrl, uploadImages } from '../services/cloudinary.service'
import { EXPIRED_REASON, expireUnpaidOrders, getOrderStatus, getOrderSummary, withUniqueCode } from '../services/order.service'
import { getPublicSetting } from '../services/setting.service'
import {
  checkOrderSchema,
  makeCreateOrderSchema,
  makeProofSchema,
  orderCodeParam,
  productQuerySchema,
} from '../validators'

// GET /api/products — hanya produk terpublikasi, tersedia lebih dulu lalu terlaris (cache 60 detik)
export async function listProducts(req: Request, res: Response) {
  const query = parse(productQuerySchema, req.query)
  const key = `catalog:list:${query.category ?? ''}:${query.occasion ?? ''}:${query.q?.toLowerCase() ?? ''}`
  const products = await cached(key, async () =>
    (
      await prisma.product.findMany({
        where: {
          isPublished: true,
          ...(query.category ? { category: query.category } : {}),
          ...(query.occasion ? { occasions: { has: query.occasion } } : {}),
          ...(query.q
            ? {
                OR: [
                  { name: { contains: query.q, mode: 'insensitive' } },
                  { description: { contains: query.q, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        orderBy: [{ isAvailable: 'desc' }, { soldCount: 'desc' }, { createdAt: 'desc' }],
      })
    ).map(toProduct),
  )
  ok(res, products)
}

// GET /api/products/:slug
export async function getProduct(req: Request, res: Response) {
  const slug = String(req.params.slug).slice(0, 120)
  const product = await cached(`catalog:detail:${slug}`, () =>
    prisma.product.findFirst({ where: { slug, isPublished: true } }),
  )
  if (!product) throw new AppError('NOT_FOUND', 'Produk tidak ditemukan atau sudah tidak dijual.')
  ok(res, toProduct(product))
}

// GET /api/settings — alamat, jam buka, nomor WhatsApp toko
export async function getSettings(_req: Request, res: Response) {
  ok(res, await cached('catalog:settings', getPublicSetting))
}

// POST /api/uploads/references — maksimal 3 gambar referensi desain
export async function uploadReferences(req: Request, res: Response) {
  const files = (req.files as Express.Multer.File[] | undefined) ?? []
  if (files.length === 0) throw new AppError('UPLOAD_FAILED', 'Pilih minimal satu gambar referensi.')
  assertImageContents(files)
  ok(res, { urls: await uploadImages(files, 'references') }, 201)
}

// POST /api/orders — pesanan produk siap jadi atau custom
export async function createOrder(req: Request, res: Response) {
  const data = parse(makeCreateOrderSchema(), req.body)
  if (data.referenceImageUrls.some((u) => !isOwnImageUrl(u))) {
    throw new AppError('VALIDATION_ERROR', 'Gambar referensi harus diunggah lewat formulir pemesanan.')
  }

  let productName: string
  let unitPrice = 0
  let quantity = 1
  let productId: string | null = null
  let items: { productId: string; productNameSnapshot: string; quantity: number; unitPrice: number }[] = []
  if (data.type === 'PRODUK') {
    const found = await prisma.product.findMany({ where: { id: { in: data.items.map((i) => i.productId) }, isPublished: true } })
    items = data.items.map((line, index) => {
      const product = found.find((p) => p.id === line.productId)
      const field = `items.${index}.productId`
      if (!product) throw new AppError('NOT_FOUND', 'Produk tidak ditemukan. Silakan pilih produk lain.', { [field]: 'Produk tidak ditemukan.' })
      if (!product.isAvailable) {
        throw new AppError('PRODUCT_UNAVAILABLE', `Maaf, ${product.name} sedang habis dan belum bisa dipesan.`, { [field]: 'Produk sedang habis.' })
      }
      // Harga diambil dari database saat pesanan dibuat, bukan dari kiriman browser
      return { productId: product.id, productNameSnapshot: product.name, quantity: line.quantity, unitPrice: product.price }
    })
    // Kolom produk di Order menjadi ringkasan; rinciannya ada di OrderItem
    productName = orderSummaryName(items.map((i) => i.productNameSnapshot))
    productId = items[0].productId
    quantity = items.reduce((sum, i) => sum + i.quantity, 0)
    unitPrice = items.length === 1 ? items[0].unitPrice : 0
  } else {
    productName = `Custom: ${CATEGORY_LABEL[data.customBaseCategory!]}`
  }
  const totalPrice = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
  const isCustom = data.type === 'CUSTOM'

  const order = await withUniqueCode((code) =>
    prisma.order.create({
      data: {
        code,
        type: data.type,
        source: 'ONLINE',
        productId,
        productNameSnapshot: productName,
        quantity,
        unitPrice,
        // Pesanan custom dibuat dengan harga awal Rp 0 (Menunggu Estimasi)
        totalPrice,
        items: { create: items },
        customBaseCategory: isCustom ? data.customBaseCategory : null,
        customFlowerType: isCustom ? data.customFlowerType : null,
        customColor: isCustom ? data.customColor : null,
        customShape: isCustom ? data.customShape : null,
        customNotes: isCustom ? data.customNotes : null,
        referenceText: data.referenceText ?? null,
        referenceImageUrls: data.referenceImageUrls,
        customerName: data.customerName,
        customerPhone: normalizeWhatsapp(data.customerPhone),
        pickupDate: dateOnlyToDb(data.pickupDate),
        pickupTime: data.pickupTime,
        method: data.method,
        deliveryAddress: data.method === 'DIANTAR' ? data.deliveryAddress : null,
        cardMessage: data.cardMessage ?? null,
      },
    }),
  )
  // Tidak ada WhatsApp otomatis di sini: nomor pemesan belum terbukti asli. Pelanggan menghubungi toko setelah mengunggah bukti.
  ok(res, { code: order.code }, 201)
}

// GET /api/orders/:code — ringkasan & instruksi bayar
export async function orderSummary(req: Request, res: Response) {
  const code = parse(orderCodeParam, req.params.code)
  ok(res, await getOrderSummary(code))
}

// POST /api/orders/:code/check — cek status dengan kode + nomor WhatsApp
export async function checkOrder(req: Request, res: Response) {
  const code = parse(orderCodeParam, req.params.code)
  const { phone } = parse(checkOrderSchema, req.body)
  ok(res, await getOrderStatus(code, normalizeWhatsapp(phone)))
}

// POST /api/orders/:code/proofs — unggah bukti transfer (status tidak berubah sampai admin memverifikasi)
export async function uploadProof(req: Request, res: Response) {
  const code = parse(orderCodeParam, req.params.code)
  const data = parse(makeProofSchema(), req.body)
  const file = req.file
  if (!file) throw new AppError('VALIDATION_ERROR', 'Pilih foto bukti transfer.', { file: 'Pilih foto bukti transfer.' })
  assertImageContents([file])

  await expireUnpaidOrders()
  const order = await prisma.order.findUnique({ where: { code }, include: { statusLogs: { orderBy: { createdAt: 'desc' }, take: 1 } } })
  if (!order) throw new AppError('NOT_FOUND', 'Pesanan dengan kode ini tidak ditemukan.')
  if (order.orderStatus === 'DIBATALKAN') {
    const expired = order.statusLogs[0]?.reason === EXPIRED_REASON
    throw new AppError(
      'FORBIDDEN',
      expired
        ? `Pesanan ini dibatalkan otomatis karena ${EXPIRED_REASON.charAt(0).toLowerCase()}${EXPIRED_REASON.slice(1)} Silakan buat pesanan baru.`
        : 'Pesanan ini sudah dibatalkan sehingga bukti transfer tidak dapat dikirim.',
    )
  }
  if (order.paymentStatus === 'LUNAS') throw new AppError('FORBIDDEN', 'Pembayaran pesanan ini sudah lunas.')

  const [imageUrl] = await uploadImages([file], 'proofs')
  const proof = await prisma.paymentProof.create({
    data: { orderId: order.id, imageUrl, amount: data.amount, transferAt: dateOnlyToDb(data.transferAt) },
  })
  ok(res, { id: proof.id }, 201)
}
