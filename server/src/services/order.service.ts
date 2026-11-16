// Logika pesanan bersama: kode unik, tanda turunan (Menunggu Estimasi/Verifikasi), ringkasan publik, baris admin.
import { Prisma, type Order as DbOrder, type OrderItem as DbOrderItem } from '@prisma/client'
import type { AdminOrderRow, OrderStatusResult, OrderSummary } from '@shared/api-types'
import { statusValueLabel } from '@shared/labels'
import { generateOrderCode } from '@shared/order-code'
import { PROOF_UPLOAD_MINUTES, derivedOrderFlags, dpAmount, hasPendingProof, proofUploadDeadline } from '@shared/order-rules'
import { AppError } from '../lib/errors'
import { prisma } from '../lib/prisma'
import { toOrder } from '../lib/serialize'
import { getShopSetting } from './setting.service'

/** Jalankan pembuatan pesanan dengan kode baru; ulangi bila kode kebetulan sudah dipakai */
export async function withUniqueCode<T>(create: (code: string) => Promise<T>): Promise<T> {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await create(generateOrderCode())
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

// Pesanan produk online yang belum disentuh siapa pun: tanpa bukti transfer dan tanpa perubahan status oleh admin.
// Pesanan custom dikecualikan karena harganya baru ditetapkan admin setelah pesanan masuk.
const untouchedUnpaid = {
  source: 'ONLINE',
  type: 'PRODUK',
  paymentStatus: 'MENUNGGU_PEMBAYARAN',
  orderStatus: 'MENUNGGU_KONFIRMASI',
  paymentProofs: { none: {} },
  statusLogs: { none: {} },
} satisfies Prisma.OrderWhereInput

export const EXPIRED_REASON = `Bukti transfer tidak diunggah dalam ${PROOF_UPLOAD_MINUTES} menit.`

/** Batalkan pesanan yang melewati batas unggah bukti transfer. Aman dijalankan berulang dan bersamaan. */
export async function expireUnpaidOrders(now = new Date()) {
  const cutoff = new Date(now.getTime() - PROOF_UPLOAD_MINUTES * 60_000)
  const stale = await prisma.order.findMany({
    where: { ...untouchedUnpaid, createdAt: { lte: cutoff } },
    select: { id: true },
  })
  for (const { id } of stale) {
    await prisma.$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({ where: { id, ...untouchedUnpaid }, data: { orderStatus: 'DIBATALKAN' } })
      if (count === 0) return
      await tx.orderStatusLog.create({
        data: { orderId: id, fromValue: 'MENUNGGU_KONFIRMASI', toValue: 'DIBATALKAN', actor: 'Sistem', reason: EXPIRED_REASON },
      })
    })
  }
  return stale.length
}

/** Pesanan ini masih menunggu bukti transfer dengan batas waktu */
function hasProofTimer(o: Pick<DbOrder, 'source' | 'type' | 'paymentStatus' | 'orderStatus'>, proofCount: number, logCount: number) {
  return (
    o.source === 'ONLINE' &&
    o.type === 'PRODUK' &&
    o.paymentStatus === 'MENUNGGU_PEMBAYARAN' &&
    o.orderStatus === 'MENUNGGU_KONFIRMASI' &&
    proofCount === 0 &&
    logCount === 0
  )
}

type FlagSource = DbOrder & {
  items?: DbOrderItem[]
  paymentProofs: { createdAt: Date }[]
  statusLogs: { fromValue: string; toValue: string; createdAt: Date }[]
  waLogs?: { status: string }[]
}

export const itemsInclude = { orderBy: { id: 'asc' as const } }

export const flagInclude = {
  items: itemsInclude,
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
  return {
    ...toOrder(o),
    ...flagsFor(o),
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
    order: { ...toOrder(rest as DbOrder), product },
    setting,
    dpAmount: dpAmount(order.totalPrice, setting.dpPercent),
    proofDeadline: hasProofTimer(order, paymentProofs.length, statusLogs.length)
      ? proofUploadDeadline(order.createdAt).toISOString()
      : null,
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
