// Halaman "Pesanan custom terkirim" (status Menunggu Harga): belum perlu bayar, tanpa hitung mundur.
import { Link } from 'react-router-dom'
import { Check, Clock } from 'lucide-react'
import { CopyButton } from '@/components/shared/misc'
import { Button } from '@/components/ui/button'
import type { OrderSummary } from '@/lib/api/public'
import { formatPriceRangeCompact, formatPriceRangeShort } from '@/lib/custom-estimate'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { CUSTOM_SIZE_LABEL } from '@/lib/labels'
import { PROOF_UPLOAD_MINUTES } from '@/lib/order-rules'
import type { CustomKind } from '@/lib/types'

/** Nama ringkas untuk baris ringkasan harga: "Buket custom · Sedang" */
const SHORT_KIND: Record<CustomKind, string> = {
  BUKET: 'Buket',
  BUKET_UANG: 'Buket uang',
  BUNGA_MEJA: 'Bunga meja',
  PAPAN: 'Papan',
  STANDING: 'Standing flower',
}
import { cn } from '@/lib/utils'
import { OrderDetailsList } from './order-details-list'

type StepState = 'done' | 'active' | 'todo'

function Timeline({ steps }: { steps: { label: string; detail: string; state: StepState }[] }) {
  return (
    <ol className="flex flex-col" aria-label="Langkah selanjutnya">
      {steps.map((s, i) => (
        <li key={s.label} className="relative flex gap-4 pb-6 last:pb-0" aria-current={s.state === 'active' ? 'step' : undefined}>
          {i < steps.length - 1 && (
            <span
              className={cn('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5', s.state === 'done' ? 'bg-primary' : 'bg-gold-light')}
              aria-hidden="true"
            />
          )}
          <span
            className={cn(
              'relative flex size-8 shrink-0 items-center justify-center rounded-full',
              s.state === 'done' && 'bg-primary text-on-primary',
              s.state === 'active' && 'border-2 border-primary bg-secondary-fixed',
              s.state === 'todo' && 'border-2 border-outline/60 bg-surface-container-lowest',
            )}
          >
            {s.state === 'done' && <Check className="size-4" aria-hidden="true" />}
            <span className="sr-only">{s.state === 'done' ? 'Selesai: ' : s.state === 'active' ? 'Sedang berlangsung: ' : 'Berikutnya: '}</span>
          </span>
          <span className="flex flex-col pt-0.5">
            <span className="text-title-md text-on-surface">{s.label}</span>
            <span className="text-body-sm text-on-surface-variant">{s.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

export function AwaitingPricePage({ summary }: { summary: OrderSummary }) {
  const { order, setting } = summary
  const steps = [
    {
      label: 'Pesanan terkirim',
      detail: formatDateTime(order.createdAt),
      state: 'done' as const,
    },
    {
      label: 'Admin mengirim harga final',
      detail: `Lewat WhatsApp ke nomor Anda, pada jam buka toko (${setting.openHours}).`,
      state: 'active' as const,
    },
    {
      label: `Bayar DP dalam ${PROOF_UPLOAD_MINUTES} menit`,
      detail: 'Buka tautan di pesan WhatsApp. Hitung mundur mulai saat harga dikirim.',
      state: 'todo' as const,
    },
    {
      label: 'Florist mulai merangkai',
      detail: 'Setelah pembayaran terverifikasi.',
      state: 'todo' as const,
    },
  ]

  return (
    <div className="mx-auto flex w-full max-w-xl animate-fade-up flex-col gap-6 px-4 py-10 md:py-14">
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-secondary-fixed text-primary">
          <Clock className="size-7" aria-hidden="true" />
        </span>
        <h1 className="font-display text-headline-lg text-primary md:text-display-md">Pesanan custom terkirim</h1>
        <p className="text-body-md text-on-surface-variant">Belum perlu bayar. Kami cek dulu ketersediaan bunganya.</p>
        <div className="mt-1 flex items-center gap-3 rounded-2xl border border-gold/50 bg-surface-container-lowest py-2 pl-5 pr-2">
          <span className="sr-only">Kode pesanan</span>
          <span className="font-body text-headline-sm font-bold tracking-wider text-on-surface">{order.code}</span>
          <CopyButton text={order.code} label="Salin kode pesanan" toastText="Kode pesanan disalin" />
        </div>
      </header>

      <section className="rounded-2xl bg-surface-container-lowest p-5 shadow-card md:p-6" aria-labelledby="next-title">
        <h2 id="next-title" className="mb-4 font-body text-title-md text-on-surface">
          Langkah selanjutnya
        </h2>
        <Timeline steps={steps} />
      </section>

      <section className="rounded-2xl bg-surface-container p-5" aria-label="Ringkasan harga">
        <ul className="flex flex-col gap-2 text-body-md">
          {order.customItems.map((c) => (
            <li key={c.id} className="flex justify-between gap-4">
              <span className="min-w-0 text-on-surface">
                {SHORT_KIND[c.kind]} custom · {CUSTOM_SIZE_LABEL[c.size]}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {c.estimateMax > 0
                  ? formatPriceRangeShort({
                      min: c.estimateMin,
                      max: c.estimateMax,
                    })
                  : 'Menunggu harga'}
              </span>
            </li>
          ))}
          {order.items.map((i) => (
            <li key={i.id} className="flex justify-between gap-4">
              <span className="min-w-0 text-on-surface">
                {i.productNameSnapshot} × {i.quantity}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">{formatRupiah(i.unitPrice * i.quantity)}</span>
            </li>
          ))}
        </ul>
        {summary.estimate && (
          <div className="mt-3 flex flex-wrap justify-between gap-x-4 border-t border-outline-variant pt-3">
            <span className="text-body-md text-on-surface">Perkiraan total</span>
            <span className="text-title-md tabular-nums text-primary">{formatPriceRangeCompact(summary.estimate)}</span>
          </div>
        )}
      </section>

      <details className="group rounded-2xl bg-surface-container-lowest px-5 py-3 shadow-card">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-label-lg text-primary [&::-webkit-details-marker]:hidden">
          Rincian pesanan
          <span className="text-body-sm font-normal text-on-surface-variant group-open:hidden">Lihat</span>
          <span className="hidden text-body-sm font-normal text-on-surface-variant group-open:inline">Tutup</span>
        </summary>
        <OrderDetailsList order={order} />
      </details>

      <div className="flex flex-col gap-3">
        <Button asChild size="lg" className="w-full">
          <Link to={`/cek-pesanan?kode=${order.code}`}>Cek status pesanan</Link>
        </Button>
        <p className="text-center text-body-sm text-on-surface-variant">Harga tidak cocok? Balas pesan WhatsApp admin untuk menyesuaikan atau membatalkan.</p>
      </div>
    </div>
  )
}
