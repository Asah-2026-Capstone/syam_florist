import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Hash, Phone, Search, SearchX } from 'lucide-react'
import { OrderDetailsList } from '@/components/order/order-details-list'
import { ReviewForm } from '@/components/order/review-form'
import { Field } from '@/components/shared/field'
import { PageHeader, Price } from '@/components/shared/misc'
import { ErrorState } from '@/components/shared/states'
import {
  AwaitingVerificationBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
} from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useCheckOrder } from '@/hooks/queries'
import { useStaticSeo } from '@/lib/seo'
import type { OrderStatusResult } from '@/lib/api/public'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { formatPriceRangeShort } from '@/lib/custom-estimate'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { checkOrderSchema, type CheckOrderValues } from '@/lib/validation'
import { cn } from '@/lib/utils'

function StatusResult({ result, phone }: { result: OrderStatusResult; phone: string }) {
  const { order } = result
  const remaining = Math.max(0, order.totalPrice - order.amountPaid)
  const done = order.orderStatus === 'SELESAI'
  return (
    <div className="grid animate-fade-up gap-6 lg:grid-cols-12" aria-live="polite">
      <div className="flex flex-col gap-6 lg:col-span-7">
        <Card>
          <CardHeader>
            <p className="text-label-md uppercase text-on-surface-variant">Kode pesanan</p>
            <CardTitle className="font-body text-headline-sm font-bold tracking-wider">{order.code}</CardTitle>
            <div className="flex flex-wrap gap-2 pt-2">
              <PaymentStatusBadge status={order.paymentStatus} />
              <OrderStatusBadge status={order.orderStatus} />
              {result.awaitingVerification && <AwaitingVerificationBadge />}
            </div>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-3 gap-3 rounded-xl bg-surface-container-low/80 p-4">
              <div>
                <dt className="text-body-sm text-on-surface-variant">Total</dt>
                <dd className="text-title-md">
                  {result.awaitingEstimate ? (
                    result.estimate ? (
                      <span className="tabular-nums">
                        <span className="block text-body-sm font-normal text-on-surface-variant">Perkiraan</span>
                        {formatPriceRangeShort(result.estimate)}
                      </span>
                    ) : (
                      'Menunggu harga'
                    )
                  ) : (
                    <Price value={order.totalPrice} />
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-body-sm text-on-surface-variant">Dibayar</dt>
                <dd className="text-title-md tabular-nums text-available">{formatRupiah(order.amountPaid)}</dd>
              </div>
              <div>
                <dt className="text-body-sm text-on-surface-variant">Sisa</dt>
                <dd className="text-title-md tabular-nums text-secondary">{result.awaitingEstimate ? '-' : formatRupiah(remaining)}</dd>
              </div>
            </dl>
            <div className="mt-4">
              <OrderDetailsList order={order} />
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="flex flex-col gap-6 lg:col-span-5">
        {(result.canReview || result.reviewed) && <ReviewForm key={order.code} code={order.code} phone={phone} reviewed={result.reviewed} />}
        <Card>
          <CardHeader>
            <CardTitle>Riwayat Status</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="relative flex flex-col gap-5 border-l-2 border-outline-variant pl-6">
              {result.timeline.map((t, i) => {
                const last = i === result.timeline.length - 1
                return (
                  <li key={`${t.createdAt}-${i}`} className="relative">
                    <span
                      className={cn(
                        'absolute -left-[33px] top-0.5 flex size-4 items-center justify-center rounded-full border-2',
                        last ? 'border-secondary bg-secondary' : 'border-primary bg-surface-container-lowest',
                      )}
                      aria-hidden="true"
                    />
                    <p className={cn('text-label-lg', last ? 'text-secondary' : 'text-on-surface')}>{t.label}</p>
                    <p className="text-body-sm text-on-surface-variant">{formatDateTime(t.createdAt)}</p>
                  </li>
                )
              })}
            </ol>
          </CardContent>
        </Card>
        {!done && order.orderStatus !== 'DIBATALKAN' && order.paymentStatus !== 'LUNAS' && (
          <Button asChild variant="secondary" size="lg">
            <Link to={`/pesan/sukses/${order.code}`}>Lihat Instruksi Bayar & Unggah Bukti</Link>
          </Button>
        )}
      </div>
    </div>
  )
}

export default function CekPesanan() {
  useStaticSeo('/cek-pesanan')
  const [params] = useSearchParams()
  const check = useCheckOrder()
  const form = useForm<CheckOrderValues>({
    resolver: zodResolver(checkOrderSchema),
    mode: 'onTouched',
    defaultValues: { code: params.get('kode') ?? '', phone: '' },
  })
  const errors = form.formState.errors
  const notFound = check.error instanceof ApiError && check.error.code === 'NOT_FOUND'

  const onSubmit = (values: CheckOrderValues) =>
    check.mutate(values, {
      onError: (e) => {
        if (!(e instanceof ApiError && e.code === 'NOT_FOUND')) toast.error('Gagal mengecek pesanan', { description: errorMessage(e) })
      },
    })

  return (
    <div className="container-page py-8 md:py-12">
      <PageHeader
        eyebrow="Cek Status Pesanan"
        title="Lacak pesanan Anda"
        description="Masukkan kode pesanan dan nomor WhatsApp yang dipakai saat memesan untuk melihat status pembayaran dan pesanan."
      />

      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        className="mt-8 grid gap-4 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 p-5 shadow-card md:grid-cols-[1fr_1fr_auto] md:items-start md:p-6"
      >
        <Field id="code" label="Kode pesanan" required error={errors.code?.message} hint="Contoh: BKT-261128-K7P2 (pesanan lama: SF-260612-K7P2)">
          <Input {...form.register('code')} icon={<Hash aria-hidden="true" />} placeholder="BKT-261128-K7P2" autoCapitalize="characters" autoComplete="off" className="uppercase" />
        </Field>
        <Field id="phone" label="Nomor WhatsApp" required error={errors.phone?.message}>
          <Input {...form.register('phone')} icon={<Phone aria-hidden="true" />} type="tel" inputMode="tel" autoComplete="tel" placeholder="0812 3456 7890" />
        </Field>
        <Button type="submit" size="lg" loading={check.isPending} loadingText="Mengecek..." className="md:mt-7">
          <Search aria-hidden="true" />
          Cek Status
        </Button>
      </form>

      <div className="mt-8">
        {check.isPending ? (
          <div className="grid gap-6 lg:grid-cols-12" aria-busy="true" aria-label="Mengecek pesanan">
            <Skeleton className="h-96 w-full rounded-2xl lg:col-span-7" />
            <Skeleton className="h-64 w-full rounded-2xl lg:col-span-5" />
          </div>
        ) : notFound ? (
          <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest/80 px-6 py-10 text-center">
            <SearchX className="size-8 text-secondary" aria-hidden="true" />
            <p className="max-w-lg text-body-md">{errorMessage(check.error)}</p>
            <Button asChild variant="ghost">
              <Link to="/kontak">Butuh bantuan? Hubungi kami</Link>
            </Button>
          </div>
        ) : check.isError ? (
          <ErrorState error={check.error} onRetry={() => form.handleSubmit(onSubmit)()} title="Status pesanan belum bisa dicek" />
        ) : check.data ? (
          <StatusResult result={check.data} phone={check.variables?.phone ?? ''} />
        ) : (
          <p className="text-center text-body-md text-on-surface-variant">Kode pesanan ada di halaman ringkasan setelah Anda memesan.</p>
        )}
      </div>
    </div>
  )
}
