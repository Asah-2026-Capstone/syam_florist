// Isi pesan WhatsApp untuk setiap event pesanan (PRD Task 3.1). Bahasa sederhana, tanpa istilah teknis.
import type { Order, OrderItem } from '@prisma/client'
import { formatRupiah } from '@shared/format'
import { orderLines } from '@shared/order-rules'
import { env } from '../config/env'
import type { WaMessage } from './whatsapp.service'

type OrderWithItems = Order & { items: OrderItem[] }

const link = (path: string) => `${env.CLIENT_URL.replace(/\/$/, '')}${path}`

function itemsText(order: OrderWithItems) {
  return orderLines(order)
    .map((l) => `• ${l.productNameSnapshot} × ${l.quantity}`)
    .join('\n')
}

function toCustomer(order: Order, message: string): WaMessage | null {
  return order.customerPhone ? { orderId: order.id, target: order.customerPhone, message } : null
}

export function paymentStatusCustomer(order: Order, reason?: string | null) {
  const lines: Record<Order['paymentStatus'], string[]> = {
    LUNAS: [`Pembayaran pesanan *${order.code}* sudah kami terima LUNAS (${formatRupiah(order.totalPrice)}). Terima kasih!`],
    DP: [
      `DP pesanan *${order.code}* sebesar ${formatRupiah(order.amountPaid)} sudah kami terima.`,
      `Sisa pembayaran ${formatRupiah(order.totalPrice - order.amountPaid)} dapat dilunasi saat pesanan diambil atau diantar.`,
    ],
    MENUNGGU_PEMBAYARAN: [
      `Status pembayaran pesanan *${order.code}* kami ubah menjadi Menunggu Pembayaran.`,
      ...(reason ? [`Keterangan: ${reason}`] : []),
    ],
  }
  return toCustomer(
    order,
    [`Halo ${order.customerName},`, ...lines[order.paymentStatus], '', `Cek status: ${link('/cek-pesanan')}`].join('\n'),
  )
}

export function orderStatusCustomer(order: Order, reason?: string | null) {
  if (order.orderStatus === 'SELESAI') {
    return toCustomer(
      order,
      `Halo ${order.customerName}, pesanan *${order.code}* sudah selesai. Terima kasih telah mempercayakan bunga Anda kepada Syam Florist.`,
    )
  }
  if (order.orderStatus === 'DIBATALKAN') {
    return toCustomer(
      order,
      [
        `Halo ${order.customerName}, mohon maaf, pesanan *${order.code}* dibatalkan.`,
        ...(reason ? [`Alasan: ${reason}`] : []),
        'Silakan balas pesan ini bila ada pertanyaan.',
      ].join('\n'),
    )
  }
  return null
}

export function manualSummaryCustomer(order: OrderWithItems) {
  return toCustomer(
    order,
    [
      `Terima kasih telah berbelanja di Syam Florist, ${order.customerName}.`,
      '',
      `Kode transaksi: *${order.code}*`,
      itemsText(order),
      `Total: ${formatRupiah(order.totalPrice)}`,
      `Dibayar: ${formatRupiah(order.amountPaid)}`,
      ...(order.amountPaid < order.totalPrice ? [`Sisa: ${formatRupiah(order.totalPrice - order.amountPaid)}`] : []),
    ].join('\n'),
  )
}
