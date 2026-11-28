// Logika pesanan bersama: kode unik, pembatalan otomatis, tanda turunan (Menunggu Harga/Verifikasi), ringkasan publik, baris admin.
import { Prisma, type Order as DbOrder, type OrderItem as DbOrderItem } from '@prisma/client'
import type { AdminOrderRow, OrderStatusResult, OrderSummary } from '@shared/api-types'
import { statusValueLabel } from '@shared/labels'
import { generateOrderCode, type OrderCodePrefix } from '@shared/order-code'
import { PROOF_UPLOAD_MINUTES, derivedOrderFlags, hasPendingProof, orderDpAmount } from '@shared/order-rules'
import { AppError } from '../lib/errors'
import { prisma } from '../lib/prisma'
import { customItemsInclude, toOrder } from '../lib/serialize'
import { getShopSetting } from './setting.service'

/** Harga produk katalog dalam pesanan (pasti sejak pesanan dibuat) */
export function catalogSubtotal(items: { unitPrice: number; quantity: number }[]) {
  return items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0)
}

/**
 * Perkiraan total = harga produk katalog + perkiraan semua item custom.
 * null bila tidak ada item custom atau perkiraannya tidak diketahui (data lama).
 */
export function estimateTotal(customItems: { estimateMin: number; estimateMax: number }[], items: { unitPrice: number; quantity: number }[] = []) {
  if (customItems.length === 0 || customItems.some((i) => i.estimateMax <= 0)) return null
  const fixed = catalogSubtotal(items)
  return {
    min: fixed + customItems.reduce((sum, i) => sum + i.estimateMin, 0),
    max: fixed + customItems.reduce((sum, i) => sum + i.estimateMax, 0),
  }
}

/** Jalankan pembuatan pesanan dengan kode baru berawalan jenis pesanan; ulangi bila kode kebetulan sudah dipakai */
export async function withUniqueCode<T>(prefix: OrderCodePrefix, create: (code: string) => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await create(generateOrderCode(prefix))
    } catch (err) {
      const duplicate =
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002' &&
        String(err.meta?.target ?? '').includes('code')
      if (!duplicate) throw err
    }
  }
  throw new AppError('INTERNAL_ERROR', 'Kode pesanan gagal dibuat. Silakan coba lagi.')
}

// Pesanan yang masih menunggu bukti dengan batas waktu: paymentDeadline diisi saat pesanan katalog dibuat atau
// saat harga final custom dikirim, dan dikosongkan bila admin mengubah status pesanan secara manual.
const timedUnpaid = {
  source: 'ONLINE',
  paymentStatus: 'MENUNGGU_PEMBAYARAN',
  orderStatus: 'MENUNGGU_KONFIRMASI',
  paymentDeadline: { not: null },
  paymentProofs: { none: {} },
} satisfies Prisma.OrderWhereInput

export const EXPIRED_REASON = `Bukti transfer tidak diunggah dalam ${PROOF_UPLOAD_MINUTES} menit.`

/** Batalkan pesanan yang melewati batas unggah bukti transfer. Aman dijalankan berulang dan bersamaan. */
export async function expireUnpaidOrders(now = new Date()) {
  const stale = await prisma.order.findMany({
    where: { ...timedUnpaid, paymentDeadline: { lte: now } },
    select: { id: true },
  })
  for (const { id } of stale) {
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({
        where: { id, ...timedUnpaid, paymentDeadline: { lte: now } },
        data: { orderStatus: 'DIBATALKAN', cancelReason: 'WAKTU_HABIS' },
      })
      if (count === 0) return
      await tx.orderStatusLog.create({
        data: { orderId: id, fromValue: 'MENUNGGU_KONFIRMASI', toValue: 'DIBATALKAN', actor: 'Sistem', reason: EXPIRED_REASON },
      })
    })
  }
  return stale.length
}

/** Batas unggah bukti yang masih berjalan untuk pesanan ini, atau null */
function activeDeadline(o: Pick<DbOrder, 'source' | 'paymentStatus' | 'orderStatus' | 'paymentDeadline'>, proofCount: number) {
  const running = o.source === 'ONLINE' && o.paymentStatus === 'MENUNGGU_PEMBAYARAN' && o.orderStatus === 'MENUNGGU_KONFIRMASI' && proofCount === 0
  return running ? o.paymentDeadline : null
}

