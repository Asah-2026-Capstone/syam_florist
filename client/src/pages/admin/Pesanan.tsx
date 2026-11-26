import * as React from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PlusCircle, ReceiptText, Search, SlidersHorizontal, X } from 'lucide-react'
import { OrderList, OrderListSkeleton } from '@/components/admin/order-list'
import { FilterChip } from '@/components/shared/filter-chip'
import { Pagination } from '@/components/shared/misc'
import { SelectField } from '@/components/shared/select-field'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useAdminOrders } from '@/hooks/queries'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import type { AdminOrderFilters } from '@/lib/api/admin'
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, SOURCE_LABEL } from '@/lib/labels'
import { ORDER_SOURCES, ORDER_STATUSES, PAYMENT_STATUSES } from '@/lib/types'
import { cn } from '@/lib/utils'

const ALL = 'SEMUA'

function pick<T extends string>(value: string | null, allowed: readonly T[]) {
  return value && (allowed as readonly string[]).includes(value) ? (value as T) : undefined
}

export default function Pesanan() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = React.useState(params.get('q') ?? '')
  const q = useDebouncedValue(search.trim(), 300)

  const filters: AdminOrderFilters = {
    paymentStatus: pick(params.get('paymentStatus'), PAYMENT_STATUSES),
    orderStatus: pick(params.get('orderStatus'), ORDER_STATUSES),
    source: pick(params.get('source'), ORDER_SOURCES),
    awaitingVerification: params.get('verifikasi') === '1' || undefined,
    dateField: params.get('tgl') === 'ambil' ? 'pickupDate' : 'createdAt',
    from: params.get('dari') ?? undefined,
    to: params.get('sampai') ?? undefined,
    q: q || undefined,
    page: Number(params.get('hal')) || 1,
    pageSize: 10,
  }

  const update = React.useCallback(
    (patch: Record<string, string | undefined>, resetPage = true) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            if (v && v !== ALL) next.set(k, v)
            else next.delete(k)
          }
          if (resetPage) next.delete('hal')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  React.useEffect(() => {
    if ((params.get('q') ?? '') !== q) update({ q: q || undefined })
  }, [q, params, update])

  const query = useAdminOrders(filters)
  const activeCount = [filters.paymentStatus, filters.orderStatus, filters.source, filters.awaitingVerification, filters.from, filters.to].filter(Boolean).length
  const invalidRange = !!filters.from && !!filters.to && filters.from > filters.to

  const clearAll = () => {
    setSearch('')
    setParams({}, { replace: true })
  }

  const renderFilters = (prefix: string) => (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${prefix}-payment`}>Status pembayaran</Label>
        <SelectField
          id={`${prefix}-payment`}
          value={filters.paymentStatus ?? ALL}
          onValueChange={(v) => update({ paymentStatus: v })}
          options={[{ value: ALL, label: 'Semua' }, ...PAYMENT_STATUSES.map((s) => ({ value: s, label: PAYMENT_STATUS_LABEL[s] }))]}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${prefix}-order`}>Status pesanan</Label>
        <SelectField
          id={`${prefix}-order`}
          value={filters.orderStatus ?? ALL}
          onValueChange={(v) => update({ orderStatus: v })}
          options={[{ value: ALL, label: 'Semua' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] }))]}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${prefix}-source`}>Sumber</Label>
        <SelectField
          id={`${prefix}-source`}
          value={filters.source ?? ALL}
          onValueChange={(v) => update({ source: v })}
          options={[{ value: ALL, label: 'Semua' }, ...ORDER_SOURCES.map((s) => ({ value: s, label: SOURCE_LABEL[s] }))]}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${prefix}-datefield`}>Filter tanggal berdasarkan</Label>
        <SelectField
          id={`${prefix}-datefield`}
          value={filters.dateField === 'pickupDate' ? 'ambil' : 'pesan'}
          onValueChange={(v) => update({ tgl: v === 'ambil' ? 'ambil' : undefined })}
          options={[
            { value: 'pesan', label: 'Tanggal pesan' },
            { value: 'ambil', label: 'Tanggal ambil/kirim' },
          ]}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${prefix}-from`}>Dari tanggal</Label>
        <Input id={`${prefix}-from`} type="date" value={filters.from ?? ''} onChange={(e) => update({ dari: e.target.value || undefined })} />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${prefix}-to`}>Sampai tanggal</Label>
        <Input
          id={`${prefix}-to`}
          type="date"
          value={filters.to ?? ''}
          min={filters.from}
          onChange={(e) => update({ sampai: e.target.value || undefined })}
          aria-invalid={invalidRange || undefined}
          aria-describedby={invalidRange ? `${prefix}-range-error` : undefined}
        />
        {invalidRange && (
          <p id={`${prefix}-range-error`} className="text-body-sm text-error">
            Tanggal akhir harus setelah tanggal awal.
          </p>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-2">
        <div className="flex-1">
          <label htmlFor="cari-pesanan" className="sr-only">
            Cari kode pesanan atau nama pelanggan
          </label>
          <Input
            id="cari-pesanan"
            type="search"
            autoFocus
            icon={<Search aria-hidden="true" />}
            placeholder="Cari kode pesanan atau nama pelanggan"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoComplete="off"
          />
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" className="h-12 lg:hidden" aria-label={`Filter${activeCount ? `, ${activeCount} aktif` : ''}`}>
              <SlidersHorizontal aria-hidden="true" />
              {activeCount > 0 && (
                <span className="flex size-5 items-center justify-center rounded-full bg-secondary text-label-sm text-on-secondary">{activeCount}</span>
              )}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Filter Pesanan</SheetTitle>
              <SheetDescription>Saring berdasarkan status, sumber, dan tanggal.</SheetDescription>
            </SheetHeader>
            {renderFilters('m')}
            <Button variant="ghost" onClick={clearAll}>
              Hapus semua filter
            </Button>
          </SheetContent>
        </Sheet>
        <Button asChild variant="secondary" className="hidden h-12 sm:inline-flex">
          <Link to="/admin/transaksi/baru">
            <PlusCircle aria-hidden="true" />
            Transaksi Baru
          </Link>
        </Button>
      </div>

      <div className="hidden rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-4 lg:block">{renderFilters('d')}</div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter cepat">
        <FilterChip
          selected={filters.paymentStatus === 'MENUNGGU_HARGA'}
          onClick={() => update({ paymentStatus: filters.paymentStatus === 'MENUNGGU_HARGA' ? undefined : 'MENUNGGU_HARGA' })}
        >
          Menunggu harga
        </FilterChip>
        <FilterChip selected={!!filters.awaitingVerification} onClick={() => update({ verifikasi: filters.awaitingVerification ? undefined : '1' })}>
          Bukti perlu dicek
        </FilterChip>
        <FilterChip
          selected={filters.orderStatus === 'MENUNGGU_KONFIRMASI'}
          onClick={() => update({ orderStatus: filters.orderStatus === 'MENUNGGU_KONFIRMASI' ? undefined : 'MENUNGGU_KONFIRMASI' })}
        >
          Pesanan baru
        </FilterChip>
        <FilterChip
          selected={filters.paymentStatus === 'MENUNGGU_PEMBAYARAN'}
          onClick={() => update({ paymentStatus: filters.paymentStatus === 'MENUNGGU_PEMBAYARAN' ? undefined : 'MENUNGGU_PEMBAYARAN' })}
        >
          Belum bayar
        </FilterChip>
        <FilterChip selected={filters.orderStatus === 'DIPROSES'} onClick={() => update({ orderStatus: filters.orderStatus === 'DIPROSES' ? undefined : 'DIPROSES' })}>
          Sedang diproses
        </FilterChip>
        {(activeCount > 0 || q) && (
          <Button variant="ghost" size="sm" onClick={clearAll} className="shrink-0">
            <X aria-hidden="true" />
            Hapus filter
          </Button>
        )}
      </div>

      {query.isPending ? (
        <OrderListSkeleton rows={6} />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Daftar pesanan belum bisa dimuat" />
      ) : query.data.total === 0 ? (
        <EmptyState
          icon={<ReceiptText aria-hidden="true" />}
          title={activeCount || q ? 'Tidak ada pesanan yang cocok' : 'Belum ada pesanan'}
          description={activeCount || q ? 'Coba ubah kata pencarian atau hapus filter.' : 'Pesanan online dan transaksi manual akan muncul di sini.'}
          action={
            activeCount || q ? (
              <Button variant="outline" onClick={clearAll}>
                Hapus filter
              </Button>
            ) : (
              <Button asChild variant="secondary">
                <Link to="/admin/transaksi/baru">Catat Transaksi</Link>
              </Button>
            )
          }
        />
      ) : (
        <div className={cn('flex flex-col gap-4 transition-opacity', query.isFetching && 'opacity-60')}>
          <OrderList orders={query.data.items} />
          <Pagination
            page={query.data.page}
            pageSize={query.data.pageSize}
            total={query.data.total}
            onPageChange={(p) => update({ hal: String(p) }, false)}
          />
        </div>
      )}
    </div>
  )
}
