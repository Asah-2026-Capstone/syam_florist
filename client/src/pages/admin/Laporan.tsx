import * as React from 'react'
import { toast } from 'sonner'
import { BarChart3, Download, Receipt, Table2, TrendingUp, Trophy, Wallet } from 'lucide-react'
import { FilterChip } from '@/components/shared/filter-chip'
import { SegmentedControl } from '@/components/shared/segmented-control'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useExportCsv, useReport } from '@/hooks/queries'
import { errorMessage } from '@/lib/api/errors'
import { addDays, todayWib } from '@/lib/dates'
import { formatDateShort, formatRupiah } from '@/lib/format'
import type { Granularity } from '@/lib/reports'
import { cn } from '@/lib/utils'
import { reportRangeSchema } from '@/lib/validation'

const RevenueChart = React.lazy(() => import('@/components/admin/revenue-chart'))

type Preset = 'HARI_INI' | '7_HARI' | 'BULAN_INI' | 'BULAN_LALU' | 'BEBAS'

function presetRange(preset: Exclude<Preset, 'BEBAS'>) {
  const today = todayWib()
  const monthStart = `${today.slice(0, 7)}-01`
  switch (preset) {
    case 'HARI_INI':
      return { from: today, to: today }
    case '7_HARI':
      return { from: addDays(today, -6), to: today }
    case 'BULAN_INI':
      return { from: monthStart, to: today }
    case 'BULAN_LALU': {
      const lastMonthEnd = addDays(monthStart, -1)
      return { from: `${lastMonthEnd.slice(0, 7)}-01`, to: lastMonthEnd }
    }
  }
}

const PRESETS: { value: Preset; label: string }[] = [
  { value: 'HARI_INI', label: 'Hari Ini' },
  { value: '7_HARI', label: '7 Hari' },
  { value: 'BULAN_INI', label: 'Bulan Ini' },
  { value: 'BULAN_LALU', label: 'Bulan Lalu' },
  { value: 'BEBAS', label: 'Rentang Bebas' },
]

function Metric({ label, value, icon, note }: { label: string; value: string; icon: React.ReactNode; note?: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm md:p-5">
      <div className="flex items-center justify-between">
        <p className="text-label-md uppercase text-on-surface-variant">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary-fixed/70 text-primary [&_svg]:size-[18px]">{icon}</span>
      </div>
      <p className="font-body text-headline-sm font-bold tabular-nums text-primary md:text-headline-md">{value}</p>
      {note && <p className="text-body-sm text-on-surface-variant">{note}</p>}
    </div>
  )
}

