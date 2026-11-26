// Isi pesan WhatsApp untuk setiap event pesanan (PRD Task 3.1). Bahasa sederhana, tanpa istilah teknis.
import type { CustomItem, Order, OrderItem } from '@prisma/client'
import { formatRupiah } from '@shared/format'
import { PROOF_UPLOAD_MINUTES, goodsTotal, orderDpAmount, orderLines } from '@shared/order-rules'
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
    // Tidak pernah dikirim: Menunggu Harga tidak bisa dipilih lewat ubah status pembayaran
    MENUNGGU_HARGA: [`Pesanan custom *${order.code}* sedang kami hitung harganya.`],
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

/** Harga final pesanan custom: harga, ongkir, DP, catatan admin, dan tautan pembayaran */
export function customPriceCustomer(order: Order, customItems: Pick<CustomItem, 'adminNote'>[], dpPercent: number) {
  const notes = customItems.map((i) => i.adminNote).filter((n): n is string => !!n)
  return toCustomer(
    order,
    [
      `Halo ${order.customerName}, harga final pesanan custom *${order.code}* sudah kami tetapkan.`,
      `Harga: ${formatRupiah(goodsTotal(order))}`,
      ...(order.method === 'DIANTAR' ? [`Ongkir: ${formatRupiah(order.shippingFee)}`] : []),
      `Total: ${formatRupiah(order.totalPrice)}`,
      `DP ${dpPercent}%: ${formatRupiah(orderDpAmount(order, dpPercent))}`,
      ...(notes.length > 0 ? ['', ...notes] : []),
      '',
      `Silakan bayar DP dalam ${PROOF_UPLOAD_MINUTES} menit lewat tautan ini: ${link(`/pesan/sukses/${order.code}`)}`,
      'Balas pesan ini jika ingin menyesuaikan atau membatalkan.',
    ].join('\n'),
  )
}

/** Ongkir pesanan diantar diisi atau diubah admin */
export function shippingFeeCustomer(order: Order) {
  return toCustomer(
    order,
    [
      `Halo ${order.customerName}, ongkir pesanan *${order.code}* ke alamat Anda ${formatRupiah(order.shippingFee)}.`,
      `Total pesanan menjadi ${formatRupiah(order.totalPrice)}. Ongkir dibayar bersama pelunasan.`,
      '',
      `Cek status: ${link('/cek-pesanan')}`,
    ].join('\n'),
  )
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
