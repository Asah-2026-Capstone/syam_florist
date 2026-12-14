import * as React from 'react'
import { Link, useParams } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Banknote, Check, CheckCircle2, ChevronDown, Clock, Download, FileCheck2, PackageSearch, QrCode, Upload } from 'lucide-react'
import { PROOF_UPLOAD_MINUTES } from '@shared/order-rules'
import { AnimatedCheck, PetalFall, useCelebrateOnce } from '@/components/order/celebration'
import { AwaitingPricePage } from '@/components/order/awaiting-price'
import { OrderDetailsList } from '@/components/order/order-details-list'
import { Field } from '@/components/shared/field'
import { ImageUpload } from '@/components/shared/image-upload'
import { CopyButton, Price, RupiahInput, WhatsappIcon, whatsappLink } from '@/components/shared/misc'
import { EmptyState, ErrorState } from '@/components/shared/states'
import {
  AwaitingVerificationBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useOrderSummary, useUploadProof } from '@/hooks/queries'
import { useSeo } from '@/lib/seo'
import type { OrderSummary } from '@/lib/api/public'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { todayWib } from '@/lib/dates'
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format'
import { CANCEL_REASON_LABEL } from '@/lib/labels'
import { PAYMENT_ACCOUNT } from '@/lib/shop-info'
import { cn } from '@/lib/utils'
import { makeProofSchema, type ProofFormValues } from '@/lib/validation'

function SummarySkeleton() {
  return (
    <div className="container-page grid gap-6 py-10 lg:grid-cols-12" aria-busy="true" aria-label="Memuat ringkasan pesanan">
      <div className="flex flex-col gap-4 lg:col-span-7">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
      <div className="flex flex-col gap-4 lg:col-span-5">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    </div>
  )
}

