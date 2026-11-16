import * as React from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  FileImage,
  History,
  MessageCircle,
  NotebookPen,
  PackageSearch,
  RotateCcw,
  Send,
  Tag,
  XCircle,
} from 'lucide-react'
import { ORDER_ACTION_LABEL, OrderStatusDialog, PaymentStatusDialog } from '@/components/admin/status-dialogs'
import { Field } from '@/components/shared/field'
import { RupiahInput, WhatsappIcon, whatsappLink } from '@/components/shared/misc'
import { EmptyState, ErrorState } from '@/components/shared/states'
import {
  AwaitingEstimateBadge,
  AwaitingVerificationBadge,
  OrderStatusBadge,
  PaymentStatusBadge,
  SourceBadge,
} from '@/components/shared/status-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { useAdminOrder, useOrderMutations } from '@/hooks/queries'
import type { AdminOrderDetail } from '@/lib/api/admin'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { imageUrl } from '@/lib/images'
import { formatDate, formatDateTime, formatPhone, formatRupiah } from '@/lib/format'
import { CATEGORY_LABEL, METHOD_LABEL, ORDER_TYPE_LABEL, PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, statusValueLabel } from '@/lib/labels'
import { nextOrderStatuses, nextPaymentStatuses } from '@/lib/order-rules'
import type { OrderStatus, PaymentStatus } from '@/lib/types'
import { adminNoteSchema, customPriceSchema } from '@/lib/validation'
import { cn } from '@/lib/utils'

const PAYMENT_RANK: Record<PaymentStatus, number> = { MENUNGGU_PEMBAYARAN: 0, DP: 1, LUNAS: 2 }

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 border-b border-outline-variant py-2.5 last:border-0">
      <dt className="text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="break-words text-body-sm font-semibold">{children}</dd>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-12" aria-busy="true" aria-label="Memuat detail pesanan">
      <div className="flex flex-col gap-4 lg:col-span-7">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
      <div className="flex flex-col gap-4 lg:col-span-5">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    </div>
  )
}

