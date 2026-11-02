import { Link } from 'react-router-dom'
import { ArrowRight, FileCheck2, Hourglass, PackagePlus, PlusCircle, ReceiptText, Wallet } from 'lucide-react'
import { OrderList, OrderListSkeleton } from '@/components/admin/order-list'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useDashboard } from '@/hooks/queries'
import { formatDate, formatRupiah } from '@/lib/format'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: string
  note: string
  icon: React.ReactNode
  to: string
  highlight?: boolean
}

function StatCard({ label, value, note, icon, to, highlight }: StatCardProps) {
  return (
    <Link
      to={to}
      className={cn(
        'group flex flex-col gap-3 rounded-2xl border p-4 shadow-sm transition-shadow duration-200 hover:shadow-md md:p-5',
        highlight ? 'border-primary bg-primary text-on-primary' : 'border-outline-variant bg-surface-container-lowest',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={cn('text-label-md uppercase', highlight ? 'text-on-primary/80' : 'text-on-surface-variant')}>{label}</p>
        <span
          className={cn(
            'flex size-9 items-center justify-center rounded-xl [&_svg]:size-[18px]',
            highlight ? 'bg-on-primary/10 text-on-primary' : 'bg-primary-fixed/70 text-primary',
          )}
        >
          {icon}
        </span>
      </div>
      <p className={cn('font-body text-headline-sm font-bold tabular-nums md:text-headline-md', highlight ? 'text-on-primary' : 'text-primary')}>{value}</p>
      <p className={cn('flex items-center gap-1 text-body-sm', highlight ? 'text-on-primary/80' : 'text-on-surface-variant')}>
        {note}
        <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </p>
    </Link>
  )
}

export default function Dashboard() {
  const query = useDashboard()
  const today = formatDate(new Date())

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-body-sm text-on-surface-variant">{today}</p>
          <p className="font-display text-headline-sm text-primary">Selamat bekerja! Ini ringkasan toko hari ini.</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="secondary">
            <Link to="/admin/transaksi/baru">
              <PlusCircle aria-hidden="true" />
              Transaksi Baru
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/admin/produk/baru">
              <PackagePlus aria-hidden="true" />
              <span className="hidden sm:inline">Tambah Produk</span>
              <span className="sm:hidden">Produk</span>
            </Link>
          </Button>
        </div>
      </div>

      {query.isPending ? (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-2xl" />
            ))}
          </div>
          <OrderListSkeleton />
        </>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Ringkasan belum bisa dimuat" />
      ) : (
        <>
          <section aria-label="Ringkasan angka" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <StatCard label="Pesanan hari ini" value={String(query.data.ordersToday)} note="Lihat pesanan" icon={<ReceiptText aria-hidden="true" />} to="/admin/pesanan" />
            <StatCard
              label="Menunggu pembayaran"
              value={String(query.data.awaitingPayment)}
              note="Perlu ditagih"
              icon={<Hourglass aria-hidden="true" />}
              to="/admin/pesanan?paymentStatus=MENUNGGU_PEMBAYARAN"
            />
            <StatCard
              label="Pendapatan bulan ini"
              value={formatRupiah(query.data.revenueThisMonth)}
              note="Buka laporan"
              icon={<Wallet aria-hidden="true" />}
              to="/admin/laporan"
              highlight
            />
            <StatCard
              label="Bukti perlu dicek"
              value={String(query.data.awaitingVerification)}
              note="Verifikasi sekarang"
              icon={<FileCheck2 aria-hidden="true" />}
              to="/admin/pesanan?verifikasi=1"
            />
          </section>

          <section aria-labelledby="terbaru-title" className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 id="terbaru-title" className="font-display text-headline-sm">
                Pesanan terbaru
              </h2>
              <Button asChild variant="ghost" size="sm">
                <Link to="/admin/pesanan">
                  Semua pesanan
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
            </div>
            {query.data.recentOrders.length === 0 ? (
              <EmptyState
                icon={<ReceiptText aria-hidden="true" />}
                title="Belum ada pesanan"
                description="Pesanan online dan transaksi manual akan muncul di sini."
                action={
                  <Button asChild variant="secondary">
                    <Link to="/admin/transaksi/baru">Catat Transaksi</Link>
                  </Button>
                }
              />
            ) : (
              <OrderList orders={query.data.recentOrders} />
            )}
          </section>
        </>
      )}
    </div>
  )
}
