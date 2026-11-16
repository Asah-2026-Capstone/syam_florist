import type { Request, Response } from 'express'
import type { ReviewsResponse } from '@shared/api-types'
import { normalizeWhatsapp } from '@shared/phone'
import type { AdminReview } from '@shared/types'
import { cached, invalidateCatalog } from '../lib/cache'
import { AppError, parse } from '../lib/errors'
import { ok } from '../lib/http'
import { prisma } from '../lib/prisma'
import { orderCodeParam, reviewPublishSchema, reviewSchema } from '../validators'

const HOME_REVIEWS = 9

/** "Nadia Putri Lestari" menjadi "Nadia P." */
export function shortName(full: string) {
  const [first, ...rest] = full.trim().split(/\s+/)
  const initial = rest.find(Boolean)?.[0]
  return initial ? `${first} ${initial.toUpperCase()}.` : first
}

// GET /api/reviews — ulasan yang sudah disetujui admin
export async function listReviews(_req: Request, res: Response) {
  const data = await cached('catalog:reviews', async (): Promise<ReviewsResponse> => {
    const where = { isPublished: true }
    const [items, stats] = await Promise.all([
      prisma.review.findMany({ where, orderBy: { createdAt: 'desc' }, take: HOME_REVIEWS }),
      prisma.review.aggregate({ where, _avg: { rating: true }, _count: true }),
    ])
    return {
      items: items.map((r) => ({ id: r.id, name: shortName(r.customerName), rating: r.rating, comment: r.comment, createdAt: r.createdAt.toISOString() })),
      average: Math.round((stats._avg.rating ?? 0) * 10) / 10,
      count: stats._count,
    }
  })
  ok(res, data)
}

// POST /api/orders/:code/review — hanya pesanan Selesai, satu ulasan per pesanan, diverifikasi dengan nomor WhatsApp
export async function createReview(req: Request, res: Response) {
  const code = parse(orderCodeParam, req.params.code)
  const data = parse(reviewSchema, req.body)
  const notFound = new AppError('NOT_FOUND', 'Pesanan tidak ditemukan. Pastikan kode pesanan dan nomor WhatsApp sama dengan saat memesan.')
  const order = await prisma.order.findUnique({ where: { code }, include: { review: { select: { id: true } } } })
  if (!order || order.customerPhone !== normalizeWhatsapp(data.phone)) throw notFound
  if (order.orderStatus !== 'SELESAI') throw new AppError('FORBIDDEN', 'Ulasan bisa dikirim setelah pesanan selesai.')
  if (order.review) throw new AppError('FORBIDDEN', 'Pesanan ini sudah diulas. Terima kasih!')
  const review = await prisma.review.create({
    data: { orderId: order.id, customerName: order.customerName, rating: data.rating, comment: data.comment },
  })
  ok(res, { id: review.id }, 201)
}

// GET /api/admin/reviews
export async function adminListReviews(_req: Request, res: Response) {
  const rows = await prisma.review.findMany({
    orderBy: [{ isPublished: 'asc' }, { createdAt: 'desc' }],
    include: { order: { select: { id: true, code: true, productNameSnapshot: true } } },
    take: 200,
  })
  const items: AdminReview[] = rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
  ok(res, items)
}

function idParam(req: Request) {
  return String(req.params.id).slice(0, 40)
}

// PATCH /api/admin/reviews/:id/publish
export async function setReviewPublished(req: Request, res: Response) {
  const { isPublished } = parse(reviewPublishSchema, req.body)
  const found = await prisma.review.findUnique({ where: { id: idParam(req) } })
  if (!found) throw new AppError('NOT_FOUND', 'Ulasan tidak ditemukan.')
  await prisma.review.update({ where: { id: found.id }, data: { isPublished } })
  invalidateCatalog()
  ok(res, { id: found.id, isPublished })
}

// DELETE /api/admin/reviews/:id
export async function deleteReview(req: Request, res: Response) {
  const { count } = await prisma.review.deleteMany({ where: { id: idParam(req) } })
  if (count === 0) throw new AppError('NOT_FOUND', 'Ulasan tidak ditemukan.')
  invalidateCatalog()
  ok(res, { deleted: true })
}