function downloadCsv(content: string, filename: string) {
  // BOM agar Excel membaca karakter dengan benar
  const blob = new Blob(['﻿' + content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export default function Laporan() {
  const [preset, setPreset] = React.useState<Preset>('BULAN_INI')
  const [custom, setCustom] = React.useState(() => presetRange('BULAN_INI'))
  const [granularity, setGranularity] = React.useState<Granularity | undefined>(undefined)
  const [view, setView] = React.useState<'grafik' | 'tabel'>('grafik')

  const range = preset === 'BEBAS' ? custom : presetRange(preset)
  const rangeCheck = reportRangeSchema.safeParse(range)
  const rangeError = rangeCheck.success ? undefined : rangeCheck.error.issues[0].message
  const report = useReport(range.from, range.to, granularity, rangeCheck.success)
  const exportCsv = useExportCsv()
  const data = report.data

  const onExport = () =>
    exportCsv.mutate(range, {
      onSuccess: (csv) => {
        downloadCsv(csv, `laporan-syam-florist-${range.from}-sd-${range.to}.csv`)
        toast.success('Laporan CSV diunduh')
      },
      onError: (e) => toast.error('Ekspor gagal', { description: errorMessage(e) }),
    })

  const rangeLabel = range.from === range.to ? formatDateShort(range.from) : `${formatDateShort(range.from)} – ${formatDateShort(range.to)}`

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="flex flex-col gap-4 pt-5 md:pt-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1" role="group" aria-label="Pilih rentang tanggal">
              {PRESETS.map((p) => (
                <FilterChip key={p.value} selected={preset === p.value} onClick={() => setPreset(p.value)}>
                  {p.label}
                </FilterChip>
              ))}
            </div>
            <Button variant="outline" onClick={onExport} loading={exportCsv.isPending} loadingText="Menyiapkan CSV..." disabled={!rangeCheck.success}>
              <Download aria-hidden="true" />
              Ekspor CSV
            </Button>
          </div>
          {preset === 'BEBAS' && (
            <div className="grid gap-4 sm:grid-cols-2 lg:max-w-xl">
              <div className="flex flex-col gap-2">
                <Label htmlFor="r-from">Dari tanggal</Label>
                <Input id="r-from" type="date" value={custom.from} max={todayWib()} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="r-to">Sampai tanggal</Label>
                <Input
                  id="r-to"
                  type="date"
                  value={custom.to}
                  min={custom.from}
                  onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))}
                  aria-invalid={rangeError ? true : undefined}
                  aria-describedby={rangeError ? 'r-error' : undefined}
                />
              </div>
              {rangeError && (
                <p id="r-error" role="alert" className="text-body-sm text-error sm:col-span-2">
                  {rangeError}
                </p>
              )}
            </div>
          )}
          <p className="text-body-sm text-on-surface-variant">
            Periode: <strong className="text-on-surface">{rangeLabel}</strong> · Zona waktu WIB · Pesanan dibatalkan tidak dihitung.
          </p>
        </CardContent>
      </Card>

      {!rangeCheck.success ? null : report.isPending ? (
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Memuat laporan">
          <div className="grid gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      ) : report.isError ? (
        <ErrorState error={report.error} onRetry={() => report.refetch()} retrying={report.isFetching} title="Laporan belum bisa dimuat" />
      ) : data ? (
        <div className={cn('flex flex-col gap-5 transition-opacity', report.isFetching && 'opacity-60')}>
          <section aria-label="Ringkasan penjualan" className="grid gap-3 sm:grid-cols-3 lg:gap-4">
            <Metric label="Total pendapatan" value={formatRupiah(data.totalRevenue)} icon={<Wallet aria-hidden="true" />} note="Dari DP, pelunasan, dan transaksi manual" />
            <Metric label="Jumlah transaksi" value={String(data.transactionCount)} icon={<Receipt aria-hidden="true" />} note="Pesanan berstatus DP atau Lunas" />
            <Metric label="Rata-rata transaksi" value={formatRupiah(data.averageValue)} icon={<TrendingUp aria-hidden="true" />} />
          </section>

          <Card>
            <CardHeader className="flex-col gap-3 space-y-0 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="size-5 text-secondary" aria-hidden="true" />
                  Pendapatan {data.granularity === 'day' ? 'Harian' : 'Bulanan'}
                </CardTitle>
                <CardDescription>Arahkan kursor atau ketuk batang untuk melihat rincian.</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <SegmentedControl
                  name="granularity"
                  aria-label="Satuan waktu"
                  value={data.granularity}
                  onChange={(v) => setGranularity(v)}
                  options={[
                    { value: 'day', label: 'Harian' },
                    { value: 'month', label: 'Bulanan' },
                  ]}
                />
                <SegmentedControl
                  name="view"
                  aria-label="Tampilan data"
                  value={view}
                  onChange={setView}
                  options={[
                    { value: 'grafik', label: 'Grafik', icon: <BarChart3 aria-hidden="true" /> },
                    { value: 'tabel', label: 'Tabel', icon: <Table2 aria-hidden="true" /> },
                  ]}
                />
              </div>
            </CardHeader>
            <CardContent>
              {data.transactionCount === 0 ? (
                <EmptyState title="Belum ada penjualan di periode ini" description="Coba pilih rentang tanggal lain." icon={<BarChart3 aria-hidden="true" />} />
              ) : view === 'grafik' ? (
                <React.Suspense fallback={<Skeleton className="h-72 w-full md:h-80" />}>
                  <RevenueChart data={data.series} />
                </React.Suspense>
              ) : (
                <div className="max-h-96 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>{data.granularity === 'day' ? 'Tanggal' : 'Bulan'}</TableHead>
                        <TableHead className="text-right">Transaksi</TableHead>
                        <TableHead className="text-right">Pendapatan</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.series.map((s) => (
                        <TableRow key={s.key}>
                          <TableCell>{s.label}</TableCell>
                          <TableCell className="text-right tabular-nums">{s.count}</TableCell>
                          <TableCell className="text-right font-bold tabular-nums">{formatRupiah(s.revenue)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="size-5 text-secondary" aria-hidden="true" />
                Produk Terlaris
              </CardTitle>
              <CardDescription>Berdasarkan jumlah unit terjual pada periode ini.</CardDescription>
            </CardHeader>
            <CardContent>
              {data.bestSellers.length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">Belum ada produk terjual pada periode ini.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Produk</TableHead>
                      <TableHead className="text-right">Unit</TableHead>
                      <TableHead className="text-right">Pendapatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.bestSellers.map((b, i) => (
                      <TableRow key={b.name}>
                        <TableCell className="font-bold text-on-surface-variant">{i + 1}</TableCell>
                        <TableCell className="min-w-40 font-semibold">{b.name}</TableCell>
                        <TableCell className="text-right tabular-nums">{b.quantity}</TableCell>
                        <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">{formatRupiah(b.revenue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  )
}
