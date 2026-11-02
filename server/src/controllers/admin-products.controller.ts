import type { Request, Response } from 'express'
import type { AdminProductRow } from '@shared/api-types'
import { invalidateCatalog } from '../lib/cache'
import { AppError, parse } from '../lib/errors'
import { ok } from '../lib/http'
import { prisma } from '../lib/prisma'
import { toProduct } from '../lib/serialize'
import { uniqueSlug } from '../lib/slug'
import { assertImageContents } from '../middleware/upload'
import { uploadImages } from '../services/cloudinary.service'
import { adminProductQuerySchema, availabilitySchema, productDataSchema, publishSchema } from '../validators'

const MAX_IMAGES = 6

function idParam(req: Request) {
  return String(req.params.id).slice(0, 40)
}

/** Body multipart: kolom "data" berisi JSON produk, file baru di kolom "images" */
function readProductData(req: Request) {
  let raw: unknown
  try {
    raw = typeof req.body?.data === 'string' ? JSON.parse(req.body.data) : req.body
  } catch {
    throw new AppError('VALIDATION_ERROR', 'Format data produk tidak valid.')
  }
  const data = parse(productDataSchema, raw)
  const files = (req.files as Express.Multer.File[] | undefined) ?? []
  assertImageContents(files)
  const total = data.imageUrls.length + files.length
  if (total > MAX_IMAGES) throw new AppError('VALIDATION_ERROR', `Maksimal ${MAX_IMAGES} gambar per produk.`, { newImages: 'Terlalu banyak gambar.' })
  if (data.isPublished && total === 0) {
    throw new AppError('VALIDATION_ERROR', 'Produk yang dipublikasikan wajib memiliki minimal satu gambar.', {
      newImages: 'Unggah minimal satu gambar.',
    })
  }
  return { data, files }
}

// Pesanan multi-produk tercatat lewat OrderItem; pesanan tanpa rincian (custom/manual/lama) lewat Order.productId
const orderCountInclude = {
  _count: { select: { orders: { where: { items: { none: {} } } }, orderItems: true } },
}

async function withOrderCount(id: string): Promise<AdminProductRow> {
  const p = await prisma.product.findUnique({ where: { id }, include: orderCountInclude })
  if (!p) throw new AppError('NOT_FOUND', 'Produk tidak ditemukan.')
  const { _count, ...product } = p
  return { ...toProduct(product), orderCount: _count.orders + _count.orderItems }
}

// GET /api/admin/products — termasuk produk tersembunyi
export async function listProducts(req: Request, res: Response) {
  const q = parse(adminProductQuerySchema, req.query)
  const rows = await prisma.product.findMany({
    where: {
      ...(q.category ? { category: q.category } : {}),
      ...(q.q ? { name: { contains: q.q, mode: 'insensitive' } } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    include: orderCountInclude,
  })
  ok(
    res,
    rows.map(({ _count, ...p }): AdminProductRow => ({ ...toProduct(p), orderCount: _count.orders + _count.orderItems })),
  )
}

// GET /api/admin/products/:id
export async function getProduct(req: Request, res: Response) {
  ok(res, await withOrderCount(idParam(req)))
}

// POST /api/admin/products
export async function createProduct(req: Request, res: Response) {
  const { data, files } = readProductData(req)
  if (data.imageUrls.length) throw new AppError('VALIDATION_ERROR', 'Produk baru hanya boleh memakai gambar yang diunggah.')
  const uploaded = await uploadImages(files, 'products')
  const product = await prisma.product.create({
    data: { ...data, slug: await uniqueSlug(data.name), imageUrls: uploaded },
  })
  invalidateCatalog()
  ok(res, toProduct(product), 201)
}

// PUT /api/admin/products/:id
export async function updateProduct(req: Request, res: Response) {
  const id = idParam(req)
  const existing = await prisma.product.findUnique({ where: { id } })
  if (!existing) throw new AppError('NOT_FOUND', 'Produk tidak ditemukan.')
  const { data, files } = readProductData(req)
  // Gambar lama yang dipertahankan harus memang milik produk ini
  if (data.imageUrls.some((u) => !existing.imageUrls.includes(u))) {
    throw new AppError('VALIDATION_ERROR', 'Daftar gambar lama tidak cocok. Muat ulang halaman lalu coba lagi.')
  }
  const uploaded = await uploadImages(files, 'products')
  const product = await prisma.product.update({
    where: { id },
    data: {
      ...data,
      slug: data.name === existing.name ? existing.slug : await uniqueSlug(data.name, id),
      imageUrls: [...data.imageUrls, ...uploaded],
    },
  })
  invalidateCatalog()
  ok(res, toProduct(product))
}

// PATCH /api/admin/products/:id/availability — sakelar Tersedia/Habis langsung berlaku di katalog publik
export async function setAvailability(req: Request, res: Response) {
  const { isAvailable } = parse(availabilitySchema, req.body)
  const product = await prisma.product.update({ where: { id: idParam(req) }, data: { isAvailable } })
  invalidateCatalog()
  ok(res, toProduct(product))
}

// PATCH /api/admin/products/:id/publish — sembunyikan/tampilkan tanpa menghapus
export async function setPublished(req: Request, res: Response) {
  const id = idParam(req)
  const { isPublished } = parse(publishSchema, req.body)
  const existing = await prisma.product.findUnique({ where: { id } })
  if (!existing) throw new AppError('NOT_FOUND', 'Produk tidak ditemukan.')
  if (isPublished && existing.imageUrls.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'Tambahkan minimal satu gambar sebelum mempublikasikan produk.')
  }
  const product = await prisma.product.update({ where: { id }, data: { isPublished } })
  invalidateCatalog()
  ok(res, toProduct(product))
}

// DELETE /api/admin/products/:id — hanya produk tanpa riwayat pesanan
export async function deleteProduct(req: Request, res: Response) {
  const product = await withOrderCount(idParam(req))
  if (product.orderCount > 0) {
    throw new AppError(
      'FORBIDDEN',
      'Produk ini sudah memiliki pesanan sehingga tidak dapat dihapus permanen. Sembunyikan produk dari katalog sebagai gantinya.',
    )
  }
  await prisma.product.delete({ where: { id: product.id } })
  invalidateCatalog()
  ok(res, { ok: true })
}
