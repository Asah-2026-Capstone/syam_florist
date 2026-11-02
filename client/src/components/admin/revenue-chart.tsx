// Grafik batang pendapatan. Dimuat terpisah (React.lazy) agar Recharts tidak masuk bundel awal.
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipProps } from 'recharts'
import { formatRupiah } from '@/lib/format'
import type { ReportPoint } from '@/lib/reports'

// Terracotta yang lolos validator palet (kecerahan, saturasi, kontras ≥ 3:1 di permukaan putih)
const BAR_COLOR = '#9C4F3C'
const BAR_HOVER = '#845147'
const GRID = '#E8E1D5'
const INK_MUTED = '#5A665F'

function compactRupiah(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt`
  if (value >= 1_000) return `${Math.round(value / 1_000)} rb`
  return String(value)
}

function ChartTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload as ReportPoint
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest px-3 py-2 shadow-overlay">
      <p className="text-label-md text-on-surface-variant">{point.label}</p>
      <p className="text-label-lg tabular-nums text-on-surface">{formatRupiah(point.revenue)}</p>
      <p className="text-body-sm text-on-surface-variant">{point.count} transaksi</p>
    </div>
  )
}

export default function RevenueChart({ data }: { data: ReportPoint[] }) {
  const dense = data.length > 20
  return (
    <div className="h-72 w-full md:h-80" role="img" aria-label="Grafik batang pendapatan per periode. Rincian angka tersedia di tampilan tabel.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={dense ? 2 : '24%'}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tick={{ fill: INK_MUTED, fontSize: 12 }}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            tickFormatter={compactRupiah}
            tickLine={false}
            axisLine={false}
            tick={{ fill: INK_MUTED, fontSize: 12 }}
            width={52}
            allowDecimals={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(14,30,21,0.05)' }} />
          <Bar dataKey="revenue" name="Pendapatan" fill={BAR_COLOR} radius={[4, 4, 0, 0]} maxBarSize={36} activeBar={{ fill: BAR_HOVER }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
