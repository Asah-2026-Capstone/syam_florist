import type { Request, Response } from 'express'
import { CUSTOM_KIND_LABEL, CUSTOM_SIZE_LABEL } from '@shared/labels'
import { orderCodePrefix } from '@shared/order-code'
import { hasFixedPrice } from '@shared/custom-estimate'
import { orderSummaryName, proofUploadDeadline } from '@shared/order-rules'
import { normalizeWhatsapp } from '@shared/phone'
import { cached } from '../lib/cache'
import { AppError, parse } from '../lib/errors'
import { ok } from '../lib/http'
import { prisma } from '../lib/prisma'
import { dateOnlyToDb, toProduct } from '../lib/serialize'
import { assertImageContents } from '../middleware/upload'
import { isOwnImageUrl, uploadImages } from '../services/cloudinary.service'
import { buildCustomItem, getCustomOptions } from '../services/custom.service'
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

// GET /api/custom/options — bunga & warna aktif serta tarif pesanan custom (cache 60 detik)
export async function customOptions(_req: Request, res: Response) {
  ok(res, await getCustomOptions())
}

// POST /api/uploads/references — maksimal 3 gambar referensi desain
export async function uploadReferences(req: Request, res: Response) {
  const files = (req.files as Express.Multer.File[] | undefined) ?? []
  if (files.length === 0) throw new AppError('UPLOAD_FAILED', 'Pilih minimal satu gambar referensi.')
  assertImageContents(files)
  ok(res, { urls: await uploadImages(files, 'references') }, 201)
}

