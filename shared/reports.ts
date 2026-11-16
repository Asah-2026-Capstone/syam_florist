// Perhitungan laporan penjualan (PRD Bab 6 G). Fungsi murni agar bisa diuji dan dipakai ulang di server.
import { addDays, diffDays, toWibDate } from './dates'
import { formatDateShort } from './format'
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, SOURCE_LABEL } from './labels'
import { countsAsRevenue, orderLines } from './order-rules'
import type { Order } from './types'

export type Granularity = 'day' | 'month'

export interface ReportPoint {
  key: string
  label: string
  revenue: number
  count: number
}

export interface BestSeller {
  name: string
  quantity: number
  revenue: number
}

export interface ReportSummary {
  from: string
  to: string
  totalRevenue: number
  transactionCount: number
  averageValue: number
  granularity: Granularity
  series: ReportPoint[]
  bestSellers: BestSeller[]
}

const MONTH_LABEL = new Intl.DateTimeFormat('id-ID', { month: 'short', year: 'numeric', timeZone: 'UTC' })

export function ordersInRange(orders: Order[], from: string, to: string) {
  return orders.filter((o) => {
    const d = toWibDate(o.createdAt)
    return d >= from && d <= to
  })
}

export function computeReport(
  orders: Order[],
  from: string,
  to: string,
  granularity: Granularity = diffDays(from, to) > 62 ? 'month' : 'day',
): ReportSummary {
  const counted = ordersInRange(orders, from, to).filter(countsAsRevenue)
  const totalRevenue = counted.reduce((sum, o) => sum + o.amountPaid, 0)
  const transactionCount = counted.length

  const buckets = new Map<string, ReportPoint>()
  if (granularity === 'day') {
    for (let d = from; d <= to; d = addDays(d, 1)) {
      buckets.set(d, { key: d, label: formatDateShort(d).replace(/ \d{4}$/, ''), revenue: 0, count: 0 })
    }
  } else {
    let cursor = `${from.slice(0, 7)}-01`
    while (cursor.slice(0, 7) <= to.slice(0, 7)) {
      const key = cursor.slice(0, 7)
      const [y, m] = key.split('-').map(Number)
      buckets.set(key, { key, label: MONTH_LABEL.format(new Date(Date.UTC(y, m - 1, 1))), revenue: 0, count: 0 })
      cursor = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
    }
  }
  for (const o of counted) {
    const d = toWibDate(o.createdAt)
    const bucket = buckets.get(granularity === 'day' ? d : d.slice(0, 7))
    if (bucket) {
      bucket.revenue += o.amountPaid
      bucket.count += 1
    }
  }

  const sellers = new Map<string, BestSeller>()
  for (const o of counted) {
    const lines = orderLines(o)
    const gross = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0)
    for (const line of lines) {
      const key = line.productId ?? line.productNameSnapshot
      const current = sellers.get(key) ?? { name: line.productNameSnapshot, quantity: 0, revenue: 0 }
      current.quantity += line.quantity
      // Pembayaran pesanan multi-produk dibagi sesuai porsi subtotal tiap produk
      current.revenue += lines.length === 1 || gross === 0 ? Math.round(o.amountPaid / lines.length) : Math.round((o.amountPaid * line.unitPrice * line.quantity) / gross)
      sellers.set(key, current)
    }
  }

  return {
    from,
    to,
    totalRevenue,
    transactionCount,
    averageValue: transactionCount ? Math.round(totalRevenue / transactionCount) : 0,
    granularity,
    series: [...buckets.values()],
    bestSellers: [...sellers.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0, 10),
  }
}

function csvCell(value: string | number) {
  // Teks yang diawali = + - @ dibaca Excel sebagai rumus; tanda ' membuatnya tetap teks biasa
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value)
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Kolom sesuai PRD: kode, tanggal, nama, produk, jumlah, total, dibayar, status pembayaran, status pesanan, sumber */
export function buildReportCsv(orders: Order[], from: string, to: string) {
  const header = [
    'Kode Pesanan',
    'Tanggal',
    'Nama Pelanggan',
    'Produk',
    'Jumlah',
    'Total',
    'Dibayar',
    'Status Pembayaran',
    'Status Pesanan',
    'Sumber',
  ]
  const rows = ordersInRange(orders, from, to)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((o) => [
      o.code,
      toWibDate(o.createdAt),
      o.customerName,
      o.items.length > 1 ? o.items.map((i) => `${i.productNameSnapshot} × ${i.quantity}`).join('; ') : o.productNameSnapshot,
      o.quantity,
      o.totalPrice,
      o.amountPaid,
      PAYMENT_STATUS_LABEL[o.paymentStatus],
      ORDER_STATUS_LABEL[o.orderStatus],
      SOURCE_LABEL[o.source],
    ])
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}