function ImagePreview({ src, title, description, onClose }: { src: string | null; title: string; description?: string; onClose: () => void }) {
  return (
    <Dialog open={!!src} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {src && <img src={imageUrl(src, 1200, false)} alt={title} className="max-h-[70vh] w-full rounded-xl object-contain" />}
        {src && (
          <Button asChild variant="outline">
            <a href={imageUrl(src, 1600, false)} target="_blank" rel="noreferrer" download>
              Buka ukuran penuh
            </a>
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}

function PaymentPanel({ order, onPayment }: { order: AdminOrderDetail; onPayment: (s: PaymentStatus) => void }) {
  const [preview, setPreview] = React.useState<{ src: string; desc: string } | null>(null)
  const remaining = Math.max(0, order.totalPrice - order.amountPaid)
  const options = nextPaymentStatuses(order.paymentStatus)
  const rank = PAYMENT_RANK[order.paymentStatus]
  const forward = options.filter((s) => PAYMENT_RANK[s] > rank)
  const backward = options.filter((s) => PAYMENT_RANK[s] < rank)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Banknote className="size-5 text-secondary" aria-hidden="true" />
          Pembayaran
        </CardTitle>
        <div className="flex flex-wrap gap-2 pt-1">
          <PaymentStatusBadge status={order.paymentStatus} />
          {order.awaitingVerification && <AwaitingVerificationBadge />}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-3 gap-2 rounded-xl bg-surface-container-low/80 p-3">
          <div>
            <dt className="text-body-sm text-on-surface-variant">Total</dt>
            <dd className="text-label-lg tabular-nums">{order.totalPrice ? formatRupiah(order.totalPrice) : '-'}</dd>
          </div>
          <div>
            <dt className="text-body-sm text-on-surface-variant">Dibayar</dt>
            <dd className="text-label-lg tabular-nums text-available">{formatRupiah(order.amountPaid)}</dd>
          </div>
          <div>
            <dt className="text-body-sm text-on-surface-variant">Sisa</dt>
            <dd className="text-label-lg tabular-nums text-secondary">{formatRupiah(remaining)}</dd>
          </div>
        </dl>
        <p className="text-body-sm text-on-surface-variant">Metode: {PAYMENT_METHOD_LABEL[order.paymentMethod]}</p>

        <div className="flex flex-col gap-2">
          <h3 className="font-body text-label-lg">Bukti transfer</h3>
          {order.paymentProofs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-outline-variant px-4 py-3 text-body-sm text-on-surface-variant">
              Pelanggan belum mengunggah bukti transfer.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {order.paymentProofs.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setPreview({ src: p.imageUrl, desc: `${formatRupiah(p.amount)} · transfer ${formatDate(p.transferAt)}` })}
                    className="flex w-full items-center gap-3 rounded-xl border border-outline-variant p-2 text-left transition-colors hover:bg-surface-container-low"
                    aria-label={`Lihat bukti transfer ${formatRupiah(p.amount)}`}
                  >
                    <img src={imageUrl(p.imageUrl, 160)} alt="" loading="lazy" decoding="async" className="size-14 shrink-0 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-label-lg tabular-nums">{formatRupiah(p.amount)}</span>
                      <span className="block text-body-sm text-on-surface-variant">Transfer {formatDate(p.transferAt)}</span>
                      <span className="block text-body-sm text-on-surface-variant">Diunggah {formatDateTime(p.createdAt)}</span>
                    </span>
                    <FileImage className="size-5 shrink-0 text-on-surface-variant" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {order.orderStatus === 'DIBATALKAN' ? (
          <p className="text-body-sm text-on-surface-variant">Pesanan dibatalkan. Buka kembali pesanan untuk mengubah pembayaran.</p>
        ) : order.awaitingEstimate ? (
          <p className="rounded-xl bg-secondary-fixed/50 px-4 py-3 text-body-sm text-on-secondary-container">
            Isi harga final pesanan custom terlebih dahulu sebelum mengubah status pembayaran.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {forward.map((s) => (
                <Button key={s} variant={s === 'LUNAS' ? 'primary' : 'outline'} onClick={() => onPayment(s)}>
                  <CheckCircle2 aria-hidden="true" />
                  Tandai {PAYMENT_STATUS_LABEL[s]}
                </Button>
              ))}
            </div>
            {backward.map((s) => (
              <Button key={s} variant="ghost" size="sm" onClick={() => onPayment(s)} className="justify-start text-on-surface-variant">
                <RotateCcw aria-hidden="true" />
                Kembalikan ke {PAYMENT_STATUS_LABEL[s]}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
      <ImagePreview src={preview?.src ?? null} title="Bukti transfer" description={preview?.desc} onClose={() => setPreview(null)} />
    </Card>
  )
}

function OrderStatusPanel({ order, onStatus }: { order: AdminOrderDetail; onStatus: (s: OrderStatus) => void }) {
  const options = nextOrderStatuses(order.orderStatus)
  const reopening = order.orderStatus === 'DIBATALKAN'
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status Pesanan</CardTitle>
        <div className="pt-1">
          <OrderStatusBadge status={order.orderStatus} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {options
          .filter((s) => s !== 'DIBATALKAN' && !(s === 'MENUNGGU_KONFIRMASI' && !reopening) && !(s === 'DIPROSES' && order.orderStatus === 'SELESAI'))
          .map((s) => (
            <Button key={s} variant={s === 'SELESAI' ? 'secondary' : 'outline'} onClick={() => onStatus(s)}>
              {reopening ? 'Buka Kembali Pesanan' : ORDER_ACTION_LABEL[s]}
            </Button>
          ))}
        {options.includes('MENUNGGU_KONFIRMASI') && !reopening && (
          <Button variant="ghost" size="sm" className="justify-start text-on-surface-variant" onClick={() => onStatus('MENUNGGU_KONFIRMASI')}>
            <RotateCcw aria-hidden="true" />
            Kembalikan ke Menunggu Konfirmasi
          </Button>
        )}
        {order.orderStatus === 'SELESAI' && (
          <Button variant="ghost" size="sm" className="justify-start text-on-surface-variant" onClick={() => onStatus('DIPROSES')}>
            <RotateCcw aria-hidden="true" />
            Kembalikan ke Diproses
          </Button>
        )}
        {options.includes('DIBATALKAN') && (
          <Button variant="ghost" size="sm" className="justify-start text-error hover:bg-error-container" onClick={() => onStatus('DIBATALKAN')}>
            <XCircle aria-hidden="true" />
            Batalkan Pesanan
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

function CustomPriceCard({ order }: { order: AdminOrderDetail }) {
  const { price } = useOrderMutations(order.id)
  const [value, setValue] = React.useState(order.totalPrice || 0)
  const [error, setError] = React.useState<string>()
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = customPriceSchema.safeParse({ price: value })
    if (!r.success) return setError(r.error.issues[0].message)
    setError(undefined)
    price.mutate(r.data.price, {
      onSuccess: () => toast.success('Harga final disimpan', { description: 'Estimasi harga dikirim ke WhatsApp pelanggan.' }),
      onError: (err) => toast.error('Harga gagal disimpan', { description: errorMessage(err) }),
    })
  }
  return (
    <Card className={cn(order.awaitingEstimate && 'border-secondary')}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Tag className="size-5 text-secondary" aria-hidden="true" />
          Harga Final Custom
        </CardTitle>
        <CardDescription>{order.awaitingEstimate ? 'Pelanggan menunggu estimasi harga.' : 'Ubah bila ada perubahan permintaan.'}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <Field id="custom-price" label="Harga final" required error={error} hint="Minimal Rp 10.000, kelipatan Rp 1.000.">
            {(p) => <RupiahInput {...p} value={value} onChange={setValue} />}
          </Field>
          <Button type="submit" variant="secondary" loading={price.isPending} loadingText="Menyimpan...">
            Simpan Harga
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function AdminNoteCard({ order }: { order: AdminOrderDetail }) {
  const { note } = useOrderMutations(order.id)
  const [value, setValue] = React.useState(order.adminNote ?? '')
  const [error, setError] = React.useState<string>()
  const dirty = value !== (order.adminNote ?? '')
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = adminNoteSchema.safeParse({ note: value })
    if (!r.success) return setError(r.error.issues[0].message)
    setError(undefined)
    note.mutate(r.data.note, {
      onSuccess: () => toast.success('Catatan admin disimpan'),
      onError: (err) => toast.error('Catatan gagal disimpan', { description: errorMessage(err) }),
    })
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <NotebookPen className="size-5 text-secondary" aria-hidden="true" />
          Catatan Admin
        </CardTitle>
        <CardDescription>Hanya terlihat oleh admin.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          <Field id="admin-note" label="Catatan" error={error} counter={`${value.length}/1000`}>
            <Textarea value={value} onChange={(e) => setValue(e.target.value)} maxLength={1000} placeholder="Contoh: nominal transfer belum cocok dengan mutasi, sudah ditanyakan ke pelanggan." />
          </Field>
          <Button type="submit" variant="outline" disabled={!dirty} loading={note.isPending} loadingText="Menyimpan..." className="sm:w-fit">
            Simpan Catatan
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function WhatsappCard({ order }: { order: AdminOrderDetail }) {
  const { resendWa } = useOrderMutations(order.id)
  const failed = order.waLogs.filter((w) => w.status === 'GAGAL')
  const resend = () =>
    resendWa.mutate(undefined, {
      onSuccess: ({ sent, failed, reason }) => {
        if (failed === 0) toast.success(sent > 1 ? `${sent} notifikasi WhatsApp dikirim ulang` : 'Notifikasi WhatsApp dikirim ulang')
        else toast.error(`${failed} notifikasi gagal dikirim`, { description: reason })
      },
      onError: (err) => toast.error('WhatsApp gagal dikirim', { description: errorMessage(err) }),
    })
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="size-5 text-secondary" aria-hidden="true" />
          Notifikasi WhatsApp
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {failed.length > 0 && (
          <p role="alert" className="flex gap-2 rounded-xl border border-error/30 bg-error-container px-4 py-3 text-body-sm text-error">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {failed.length} notifikasi gagal terkirim setelah {Math.max(...failed.map((f) => f.attempt))} kali percobaan.
          </p>
        )}
        {order.waLogs.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant">Belum ada notifikasi untuk pesanan ini.</p>
        ) : (
          <ul tabIndex={0} aria-label="Riwayat notifikasi WhatsApp" className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
            {order.waLogs.map((w) => (
              <li key={w.id} className="rounded-xl border border-outline-variant p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-label-md text-on-surface-variant">Ke {formatPhone(w.target)}</span>
                  <Badge variant={w.status === 'TERKIRIM' ? 'success' : 'danger'}>{w.status === 'TERKIRIM' ? 'Terkirim' : 'Gagal'}</Badge>
                </div>
                <p className="mt-1 whitespace-pre-line text-body-sm [overflow-wrap:anywhere]">{w.message}</p>
                <p className="mt-1 text-body-sm text-on-surface-variant">{formatDateTime(w.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
        <Button variant={failed.length ? 'secondary' : 'outline'} onClick={resend} loading={resendWa.isPending} loadingText="Mengirim...">
          <Send aria-hidden="true" />
          Kirim Ulang WhatsApp
        </Button>
      </CardContent>
    </Card>
  )
}

export default function DetailPesanan() {
  const { id = '' } = useParams()
  const query = useAdminOrder(id)
  const mutations = useOrderMutations(id)
  const [paymentTarget, setPaymentTarget] = React.useState<PaymentStatus | null>(null)
  const [statusTarget, setStatusTarget] = React.useState<OrderStatus | null>(null)
  const [refPreview, setRefPreview] = React.useState<string | null>(null)

  if (query.isPending) return <DetailSkeleton />
  if (query.isError) {
    const notFound = query.error instanceof ApiError && query.error.code === 'NOT_FOUND'
    return notFound ? (
      <EmptyState
        icon={<PackageSearch aria-hidden="true" />}
        title="Pesanan tidak ditemukan"
        description="Pesanan mungkin sudah dihapus atau tautannya salah."
        action={
          <Button asChild>
            <Link to="/admin/pesanan">Kembali ke Daftar Pesanan</Link>
          </Button>
        }
      />
    ) : (
      <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Detail pesanan belum bisa dimuat" />
    )
  }

  const order = query.data
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="icon">
            <Link to="/admin/pesanan" aria-label="Kembali ke daftar pesanan">
              <ArrowLeft aria-hidden="true" />
            </Link>
          </Button>
          <div>
            <p className="font-body text-headline-sm font-bold tracking-wide text-primary">{order.code}</p>
            <p className="text-body-sm text-on-surface-variant">Dibuat {formatDateTime(order.createdAt)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <SourceBadge source={order.source} />
          <PaymentStatusBadge status={order.paymentStatus} />
          <OrderStatusBadge status={order.orderStatus} />
          {order.awaitingEstimate && <AwaitingEstimateBadge />}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Data Pesanan</CardTitle>
            </CardHeader>
            <CardContent>
              <dl>
                <Row label="Jenis">{ORDER_TYPE_LABEL[order.type]}</Row>
                {order.items.length > 1 ? (
                  <Row label={`Produk (${order.quantity} item)`}>
                    <ul className="flex flex-col gap-2">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-3">
                          <span>
                            {item.productId ? (
                              <Link to={`/admin/produk/${item.productId}/edit`} className="text-secondary underline underline-offset-2">
                                {item.productNameSnapshot}
                              </Link>
                            ) : (
                              item.productNameSnapshot
                            )}
                            <span className="block font-normal text-on-surface-variant">
                              {item.quantity} × {formatRupiah(item.unitPrice)}
                            </span>
                          </span>
                          <span className="shrink-0 tabular-nums">{formatRupiah(item.unitPrice * item.quantity)}</span>
                        </li>
                      ))}
                    </ul>
                  </Row>
                ) : (
                  <>
                    <Row label="Produk">
                      {order.product ? (
                        <Link to={`/admin/produk/${order.product.id}/edit`} className="text-secondary underline underline-offset-2">
                          {order.productNameSnapshot}
                        </Link>
                      ) : (
                        order.productNameSnapshot
                      )}
                    </Row>
                    <Row label="Jumlah × harga">
                      {order.quantity} × {order.unitPrice ? formatRupiah(order.unitPrice) : 'belum ditentukan'}
                    </Row>
                  </>
                )}
                {order.type === 'CUSTOM' && (
                  <>
                    {order.customBaseCategory && <Row label="Kategori dasar">{CATEGORY_LABEL[order.customBaseCategory]}</Row>}
                    {order.customFlowerType && <Row label="Jenis bunga">{order.customFlowerType}</Row>}
                    {order.customColor && <Row label="Warna">{order.customColor}</Row>}
                    {order.customShape && <Row label="Bentuk">{order.customShape}</Row>}
                  </>
                )}
                {order.customNotes && <Row label={order.source === 'MANUAL' ? 'Komposisi bunga' : 'Catatan desain'}>{order.customNotes}</Row>}
                <Row label="Pelanggan">{order.customerName}</Row>
                <Row label="WhatsApp">
                  {order.customerPhone ? (
                    <a
                      href={whatsappLink(order.customerPhone, `Halo Kak ${order.customerName}, kami dari Syam Florist terkait pesanan ${order.code}.`)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-secondary underline underline-offset-2"
                    >
                      <WhatsappIcon className="size-4" />
                      {formatPhone(order.customerPhone)}
                    </a>
                  ) : (
                    '-'
                  )}
                </Row>
                <Row label={order.method === 'DIANTAR' ? 'Jadwal kirim' : 'Jadwal ambil'}>
                  {formatDate(order.pickupDate)}, {order.pickupTime} WIB
                </Row>
                <Row label="Penerimaan">{METHOD_LABEL[order.method]}</Row>
                {order.deliveryAddress && <Row label="Alamat">{order.deliveryAddress}</Row>}
                {order.cardMessage && <Row label="Ucapan kartu">“{order.cardMessage}”</Row>}
              </dl>
            </CardContent>
          </Card>

          {(order.referenceText || order.referenceImageUrls.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle>Referensi Desain</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                {order.referenceText && <p className="text-body-md">{order.referenceText}</p>}
                {order.referenceImageUrls.length > 0 && (
                  <ul className="grid grid-cols-3 gap-2">
                    {order.referenceImageUrls.map((src, i) => (
                      <li key={src.slice(-40) + i}>
                        <button
                          type="button"
                          onClick={() => setRefPreview(src)}
                          className="block aspect-square w-full overflow-hidden rounded-xl border border-outline-variant"
                          aria-label={`Perbesar referensi ${i + 1}`}
                        >
                          <img src={imageUrl(src, 320)} alt={`Referensi desain ${i + 1}`} loading="lazy" decoding="async" className="size-full object-cover transition-transform hover:scale-105" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          <AdminNoteCard key={order.adminNote ?? ''} order={order} />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <History className="size-5 text-secondary" aria-hidden="true" />
                Riwayat Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              {order.statusLogs.length === 0 ? (
                <p className="text-body-sm text-on-surface-variant">Belum ada perubahan status.</p>
              ) : (
                <ol className="flex flex-col gap-3">
                  {order.statusLogs.map((l) => (
                    <li key={l.id} className="rounded-xl border border-outline-variant p-3">
                      <p className="text-label-lg">
                        {statusValueLabel(l.fromValue)} → {statusValueLabel(l.toValue)}
                      </p>
                      <p className="text-body-sm text-on-surface-variant">
                        {l.actor} · {formatDateTime(l.createdAt)}
                      </p>
                      {l.reason && <p className="mt-1 text-body-sm">Alasan: {l.reason}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          {order.type === 'CUSTOM' && order.orderStatus !== 'DIBATALKAN' && <CustomPriceCard key={order.totalPrice} order={order} />}
          <PaymentPanel order={order} onPayment={setPaymentTarget} />
          <OrderStatusPanel order={order} onStatus={setStatusTarget} />
          <WhatsappCard order={order} />
        </div>
      </div>

      <PaymentStatusDialog order={order} target={paymentTarget} onClose={() => setPaymentTarget(null)} mutation={mutations.payment} />
      <OrderStatusDialog order={order} target={statusTarget} onClose={() => setStatusTarget(null)} mutation={mutations.status} />
      <ImagePreview src={refPreview} title="Referensi desain" onClose={() => setRefPreview(null)} />
    </div>
  )
}
