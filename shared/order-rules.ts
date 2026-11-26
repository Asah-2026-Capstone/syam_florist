// Aturan bisnis status pembayaran & status pesanan (PRD Bab 6 D) dan perhitungan pendapatan (Bab 6 G).
import type { Order, OrderItem, OrderStatus, PaymentStatus } from './types'

const PAYMENT_RANK: Record<PaymentStatus, number> = {
  MENUNGGU_HARGA: -1,
  MENUNGGU_PEMBAYARAN: 0,
  DP: 1,
  LUNAS: 2,
}

export type TransitionCheck = { allowed: true; needsReason: boolean } | { allowed: false; message: string }

/**
 * Maju (Menunggu → DP, Menunggu → Lunas, DP → Lunas) boleh langsung.
 * Mundur hanya boleh dengan catatan wajib.
 */
export function checkPaymentTransition(
  order: Pick<Order, 'paymentStatus' | 'orderStatus' | 'type' | 'totalPrice'>,
  to: PaymentStatus,
): TransitionCheck {
  const from = order.paymentStatus
  if (from === to) return { allowed: false, message: 'Status pembayaran sudah sama.' }
  // Menunggu Harga hanya keluar lewat Kirim Harga Final atau pembatalan, dan tidak bisa dimasuki kembali
  if (from === 'MENUNGGU_HARGA') return { allowed: false, message: 'Kirim harga final pesanan custom terlebih dahulu.' }
  if (to === 'MENUNGGU_HARGA') return { allowed: false, message: 'Status Menunggu Harga hanya diatur oleh sistem.' }
  if (order.orderStatus === 'DIBATALKAN') {
    return { allowed: false, message: 'Pesanan sudah dibatalkan. Buka kembali pesanan terlebih dahulu.' }
  }
  if (order.totalPrice <= 0 && to !== 'MENUNGGU_PEMBAYARAN') {
    return { allowed: false, message: 'Isi harga final pesanan custom terlebih dahulu.' }
  }
  const forward = PAYMENT_RANK[to] > PAYMENT_RANK[from]
  return { allowed: true, needsReason: !forward }
}

export interface OrderTransitionOptions {
  /** Admin mencentang konfirmasi pelunasan di tempat */
  paidOnSite?: boolean
}

export function checkOrderTransition(
  order: Pick<Order, 'paymentStatus' | 'orderStatus'>,
  to: OrderStatus,
  options: OrderTransitionOptions = {},
): TransitionCheck {
  const from = order.orderStatus
  if (from === to) return { allowed: false, message: 'Status pesanan sudah sama.' }

  // Pesanan Dibatalkan hanya bisa dibuka kembali dengan alasan.
  if (from === 'DIBATALKAN') return { allowed: true, needsReason: true }

  // Pesanan custom yang belum punya harga final hanya bisa menunggu atau dibatalkan
  if (order.paymentStatus === 'MENUNGGU_HARGA' && to !== 'DIBATALKAN') {
    return { allowed: false, message: 'Kirim harga final pesanan custom terlebih dahulu.' }
  }

  if (to === 'SELESAI' && order.paymentStatus !== 'LUNAS' && !options.paidOnSite) {
    return {
      allowed: false,
      message: 'Pesanan belum Lunas. Centang konfirmasi pelunasan di tempat untuk menandai Selesai.',
    }
  }

  const ORDER_RANK: Record<OrderStatus, number> = {
    MENUNGGU_KONFIRMASI: 0,
    DIPROSES: 1,
    SELESAI: 2,
    DIBATALKAN: 3,
  }
  // Mundur (misalnya Selesai → Diproses) memerlukan alasan; pembatalan juga wajib alasan.
  const backward = to !== 'DIBATALKAN' && ORDER_RANK[to] < ORDER_RANK[from]
  return { allowed: true, needsReason: backward || to === 'DIBATALKAN' }
}

/** Daftar tujuan status pesanan yang ditampilkan sebagai tombol */
export function nextOrderStatuses(from: OrderStatus): OrderStatus[] {
  switch (from) {
    case 'MENUNGGU_KONFIRMASI':
      return ['DIPROSES', 'SELESAI', 'DIBATALKAN']
    case 'DIPROSES':
      return ['SELESAI', 'DIBATALKAN', 'MENUNGGU_KONFIRMASI']
    case 'SELESAI':
      return ['DIPROSES']
    case 'DIBATALKAN':
      return ['MENUNGGU_KONFIRMASI']
  }
}