type FlagSource = DbOrder & {
  items?: DbOrderItem[]
  customItems?: { estimateMin: number; estimateMax: number }[]
  paymentProofs: { createdAt: Date }[]
  statusLogs: { fromValue: string; toValue: string; createdAt: Date }[]
  waLogs?: { status: string }[]
}

export const itemsInclude = { orderBy: { id: 'asc' as const } }

export const flagInclude = {
  items: itemsInclude,
  customItems: { select: { estimateMin: true, estimateMax: true } },
  paymentProofs: { select: { createdAt: true } },
  statusLogs: { select: { fromValue: true, toValue: true, createdAt: true } },
  waLogs: { select: { status: true } },
} satisfies Prisma.OrderInclude

export function flagsFor(o: FlagSource) {
  const pending = hasPendingProof(
    o.paymentProofs.map((p) => ({ createdAt: p.createdAt.toISOString() })),
    o.statusLogs.map((l) => ({ ...l, createdAt: l.createdAt.toISOString() })),
  )
  return derivedOrderFlags(o, pending)
}

export function toAdminRow(o: FlagSource): AdminOrderRow {
  // Daftar hanya butuh perkiraan harganya; rincian item custom dimuat di halaman detail
  const { customItems = [], ...order } = o
  return {
    ...toOrder(order),
    ...flagsFor(o),
    estimate: estimateTotal(customItems, o.items ?? []),
    waFailed: (o.waLogs ?? []).some((w) => w.status === 'GAGAL'),
  }
}

async function loadOrderByCode(code: string) {
  await expireUnpaidOrders()
  const order = await prisma.order.findUnique({
    where: { code },
    include: {
      product: { select: { slug: true, name: true, imageUrls: true } },
      items: itemsInclude,
      customItems: customItemsInclude,
      paymentProofs: { orderBy: { createdAt: 'asc' } },
      statusLogs: { orderBy: { createdAt: 'asc' } },
      review: { select: { id: true } },
    },
  })
  if (!order) throw new AppError('NOT_FOUND', 'Pesanan dengan kode ini tidak ditemukan.')
  return order
}

type LoadedOrder = Awaited<ReturnType<typeof loadOrderByCode>>

async function summarize(order: LoadedOrder): Promise<OrderSummary> {
  const setting = await getShopSetting()
  const { product, paymentProofs, statusLogs, review: _review, ...rest } = order
  return {
    order: { ...toOrder(rest), product },
    setting,
    dpAmount: orderDpAmount(order, setting.dpPercent),
    proofDeadline: activeDeadline(order, paymentProofs.length)?.toISOString() ?? null,
    estimate: estimateTotal(rest.customItems, rest.items),
    ...flagsFor({ ...order, paymentProofs, statusLogs }),
    proofs: paymentProofs.map((p) => ({
      id: p.id,
      amount: p.amount,
      transferAt: p.transferAt.toISOString().slice(0, 10),
      createdAt: p.createdAt.toISOString(),
    })),
  }
}

export async function getOrderSummary(code: string) {
  return summarize(await loadOrderByCode(code))
}

export async function getOrderStatus(code: string, phone: string): Promise<OrderStatusResult> {
  const notFound = new AppError(
    'NOT_FOUND',
    'Pesanan tidak ditemukan. Pastikan kode pesanan dan nomor WhatsApp sama dengan saat memesan.',
  )
  // Pesan yang sama untuk kode atau nomor yang salah agar data pelanggan tidak bisa ditebak
  const order = await loadOrderByCode(code).catch(() => {
    throw notFound
  })
  if (order.customerPhone !== phone) throw notFound
  const summary = await summarize(order)
  const timeline = [
    { label: 'Pesanan dibuat', createdAt: order.createdAt.toISOString(), reason: null },
    ...order.paymentProofs.map((p) => ({ label: 'Bukti transfer dikirim', createdAt: p.createdAt.toISOString(), reason: null })),
    ...order.statusLogs.map((l) => ({
      label: `${statusValueLabel(l.fromValue)} → ${statusValueLabel(l.toValue)}`,
      createdAt: l.createdAt.toISOString(),
      reason: null,
    })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const reviewed = !!order.review
  return { ...summary, timeline, reviewed, canReview: order.orderStatus === 'SELESAI' && !reviewed }
}
