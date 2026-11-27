// Tabel pesanan di desktop yang berubah menjadi daftar kartu di layar kecil (PRD Bab 4).
import type * as React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ChevronDown, ChevronRight, ExternalLink, FileSearch } from 'lucide-react'
import {
  AwaitingVerificationBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
  SourceBadge,
} from '@/components/shared/status-badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { AdminOrderRow } from '@/lib/api/admin'
import { formatPriceRangeShort } from '@/lib/custom-estimate'
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format'
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from '@/lib/labels'

function Total({ order }: { order: AdminOrderRow }) {
  if (order.awaitingEstimate) {
    return (
      <span className="flex flex-col items-end">
        <span className="text-label-md uppercase text-on-surface-variant">Perkiraan</span>
        <span className="font-semibold tabular-nums">{order.estimate ? formatPriceRangeShort(order.estimate) : 'Belum ada harga'}</span>
      </span>
    )
  }
  return <span className="font-bold tabular-nums">{formatRupiah(order.totalPrice)}</span>
}

function Flags({ order }: { order: AdminOrderRow }) {
  return (
    <>
      {order.awaitingVerification && <AwaitingVerificationBadge />}
      {order.waFailed && (
        <span className="inline-flex items-center gap-1 text-label-md text-error" title="Notifikasi WhatsApp gagal terkirim">
          <AlertTriangle className="size-4" aria-hidden="true" />
          WA gagal
        </span>
      )}
    </>
  )
}

/**
 * Kolom Status di tabel desktop: satu label ringkas (status pesanan) agar baris tetap sejajar.
 * Klik untuk melihat semua status: pembayaran, status pesanan, dan hal yang perlu diperhatikan.
 */
function StatusSummary({ order }: { order: AdminOrderRow }) {
  const navigate = useNavigate()
  const alerts = [order.awaitingVerification, order.waFailed].filter(Boolean).length
  const stop = (e: React.SyntheticEvent) => e.stopPropagation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={stop}
          className="group inline-flex items-center gap-1.5 rounded-full p-0.5 pr-1.5 transition-colors hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary data-[state=open]:bg-surface-container-high"
          aria-label={`Status pesanan ${order.code}: ${ORDER_STATUS_LABEL[order.orderStatus]}, pembayaran ${PAYMENT_STATUS_LABEL[order.paymentStatus]}${alerts ? `, ${alerts} perlu diperhatikan` : ''}. Lihat rincian status`}
        >
          <OrderStatusBadge status={order.orderStatus} />
          {alerts > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-warning-container text-label-sm tabular-nums text-warning" aria-hidden="true">
              {alerts}
            </span>
          )}
          <ChevronDown className="size-4 text-on-surface-variant transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64" onClick={stop}>
        <DropdownMenuLabel>Status Pesanan</DropdownMenuLabel>
        <div className="px-3 pb-2">
          <OrderStatusBadge status={order.orderStatus} />
        </div>
        <DropdownMenuLabel>Pembayaran</DropdownMenuLabel>
        <div className="px-3 pb-2">
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
        {alerts > 0 && (
          <>
            <DropdownMenuLabel>Perlu Diperhatikan</DropdownMenuLabel>
            <div className="flex flex-col gap-1.5 px-3 pb-2">
              {order.awaitingVerification && (
                <span className="inline-flex items-center gap-1.5 text-body-sm text-warning">
                  <FileSearch className="size-4 shrink-0" aria-hidden="true" />
                  Bukti transfer menunggu verifikasi
                </span>
              )}
              {order.waFailed && (
                <span className="inline-flex items-center gap-1.5 text-body-sm text-error">
                  <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                  Notifikasi WhatsApp gagal terkirim
                </span>
              )}
            </div>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(`/admin/pesanan/${order.id}`)}>
          <ExternalLink aria-hidden="true" />
          Buka detail pesanan
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function OrderList({ orders }: { orders: AdminOrderRow[] }) {
  const navigate = useNavigate()
  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Kode</TableHead>
              <TableHead>Pelanggan</TableHead>
              <TableHead>Produk</TableHead>
              <TableHead>Jadwal</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((o) => (
              <TableRow key={o.id} className="cursor-pointer" onClick={() => navigate(`/admin/pesanan/${o.id}`)}>
                <TableCell>
                  <Link to={`/admin/pesanan/${o.id}`} className="font-bold text-primary hover:text-secondary hover:underline" onClick={(e) => e.stopPropagation()}>
                    {o.code}
                  </Link>
                  <p className="text-body-sm text-on-surface-variant">{formatDateTime(o.createdAt)}</p>
                </TableCell>
                <TableCell>
                  <p className="font-semibold">{o.customerName}</p>
                  <SourceBadge source={o.source} />
                </TableCell>
                <TableCell className="max-w-56">
                  <p className="line-clamp-2">{o.productNameSnapshot}</p>
                  {o.items.length > 1 ? (
                    <p className="text-body-sm text-on-surface-variant">{o.quantity} item</p>
                  ) : (
                    o.quantity > 1 && <p className="text-body-sm text-on-surface-variant">× {o.quantity}</p>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatDate(o.pickupDate)}
                  <p className="text-body-sm text-on-surface-variant">{o.pickupTime} WIB</p>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <StatusSummary order={o} />
                </TableCell>
                <TableCell className="text-right">
                  <Total order={o} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {orders.map((o) => (
          <li key={o.id}>
            <Link
              to={`/admin/pesanan/${o.id}`}
              className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-primary">{o.code}</p>
                  <p className="truncate text-body-sm text-on-surface-variant">
                    {o.customerName} · {formatDate(o.pickupDate)}, {o.pickupTime}
                  </p>
                </div>
                <ChevronRight className="size-5 shrink-0 text-on-surface-variant" aria-hidden="true" />
              </div>
              <p className="line-clamp-1 text-body-sm">
                {o.productNameSnapshot}
                {o.items.length > 1 ? ` (${o.quantity} item)` : o.quantity > 1 && ` × ${o.quantity}`}
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <PaymentStatusBadge status={o.paymentStatus} />
                <OrderStatusBadge status={o.orderStatus} />
                <Flags order={o} />
              </div>
              <div className="flex items-center justify-between border-t border-outline-variant pt-3">
                <SourceBadge source={o.source} />
                <Total order={o} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

export function OrderListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Memuat pesanan">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-28 w-full rounded-2xl md:h-16" />
      ))}
    </div>
  )
}