function useCountdown(deadline: string | null, onExpire: () => void) {
  const [now, setNow] = React.useState(() => Date.now())
  const end = deadline ? Date.parse(deadline) : null
  const expired = end !== null && now >= end
  React.useEffect(() => {
    if (end === null || expired) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [end, expired])
  const onExpireRef = React.useRef(onExpire)
  onExpireRef.current = onExpire
  React.useEffect(() => {
    if (expired) onExpireRef.current()
  }, [expired])
  if (end === null) return null
  const left = Math.max(0, Math.ceil((end - now) / 1000))
  return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`
}

function confirmMessage(summary: OrderSummary) {
  const { order } = summary
  const latest = summary.proofs[summary.proofs.length - 1]
  return `Halo Syam Florist, saya sudah mengunggah bukti transfer untuk pesanan ${order.code} atas nama ${order.customerName}${
    latest ? ` sebesar ${formatRupiah(latest.amount)}` : ''
  }. Mohon dikonfirmasi.`
}

/**
 * Tanda "sudah menekan tombol konfirmasi WhatsApp" per bukti transfer, disimpan di browser.
 * Kita tidak bisa tahu pasti pesannya terkirim di WhatsApp, jadi ini hanya untuk mengubah petunjuk di layar.
 */
function useWaConfirmed(key: string) {
  const read = React.useCallback(() => {
    try {
      return localStorage.getItem(key) === '1'
    } catch {
      return false
    }
  }, [key])
  const [done, setDone] = React.useState(read)
  React.useEffect(() => setDone(read()), [read])
  const mark = () => {
    setDone(true)
    try {
      localStorage.setItem(key, '1')
    } catch {
      // Penyimpanan browser diblokir: petunjuk tetap berubah selama halaman terbuka
    }
  }
  return [done, mark] as const
}

type StepState = 'done' | 'current' | 'todo'

function ProgressSteps({ steps }: { steps: { label: string; state: StepState }[] }) {
  return (
    <ol className="flex flex-col gap-3" aria-label="Langkah pembayaran">
      {steps.map((s) => (
        <li key={s.label} className="flex items-center gap-3">
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-full border-2',
              s.state === 'done' && 'border-gold-light bg-gold-light text-primary',
              s.state === 'current' && 'border-gold-light',
              s.state === 'todo' && 'border-on-primary/30',
            )}
            aria-hidden="true"
          >
            {s.state === 'done' ? <Check className="size-4" strokeWidth={3} /> : s.state === 'current' ? <span className="size-2.5 animate-pulse rounded-full bg-gold-light" /> : null}
          </span>
          <span className={cn('text-body-md', s.state === 'todo' ? 'text-on-primary/60' : 'text-on-primary', s.state === 'current' && 'font-semibold')}>
            {s.label}
            <span className="sr-only">{s.state === 'done' ? ' (selesai)' : s.state === 'current' ? ' (langkah sekarang)' : ''}</span>
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Tampilan utama setelah bukti transfer terkirim: fokus pada konfirmasi WhatsApp ke toko */
function ProofSentPanel({ summary, justSent }: { summary: OrderSummary; justSent: boolean }) {
  const { order } = summary
  const latest = summary.proofs[summary.proofs.length - 1]
  // Kunci per jumlah bukti: bukti baru = konfirmasi baru
  const [confirmed, markConfirmed] = useWaConfirmed(`syam:wa-konfirmasi:${order.code}:${summary.proofs.length}`)
  const headingRef = React.useRef<HTMLHeadingElement>(null)

  // Baru saja terkirim: bawa pelanggan ke panel ini (di HP letaknya paling atas) dan umumkan ke pembaca layar
  React.useEffect(() => {
    if (!justSent) return
    window.scrollTo({ top: 0, behavior: 'smooth' })
    headingRef.current?.focus({ preventScroll: true })
  }, [justSent])

  const steps: { label: string; state: StepState }[] = [
    { label: 'Pesanan dibuat', state: 'done' },
    { label: 'Bukti transfer dikirim', state: 'done' },
    { label: 'Konfirmasi ke WhatsApp toko', state: confirmed ? 'done' : 'current' },
    { label: 'Admin memeriksa pembayaran', state: confirmed ? 'current' : 'todo' },
  ]

  return (
    <section className="relative animate-fade-up overflow-hidden rounded-2xl bg-primary p-6 text-on-primary md:p-8" aria-labelledby="proof-sent-title">
      <div className="flex flex-col gap-6">
        <div className="flex items-start gap-3">
          <AnimatedCheck animate={justSent} className="size-10 shrink-0 text-gold-light" />
          <div className="min-w-0">
            {/* Difokuskan lewat kode agar pembaca layar mengumumkannya; cincin fokus global tidak perlu tampil di judul */}
            <h1
              id="proof-sent-title"
              ref={headingRef}
              tabIndex={-1}
              className="font-display text-headline-md text-on-primary outline-none focus-visible:ring-0 focus-visible:ring-offset-0"
            >
              Bukti transfer terkirim
            </h1>
            {latest && (
              <p className="text-body-md text-on-primary/85">
                <span className="font-semibold tabular-nums">{formatRupiah(latest.amount)}</span> · transfer {formatDate(latest.transferAt)}
              </p>
            )}
          </div>
        </div>

        <ProgressSteps steps={steps} />

        <div className="flex flex-col gap-3 rounded-xl bg-on-primary/10 p-4" aria-live="polite">
          {confirmed ? (
            <p className="text-body-sm text-on-primary/90">
              <strong className="text-on-primary">Sudah dikirim?</strong> Admin akan mencocokkan bukti dengan mutasi rekening lalu membalas lewat WhatsApp.
              Bila pesan belum terkirim, tekan tombol di bawah lagi.
            </p>
          ) : (
            <p className="text-body-sm text-on-primary/90">
              <strong className="text-on-primary">Satu langkah lagi:</strong> kirim konfirmasi ke WhatsApp toko agar pembayaran Anda segera diperiksa. Pesannya
              sudah kami siapkan, Anda tinggal menekan kirim.
            </p>
          )}
          <Button
            asChild
            variant={confirmed ? 'outline' : 'whatsapp'}
            size="lg"
            className={cn(
              'h-auto min-h-12 whitespace-normal py-3 text-center',
              confirmed && 'border-on-primary/50 bg-transparent text-on-primary hover:bg-on-primary/10',
            )}
          >
            <a href={whatsappLink(summary.setting.whatsappAdmin, confirmMessage(summary))} target="_blank" rel="noreferrer" onClick={markConfirmed}>
              <WhatsappIcon className="size-5" />
              {confirmed ? 'Kirim Ulang Konfirmasi' : 'Konfirmasi ke WhatsApp Toko'}
            </a>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-on-primary/15 pt-4">
          <div className="min-w-0 flex-1">
            <p className="text-label-md uppercase text-on-primary/75">Kode pesanan</p>
            <p className="break-all font-body text-title-lg font-bold tracking-wide text-on-primary">{order.code}</p>
          </div>
          <CopyButton text={order.code} label="Salin kode pesanan" toastText="Kode pesanan disalin" />
        </div>
      </div>
    </section>
  )
}

function ProofForm({ summary, onSent }: { summary: OrderSummary; onSent: () => void }) {
  const { order } = summary
  const upload = useUploadProof(order.code)
  const schema = React.useMemo(() => makeProofSchema(), [])
  const remaining = order.totalPrice - order.amountPaid
  const defaultAmount = order.paymentStatus === 'MENUNGGU_PEMBAYARAN' ? summary.dpAmount : remaining
  const form = useForm<ProofFormValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { file: null, amount: defaultAmount, transferAt: todayWib() },
  })
  const errors = form.formState.errors

  const onSubmit = (values: ProofFormValues) =>
    upload.mutate(values, {
      // Tanpa popup: halaman berganti ke panel "Bukti transfer terkirim" (status dari server, tetap ada saat dimuat ulang)
      onSuccess: () => {
        form.reset({ file: null, amount: defaultAmount, transferAt: todayWib() })
        onSent()
      },
      onError: (e) => toast.error('Bukti transfer gagal dikirim', { description: errorMessage(e) }),
    })

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <span className="text-label-lg" id="proof-label">
          Foto bukti transfer / QRIS<span className="text-error" aria-hidden="true">*</span>
        </span>
        <Controller
          control={form.control}
          name="file"
          render={({ field }) => (
            <ImageUpload
              id="proof-file"
              files={field.value ? [field.value] : []}
              onChange={(files) => field.onChange(files[0] ?? null)}
              max={1}
              multiple={false}
              label="Pilih foto bukti transfer"
              invalid={!!errors.file}
              describedBy={errors.file ? 'proof-file-error' : undefined}
            />
          )}
        />
        {errors.file?.message && (
          <p id="proof-file-error" role="alert" className="text-body-sm text-error">
            {errors.file.message}
          </p>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="proof-amount" label="Nominal ditransfer" required error={errors.amount?.message}>
          {(p) => (
            <Controller
              control={form.control}
              name="amount"
              render={({ field }) => <RupiahInput {...p} ref={field.ref} value={field.value} onChange={field.onChange} onBlur={field.onBlur} />}
            />
          )}
        </Field>
        <Field id="proof-date" label="Tanggal transfer" required error={errors.transferAt?.message}>
          <Input type="date" max={todayWib()} {...form.register('transferAt')} />
        </Field>
      </div>
      <Button type="submit" variant="secondary" size="lg" loading={upload.isPending} loadingText="Mengunggah bukti...">
        <Upload aria-hidden="true" />
        Kirim Bukti Transfer
      </Button>
      {upload.isPending && (
        <p role="status" className="text-center text-body-sm text-on-surface-variant">
          Mengunggah bukti transfer... jangan tutup halaman ini.
        </p>
      )}
      <p className="text-body-sm text-on-surface-variant">
        Status pembayaran tidak langsung berubah. Admin akan mencocokkan bukti dengan mutasi rekening terlebih dahulu.
      </p>
    </form>
  )
}

/** Poster QRIS toko (GoPay Merchant), disajikan dari client/public */
const QRIS_IMAGE = '/images/pembayaran/qris-syam-florist.png'

function PaymentCard({ summary, onExpire }: { summary: OrderSummary; onExpire: () => void }) {
  const { order, setting } = summary
  const remaining = Math.max(0, order.totalPrice - order.amountPaid)
  const countdown = useCountdown(summary.proofDeadline, onExpire)
  const adminNotes = order.customItems.map((i) => i.adminNote).filter((n): n is string => !!n)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Banknote className="size-5 text-secondary" aria-hidden="true" />
          Instruksi Pembayaran
        </CardTitle>
        <CardDescription>Transfer manual ke rekening berikut, atau bayar lewat QRIS.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="rounded-xl border border-outline-variant bg-surface-container-low/80 p-4">
          <p className="text-body-sm text-on-surface-variant">{PAYMENT_ACCOUNT.bankName}</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className="font-body text-headline-sm font-bold tabular-nums tracking-wider text-primary">{PAYMENT_ACCOUNT.accountNo}</p>
            <CopyButton text={PAYMENT_ACCOUNT.accountNo} label="Salin nomor rekening" toastText="Nomor rekening disalin" />
          </div>
          <p className="text-body-sm">a.n. {PAYMENT_ACCOUNT.accountName}</p>
        </div>

        <div className="flex items-center gap-3 text-body-sm text-on-surface-variant" aria-hidden="true">
          <span className="h-px flex-1 bg-outline-variant" />
          atau
          <span className="h-px flex-1 bg-outline-variant" />
        </div>

        <div className="flex flex-col items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-low/80 p-4">
          <p className="flex items-center gap-2 self-start text-label-lg text-primary">
            <QrCode className="size-5 text-secondary" aria-hidden="true" />
            Bayar lewat QRIS
          </p>
          <img
            src={QRIS_IMAGE}
            alt="Kode QRIS Syam Florist untuk pembayaran lewat GoPay, m-banking, atau e-wallet lain"
            width={1024}
            height={1536}
            loading="lazy"
            decoding="async"
            className="w-full max-w-[280px] rounded-xl"
          />
          <p className="text-center text-body-sm text-on-surface-variant">
            Scan dengan GoPay, OVO, DANA, ShopeePay, atau m-banking. Ketik nominal sesuai DP, lalu simpan tangkapan layar bukti pembayarannya.
          </p>
          <Button asChild variant="outline" size="sm">
            <a href={QRIS_IMAGE} download="QRIS-Syam-Florist.png">
              <Download aria-hidden="true" />
              Unduh QRIS
            </a>
          </Button>
        </div>

        {adminNotes.length > 0 && (
          <div className="rounded-xl border border-gold/40 bg-gold-pale/60 p-4 text-body-sm">
            <p className="text-label-lg text-primary">Catatan dari admin</p>
            {adminNotes.map((n) => (
              <p key={n} className="mt-1 text-on-surface">
                {n}
              </p>
            ))}
          </div>
        )}
        <dl className="flex flex-col gap-2">
            {order.shippingFee > 0 && (
              <>
                <div className="flex justify-between gap-3 text-body-sm text-on-surface-variant">
                  <dt>Harga pesanan</dt>
                  <dd className="tabular-nums">{formatRupiah(order.totalPrice - order.shippingFee)}</dd>
                </div>
                <div className="flex justify-between gap-3 text-body-sm text-on-surface-variant">
                  <dt>Ongkir</dt>
                  <dd className="tabular-nums">{formatRupiah(order.shippingFee)}</dd>
                </div>
              </>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-body-md">Total pesanan</dt>
              <dd>
                <Price value={order.totalPrice} className="text-title-md" />
              </dd>
            </div>
            {order.paymentStatus === 'MENUNGGU_PEMBAYARAN' && (
              <div className="flex justify-between gap-3 rounded-xl bg-secondary-fixed/50 p-3">
                <dt className="text-body-md font-semibold text-on-secondary-container">
                  DP {setting.dpPercent}%{order.shippingFee > 0 && <span className="block text-body-sm font-normal">dari harga pesanan, ongkir dibayar saat pelunasan</span>}
                </dt>
                <dd>
                  <Price value={summary.dpAmount} className="text-headline-sm text-secondary" />
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-3 text-body-sm text-on-surface-variant">
              <dt>Sudah dibayar</dt>
              <dd className="font-bold tabular-nums">{formatRupiah(order.amountPaid)}</dd>
            </div>
            <div className="flex justify-between gap-3 text-body-sm text-on-surface-variant">
              <dt>Sisa pelunasan</dt>
              <dd className="font-bold tabular-nums">{formatRupiah(remaining)}</dd>
            </div>
        </dl>

        {summary.proofDeadline && countdown && (
          <div className="flex gap-3 rounded-xl border border-secondary/40 bg-secondary-fixed/40 p-4 text-body-sm text-on-secondary-container" role="timer">
            <Clock className="mt-0.5 size-5 shrink-0 text-secondary" aria-hidden="true" />
            <div>
              <p>
                Transfer lalu unggah bukti dalam <strong className="tabular-nums text-title-md">{countdown}</strong>
              </p>
              <p className="mt-1 text-on-surface-variant">
                Batas {formatDateTime(summary.proofDeadline)}. Pesanan dibatalkan otomatis bila bukti belum diunggah dalam {PROOF_UPLOAD_MINUTES} menit.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function SuksesPesan() {
  const { kode = '' } = useParams()
  useSeo({ title: `Pesanan ${kode}`, noindex: true })
  const query = useOrderSummary(kode)
  // Perayaan hanya untuk pesanan yang masih aktif, dan hanya pada kunjungan pertama
  const celebrate = useCelebrateOnce(kode, !!query.data && query.data.order.orderStatus !== 'DIBATALKAN')
  // Bertambah setiap bukti berhasil diunggah di kunjungan ini: memicu animasi centang & menggulir ke panel
  const [sentCount, setSentCount] = React.useState(0)

  if (query.isPending) return <SummarySkeleton />
  if (query.isError) {
    const notFound = query.error instanceof ApiError && query.error.code === 'NOT_FOUND'
    return (
      <div className="container-page py-12">
        {notFound ? (
          <EmptyState
            icon={<PackageSearch aria-hidden="true" />}
            title="Pesanan tidak ditemukan"
            description={`Kami tidak menemukan pesanan dengan kode ${kode}. Periksa kembali kode Anda atau cek status pesanan dengan nomor WhatsApp.`}
            action={
              <>
                <Button asChild>
                  <Link to="/cek-pesanan">Cek Status Pesanan</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/katalog">Lihat Katalog</Link>
                </Button>
              </>
            }
          />
        ) : (
          <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Ringkasan pesanan belum bisa dimuat" />
        )}
      </div>
    )
  }

  const summary = query.data
  const { order } = summary
  const canUpload = order.orderStatus !== 'DIBATALKAN' && order.paymentStatus !== 'LUNAS'
  // Bukti sudah dikirim dan menunggu diperiksa admin: halaman berganti fokus ke konfirmasi WhatsApp
  const proofSent = summary.awaitingVerification && order.orderStatus !== 'DIBATALKAN'
  const proofForm = <ProofForm key={summary.proofs.length} summary={summary} onSent={() => setSentCount((n) => n + 1)} />

  // Pesanan custom yang belum diberi harga: halaman tunggu, belum ada pembayaran
  if (summary.awaitingEstimate) return <AwaitingPricePage summary={summary} />

  return (
    <div className="container-page py-8 md:py-12">
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          {proofSent ? (
            <ProofSentPanel key={summary.proofs.length} summary={summary} justSent={sentCount > 0} />
          ) : (
            <section className="relative animate-fade-up overflow-hidden rounded-2xl bg-primary p-6 text-on-primary md:p-8" aria-labelledby="sukses-title">
              {celebrate && <PetalFall />}
              <div className="relative z-[1] flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <AnimatedCheck animate={celebrate} className="size-8 shrink-0 text-primary-fixed" />
                  <h1 id="sukses-title" className="font-display text-headline-md text-on-primary">
                    Pesanan Anda sudah kami terima
                  </h1>
                </div>
                <p className="text-body-md text-on-primary/85">
                  {summary.proofDeadline
                      ? `Terima kasih! Transfer DP lalu unggah buktinya dalam ${PROOF_UPLOAD_MINUTES} menit, kemudian kirim konfirmasi ke WhatsApp toko.`
                      : 'Terima kasih! Status pesanan bisa Anda pantau di halaman ini atau di Cek Pesanan.'}
                </p>
                <div className={cn('flex flex-wrap items-center gap-3 rounded-xl bg-on-primary/10 p-4', celebrate && 'gold-sheen [--sheen-delay:1300ms]')}>
                  <div className="min-w-0 flex-1">
                    <p className="text-label-md uppercase text-on-primary/75">Kode pesanan</p>
                    <p className="break-all font-body text-headline-sm font-bold tracking-wide text-on-primary sm:text-headline-md">{order.code}</p>
                  </div>
                  <CopyButton text={order.code} label="Salin kode pesanan" toastText="Kode pesanan disalin" />
                </div>
                <p className="text-body-sm text-on-primary/75">Simpan kode ini untuk mengecek status pesanan.</p>
              </div>
            </section>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Ringkasan Pesanan</CardTitle>
              <div className="flex flex-wrap gap-2 pt-1">
                <PaymentStatusBadge status={order.paymentStatus} />
                <OrderStatusBadge status={order.orderStatus} />
                {summary.awaitingVerification && <AwaitingVerificationBadge />}
              </div>
            </CardHeader>
            <CardContent>
              <OrderDetailsList order={order} />
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <PaymentCard summary={summary} onExpire={() => query.refetch()} />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileCheck2 className="size-5 text-secondary" aria-hidden="true" />
                {proofSent ? 'Bukti Transfer' : 'Unggah Bukti Transfer'}
              </CardTitle>
              <CardDescription>
                {proofSent
                  ? 'Bukti Anda sedang menunggu diperiksa admin.'
                  : 'Setelah bukti terkirim, konfirmasikan lewat WhatsApp agar admin segera memeriksanya.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {summary.proofs.length > 0 && (
                <ul className="flex flex-col gap-2" aria-label="Bukti transfer yang sudah dikirim">
                  {summary.proofs.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-low/80 px-4 py-3 text-body-sm">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="size-4 text-available" aria-hidden="true" />
                        {formatRupiah(p.amount)}
                      </span>
                      <span className="text-on-surface-variant">Transfer {formatDate(p.transferAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
              {canUpload && proofSent ? (
                // Form diciutkan: hanya untuk berjaga-jaga bila salah unggah foto atau nominal
                <details className="group rounded-xl border border-outline-variant px-4 py-1">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-label-lg text-primary [&::-webkit-details-marker]:hidden">
                    Salah unggah? Kirim bukti lain
                    <ChevronDown className="size-4 transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="pb-4 pt-2">{proofForm}</div>
                </details>
              ) : canUpload ? (
                proofForm
              ) : (
                <p className="text-body-sm text-on-surface-variant">
                  {order.orderStatus === 'DIBATALKAN'
                    ? order.cancelReason === 'WAKTU_HABIS'
                      ? `Pesanan ini dibatalkan otomatis karena bukti transfer tidak diunggah dalam ${PROOF_UPLOAD_MINUTES} menit. Silakan buat pesanan baru.`
                      : `Pesanan ini sudah dibatalkan${order.cancelReason ? ` (${CANCEL_REASON_LABEL[order.cancelReason].toLowerCase()})` : ''}. Silakan hubungi kami atau buat pesanan baru.`
                    : 'Pembayaran pesanan ini sudah lunas. Terima kasih!'}
                </p>
              )}
            </CardContent>
          </Card>

          <Button asChild variant="outline" size="lg">
            <Link to={`/cek-pesanan?kode=${order.code}`}>Cek Status Pesanan</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