// POST /api/orders — produk katalog, rangkaian custom, atau campuran keduanya.
// Ada minimal satu item custom → seluruh pesanan mengikuti alur custom (Menunggu Harga),
// kecuali semua rangkaian custom berharga pasti (buket bunga tanpa "bunga lain"): langsung menunggu pembayaran.
export async function createOrder(req: Request, res: Response) {
  const data = parse(makeCreateOrderSchema(), req.body)
  if (data.referenceImageUrls.some((u) => !isOwnImageUrl(u))) {
    throw new AppError('VALIDATION_ERROR', 'Gambar referensi harus diunggah lewat formulir pemesanan.')
  }

  const found = data.items.length
    ? await prisma.product.findMany({ where: { id: { in: data.items.map((i) => i.productId) }, isPublished: true } })
    : []
  const items = data.items.map((line, index) => {
    const product = found.find((p) => p.id === line.productId)
    const field = `items.${index}.productId`
    if (!product) throw new AppError('NOT_FOUND', 'Produk tidak ditemukan. Silakan pilih produk lain.', { [field]: 'Produk tidak ditemukan.' })
    if (!product.isAvailable) {
      throw new AppError('PRODUCT_UNAVAILABLE', `Maaf, ${product.name} sedang habis dan belum bisa dipesan.`, { [field]: 'Produk sedang habis.' })
    }
    // Harga diambil dari database saat pesanan dibuat, bukan dari kiriman browser
    return { productId: product.id, productNameSnapshot: product.name, quantity: line.quantity, unitPrice: product.price }
  })
  const customItems: Awaited<ReturnType<typeof buildCustomItem>>['data'][] = []
  for (const [index, input] of data.customItems.entries()) {
    customItems.push((await buildCustomItem(input, `customItems.${index}`)).data)
  }
  // Harga pasti: harga final rangkaian = harga yang dilihat pelanggan, tanpa menunggu admin
  const fixedPrice = customItems.length > 0 && data.customItems.every(hasFixedPrice)
  if (fixedPrice) for (const c of customItems) c.finalPrice = c.estimateMin

  // Kolom produk di Order menjadi ringkasan; rinciannya ada di OrderItem dan CustomItem
  const names = [
    ...customItems.map((c) => `Custom: ${CUSTOM_KIND_LABEL[c.kind]} ${CUSTOM_SIZE_LABEL[c.size].toLowerCase()}`),
    ...items.map((i) => i.productNameSnapshot),
  ]
  const productName = orderSummaryName(names)
  const productId = items[0]?.productId ?? null
  const quantity = items.reduce((sum, i) => sum + i.quantity, 0) + customItems.length
  const catalogTotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
  const customTotal = fixedPrice ? customItems.reduce((sum, c) => sum + (c.finalPrice ?? 0), 0) : 0
  const unitPrice =
    items.length === 1 && customItems.length === 0 ? items[0].unitPrice : items.length === 0 && customItems.length === 1 ? customTotal : 0
  // Pesanan custom: totalPrice sementara = harga produk katalog saja; harga custom ditambahkan saat harga final dikirim.
  // Harga pasti: total langsung = katalog + harga rangkaian.
  const totalPrice = catalogTotal + customTotal
  const isCustom = data.type === 'CUSTOM'
  const awaitingPrice = isCustom && !fixedPrice
  const now = new Date()
  // Awalan kode dari isi pesanan: BKT/PPN/STF/BMJ/DKR, CST (custom), atau CMP (campuran)
  const prefix = orderCodePrefix(
    found.map((p) => p.category),
    customItems.length > 0,
  )

  const order = await withUniqueCode(prefix, (code) =>
    prisma.order.create({
      data: {
        code,
        type: data.type,
        source: 'ONLINE',
        productId,
        productNameSnapshot: productName,
        quantity,
        unitPrice,
        totalPrice,
        paymentStatus: awaitingPrice ? 'MENUNGGU_HARGA' : 'MENUNGGU_PEMBAYARAN',
        // Hitung mundur bayar: katalog & custom berharga pasti langsung berjalan; custom lain setelah harga final dikirim
        paymentDeadline: awaitingPrice ? null : proofUploadDeadline(now),
        priceSentAt: isCustom && fixedPrice ? now : null,
        createdAt: now,
        items: { create: items },
        customItems: customItems.length ? { create: customItems } : undefined,
        referenceText: data.referenceText ?? null,
        referenceImageUrls: data.referenceImageUrls,
        customerName: data.customerName,
        customerPhone: normalizeWhatsapp(data.customerPhone),
        pickupDate: dateOnlyToDb(data.pickupDate),
        pickupTime: data.pickupTime,
        method: data.method,
        deliveryAddress: data.method === 'DIANTAR' ? data.deliveryAddress : null,
        // Ucapan untuk produk katalog; kartu ucapan rangkaian custom tersimpan di item custom
        cardMessage: items.length ? (data.cardMessage ?? null) : null,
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
    const expired = order.cancelReason === 'WAKTU_HABIS' || order.statusLogs[0]?.reason === EXPIRED_REASON
    throw new AppError(
      'FORBIDDEN',
      expired
        ? `Pesanan ini dibatalkan otomatis karena ${EXPIRED_REASON.charAt(0).toLowerCase()}${EXPIRED_REASON.slice(1)} Silakan buat pesanan baru.`
        : 'Pesanan ini sudah dibatalkan sehingga bukti transfer tidak dapat dikirim.',
    )
  }
  if (order.paymentStatus === 'MENUNGGU_HARGA') {
    throw new AppError('FORBIDDEN', 'Harga final pesanan custom belum dikirim. Tunggu pesan WhatsApp dari admin sebelum membayar.')
  }
  if (order.paymentStatus === 'LUNAS') throw new AppError('FORBIDDEN', 'Pembayaran pesanan ini sudah lunas.')
  // Batas lewat tetapi job belum sempat berjalan pada detik yang sama
  if (order.paymentStatus === 'MENUNGGU_PEMBAYARAN' && order.paymentDeadline && order.paymentDeadline <= new Date()) {
    throw new AppError('FORBIDDEN', 'Batas waktu pembayaran sudah lewat. Silakan buat pesanan baru.')
  }

  const [imageUrl] = await uploadImages([file], 'proofs')
  const proof = await prisma.paymentProof.create({
    data: { orderId: order.id, imageUrl, amount: data.amount, transferAt: dateOnlyToDb(data.transferAt) },
  })
  ok(res, { id: proof.id }, 201)
}
