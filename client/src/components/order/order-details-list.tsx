import type * as React from 'react'
import { Link } from 'react-router-dom'
import { formatDate, formatPhone, formatRupiah } from '@/lib/format'
import { CATEGORY_LABEL, METHOD_LABEL, ORDER_TYPE_LABEL } from '@/lib/labels'
import type { Order, Product } from '@/lib/types'
import { CustomItemDetails, serverItemView } from './custom-parts'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 border-b border-outline-variant py-3 last:border-0">
      <dt className="text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="break-words text-body-sm font-semibold text-on-surface">{children}</dd>
    </div>
  )
}

export function OrderDetailsList({ order }: { order: Order & { product: Pick<Product, 'slug'> | null } }) {
  const mixed = order.customItems.length > 0
  return (
    <dl>
      <Row label="Jenis">{ORDER_TYPE_LABEL[order.type]}</Row>
      {/* Pesanan campuran: produk katalog tetap dirinci walau ada rangkaian custom */}
      {order.items.length > 1 || (order.items.length > 0 && mixed) ? (
        <Row label={mixed ? 'Produk katalog' : 'Produk'}>
          <ul className="flex flex-col gap-1.5">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span>
                  {item.productNameSnapshot} × {item.quantity}
                </span>
                <span className="shrink-0 tabular-nums">{formatRupiah(item.unitPrice * item.quantity)}</span>
              </li>
            ))}
          </ul>
        </Row>
      ) : mixed ? null : (
        <Row label="Produk">
          {order.product ? (
            <Link to={`/produk/${order.product.slug}`} className="text-secondary underline underline-offset-2">
              {order.productNameSnapshot}
            </Link>
          ) : (
            order.productNameSnapshot
          )}
          {order.type === 'PRODUK' && ` × ${order.quantity}`}
        </Row>
      )}
      {order.customItems.map((item) => (
        <CustomItemDetails key={item.id} item={serverItemView(item)} bare />
      ))}
      {/* Pesanan custom lama (sebelum v2) tanpa item custom */}
      {order.type === 'CUSTOM' && order.customItems.length === 0 && (
        <>
          {order.customBaseCategory && <Row label="Kategori dasar">{CATEGORY_LABEL[order.customBaseCategory]}</Row>}
          {order.customFlowerType && <Row label="Jenis bunga">{order.customFlowerType}</Row>}
          {order.customColor && <Row label="Warna">{order.customColor}</Row>}
          {order.customShape && <Row label="Bentuk">{order.customShape}</Row>}
          {order.customNotes && <Row label="Catatan desain">{order.customNotes}</Row>}
        </>
      )}
      <Row label="Nama">{order.customerName}</Row>
      <Row label="WhatsApp">{formatPhone(order.customerPhone)}</Row>
      <Row label={order.method === 'DIANTAR' ? 'Jadwal kirim' : 'Jadwal ambil'}>
        {formatDate(order.pickupDate)}, {order.pickupTime} WIB
      </Row>
      <Row label="Penerimaan">{METHOD_LABEL[order.method]}</Row>
      {order.deliveryAddress && <Row label="Alamat">{order.deliveryAddress}</Row>}
      {order.shippingFee > 0 && <Row label="Ongkir">{formatRupiah(order.shippingFee)}</Row>}
      {order.cardMessage && <Row label="Ucapan kartu">“{order.cardMessage}”</Row>}
      {order.referenceText && <Row label="Referensi">{order.referenceText}</Row>}
    </dl>
  )
}
