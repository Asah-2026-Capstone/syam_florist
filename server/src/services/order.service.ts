// Logika pesanan bersama: kode unik, tanda turunan (Menunggu Estimasi/Verifikasi), ringkasan publik, baris admin.
import { Prisma, type Order as DbOrder, type OrderItem as DbOrderItem } from '@prisma/client'
import type { AdminOrderRow, OrderStatusResult, OrderSummary } from '@shared/api-types'
import { statusValueLabel } from '@shared/labels'
import { generateOrderCode } from '@shared/order-code'
import { derivedOrderFlags, dpAmount, hasPendingProof } from '@shared/order-rules'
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
  const order = await prisma.order.findUnique({
    where: { code },
    include: {
      product: { select: { slug: true, name: true, imageUrls: true } },
      items: itemsInclude,
      paymentProofs: { orderBy: { createdAt: 'asc' } },
      statusLogs: { orderBy: { createdAt: 'asc' } },
    },
  })
  if (!order) throw new AppError('NOT_FOUND', 'Pesanan dengan kode ini tidak ditemukan.')
  return order
}

type LoadedOrder = Awaited<ReturnType<typeof loadOrderByCode>>

async function summarize(order: LoadedOrder): Promise<OrderSummary> {
  const setting = await getShopSetting()
  const { product, paymentProofs, statusLogs, ...rest } = order
  // Batas waktu DP: 24 jam setelah pesanan dibuat, dan tidak melewati jadwal pengambilan
  const created = order.createdAt.getTime()
  const pickup = Date.parse(`${order.pickupDate.toISOString().slice(0, 10)}T${order.pickupTime.replace('.', ':')}:00+07:00`)
  return {
    order: { ...toOrder(rest as DbOrder), product },
    setting,
    dpAmount: dpAmount(order.totalPrice, setting.dpPercent),
    dpDeadline: new Date(Math.min(created + 24 * 3_600_000, pickup)).toISOString(),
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
  return { ...summary, timeline }
}