export function nextPaymentStatuses(from: PaymentStatus): PaymentStatus[] {
  switch (from) {
    case 'MENUNGGU_HARGA':
      return []
    case 'MENUNGGU_PEMBAYARAN':
      return ['DP', 'LUNAS']
    case 'DP':
      return ['LUNAS', 'MENUNGGU_PEMBAYARAN']
    case 'LUNAS':
      return ['DP', 'MENUNGGU_PEMBAYARAN']
  }
}

/** Nominal DP (dibulatkan ke ribuan terdekat ke atas) */
export function dpAmount(total: number, dpPercent: number) {
  return Math.ceil((total * dpPercent) / 100 / 1000) * 1000
}

/** Pesanan dihitung sebagai pendapatan bila DP/Lunas dan tidak dibatalkan */
export function countsAsRevenue(order: Pick<Order, 'paymentStatus' | 'orderStatus'>) {
  return order.orderStatus !== 'DIBATALKAN' && (order.paymentStatus === 'DP' || order.paymentStatus === 'LUNAS')
}

/** Harga barang tanpa ongkir */
export function goodsTotal(order: Pick<Order, 'totalPrice' | 'shippingFee'>) {
  return order.totalPrice - order.shippingFee
}

/** DP dihitung dari harga barang saja; ongkir dibayar bersama pelunasan */
export function orderDpAmount(order: Pick<Order, 'totalPrice' | 'shippingFee'>, dpPercent: number) {
  return dpAmount(goodsTotal(order), dpPercent)
}

/** Label tambahan: custom menunggu harga final, dan bukti menunggu verifikasi */
export function derivedOrderFlags(
  order: Pick<Order, 'type' | 'totalPrice' | 'paymentStatus' | 'orderStatus'>,
  hasPendingProof = false,
) {
  return {
    awaitingEstimate: order.paymentStatus === 'MENUNGGU_HARGA' && order.orderStatus !== 'DIBATALKAN',
    awaitingVerification: hasPendingProof && order.paymentStatus !== 'LUNAS' && order.orderStatus !== 'DIBATALKAN',
  }
}

/** Bukti transfer dianggap belum diverifikasi bila diunggah setelah perubahan status pembayaran terakhir */
export function hasPendingProof(
  proofs: { createdAt: string }[],
  logs: { fromValue: string; toValue: string; createdAt: string }[],
) {
  if (proofs.length === 0) return false
  const latestProof = Math.max(...proofs.map((p) => Date.parse(p.createdAt)))
  const paymentValues = new Set<string>(['MENUNGGU_HARGA', 'MENUNGGU_PEMBAYARAN', 'DP', 'LUNAS'])
  const paymentLogs = logs.filter((l) => paymentValues.has(l.toValue))
  const latestChange = paymentLogs.length ? Math.max(...paymentLogs.map((l) => Date.parse(l.createdAt))) : 0
  return latestProof > latestChange
}

/** Batas jumlah produk berbeda dalam satu pesanan */
export const MAX_ORDER_ITEMS = 10

/** Baris produk sebuah pesanan; pesanan tanpa rincian (custom, manual, data lama) dianggap satu baris */
export function orderLines(
  order: Pick<Order, 'productId' | 'productNameSnapshot' | 'quantity' | 'unitPrice'> & { items?: OrderItem[] },
): Pick<OrderItem, 'productId' | 'productNameSnapshot' | 'quantity' | 'unitPrice'>[] {
  if (order.items && order.items.length > 0) return order.items
  return [{ productId: order.productId, productNameSnapshot: order.productNameSnapshot, quantity: order.quantity, unitPrice: order.unitPrice }]
}

/** Nama ringkas untuk kolom produk pesanan: "Buket A" atau "Buket A + 2 produk lain" */
export function orderSummaryName(names: string[]) {
  return names.length > 1 ? `${names[0]} + ${names.length - 1} produk lain` : names[0]
}

/** Pesanan produk online yang belum mengunggah bukti transfer dalam waktu ini dibatalkan otomatis */
export const PROOF_UPLOAD_MINUTES = 15

/** Batas unggah bukti: 15 menit setelah pesanan katalog dibuat, atau setelah harga final custom dikirim */
export function proofUploadDeadline(from: Date | string) {
  return new Date(new Date(from).getTime() + PROOF_UPLOAD_MINUTES * 60_000)
}
