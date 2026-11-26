// Dialog konfirmasi perubahan status pembayaran & status pesanan (PRD Bab 6 D).
import * as React from 'react'
import { toast } from 'sonner'
import { Field } from '@/components/shared/field'
import { RupiahInput } from '@/components/shared/misc'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { AdminOrderDetail } from '@/lib/api/admin'
import { errorMessage } from '@/lib/api/errors'
import { formatRupiah } from '@/lib/format'
import { CANCEL_REASON_LABEL, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from '@/lib/labels'
import { checkOrderTransition, checkPaymentTransition, dpAmount } from '@/lib/order-rules'
import type { CancelReason, OrderStatus, PaymentStatus } from '@/lib/types'
import { FilterChip } from '@/components/shared/filter-chip'

/** Alasan yang bisa dipilih admin (Waktu habis hanya diisi sistem) */
const ADMIN_CANCEL_REASONS = ['BUNGA_TIDAK_TERSEDIA', 'HARGA_DITOLAK', 'DIBATALKAN_ADMIN'] as const
type AdminCancelReason = (typeof ADMIN_CANCEL_REASONS)[number]
import { statusReasonSchema } from '@/lib/validation'

interface MutationLike<TInput> {
  mutate: (input: TInput, opts: { onSuccess: () => void; onError: (e: unknown) => void }) => void
  isPending: boolean
}

export function PaymentStatusDialog({
  order,
  target,
  onClose,
  mutation,
}: {
  order: AdminOrderDetail
  target: PaymentStatus | null
  onClose: () => void
  mutation: MutationLike<{ to: PaymentStatus; amountPaid?: number; reason?: string }>
}) {
  const check = target ? checkPaymentTransition(order, target) : null
  const needsReason = !!check && check.allowed && check.needsReason
  const latestProof = order.paymentProofs[0]
  const suggestedDp =
    latestProof && latestProof.amount < order.totalPrice ? latestProof.amount : dpAmount(order.totalPrice, order.dpPercent)
  const [amount, setAmount] = React.useState(suggestedDp)
  const [reason, setReason] = React.useState('')
  const [errors, setErrors] = React.useState<{ amount?: string; reason?: string }>({})

  React.useEffect(() => {
    if (target) {
      setAmount(order.paymentStatus === 'DP' && target === 'DP' ? order.amountPaid : suggestedDp)
      setReason('')
      setErrors({})
    }
  }, [target, order.paymentStatus, order.amountPaid, suggestedDp])

  if (!target) return null

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (target === 'DP' && (amount < 1000 || amount >= order.totalPrice)) {
      next.amount = `Nominal DP minimal Rp 1.000 dan harus lebih kecil dari total (${formatRupiah(order.totalPrice)}).`
    }
    if (needsReason) {
      const r = statusReasonSchema.safeParse({ reason })
      if (!r.success) next.reason = r.error.issues[0].message
    }
    setErrors(next)
    if (Object.keys(next).length) return
    mutation.mutate(
      { to: target, amountPaid: target === 'DP' ? amount : undefined, reason: needsReason ? reason : undefined },
      {
        onSuccess: () => {
          toast.success(`Status pembayaran diubah menjadi ${PAYMENT_STATUS_LABEL[target]}`, {
            description: 'Notifikasi WhatsApp dikirim ke pelanggan.',
          })
          onClose()
        },
        onError: (err) => toast.error('Status pembayaran gagal diubah', { description: errorMessage(err) }),
      },
    )
  }

  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Tandai {PAYMENT_STATUS_LABEL[target]}?</DialogTitle>
            <DialogDescription>
              Pesanan {order.code} · {PAYMENT_STATUS_LABEL[order.paymentStatus]} → {PAYMENT_STATUS_LABEL[target]}
            </DialogDescription>
          </DialogHeader>
          {target === 'DP' && (
            <Field id="dp-amount" label="Nominal DP diterima" required error={errors.amount} hint={`Total pesanan ${formatRupiah(order.totalPrice)}`}>
              {(p) => <RupiahInput {...p} value={amount} onChange={setAmount} autoFocus />}
            </Field>
          )}
          {target === 'LUNAS' && (
            <p className="rounded-xl bg-lunas-container px-4 py-3 text-body-sm text-lunas">
              Total dibayar akan dicatat {formatRupiah(order.totalPrice)} dan masuk ke pendapatan.
            </p>
          )}
          {target === 'MENUNGGU_PEMBAYARAN' && (
            <p className="rounded-xl bg-warning-container px-4 py-3 text-body-sm text-warning">
              Nominal dibayar akan dikembalikan ke Rp 0 dan pesanan keluar dari perhitungan pendapatan.
            </p>
          )}
          {needsReason && (
            <Field id="payment-reason" label="Alasan perubahan" required error={errors.reason} hint="Perubahan mundur wajib dicatat.">
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="Contoh: nominal transfer ternyata belum masuk ke rekening." />
            </Field>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant={needsReason ? 'danger' : 'primary'} loading={mutation.isPending} loadingText="Menyimpan...">
              {needsReason ? 'Simpan Perubahan' : `Tandai ${PAYMENT_STATUS_LABEL[target]}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export const ORDER_ACTION_LABEL: Record<OrderStatus, string> = {
  MENUNGGU_KONFIRMASI: 'Kembalikan ke Menunggu Konfirmasi',
  DIPROSES: 'Proses Pesanan',
  SELESAI: 'Tandai Selesai',
  DIBATALKAN: 'Batalkan Pesanan',
}

export function OrderStatusDialog({
  order,
  target,
  onClose,
  mutation,
}: {
  order: AdminOrderDetail
  target: OrderStatus | null
  onClose: () => void
  mutation: MutationLike<{ to: OrderStatus; reason?: string; paidOnSite?: boolean; cancelReason?: CancelReason }>
}) {
  const [reason, setReason] = React.useState('')
  const [paidOnSite, setPaidOnSite] = React.useState(false)
  const [cancelReason, setCancelReason] = React.useState<AdminCancelReason>('DIBATALKAN_ADMIN')
  const [errors, setErrors] = React.useState<{ reason?: string; paidOnSite?: string }>({})

  React.useEffect(() => {
    if (target) {
      setReason('')
      setPaidOnSite(false)
      // Pesanan custom yang belum diberi harga paling sering batal karena bunga atau harga
      setCancelReason(order.paymentStatus === 'MENUNGGU_HARGA' ? 'BUNGA_TIDAK_TERSEDIA' : 'DIBATALKAN_ADMIN')
      setErrors({})
    }
  }, [target, order.paymentStatus])

  if (!target) return null
  const reopening = order.orderStatus === 'DIBATALKAN'
  const needsPayment = target === 'SELESAI' && order.paymentStatus !== 'LUNAS'
  const check = checkOrderTransition(order, target, { paidOnSite: true })
  const needsReason = check.allowed && check.needsReason
  const title = reopening ? 'Buka kembali pesanan?' : `${ORDER_ACTION_LABEL[target]}?`

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const next: typeof errors = {}
    if (needsPayment && !paidOnSite) next.paidOnSite = 'Centang konfirmasi pelunasan di tempat, atau tandai Lunas terlebih dahulu.'
    if (needsPayment && order.totalPrice <= 0) next.paidOnSite = 'Isi harga final pesanan custom terlebih dahulu.'
    if (needsReason) {
      const r = statusReasonSchema.safeParse({ reason })
      if (!r.success) next.reason = r.error.issues[0].message
    }
    setErrors(next)
    if (Object.keys(next).length) return
    mutation.mutate(
      {
        to: target,
        reason: needsReason ? reason : undefined,
        paidOnSite: needsPayment ? paidOnSite : undefined,
        cancelReason: target === 'DIBATALKAN' ? cancelReason : undefined,
      },
      {
        onSuccess: () => {
          toast.success(reopening ? 'Pesanan dibuka kembali' : `Status pesanan diubah menjadi ${ORDER_STATUS_LABEL[target]}`)
          onClose()
        },
        onError: (err) => toast.error('Status pesanan gagal diubah', { description: errorMessage(err) }),
      },
    )
  }

  return (
    <Dialog open={!!target} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              Pesanan {order.code} · {ORDER_STATUS_LABEL[order.orderStatus]} → {ORDER_STATUS_LABEL[target]}
            </DialogDescription>
          </DialogHeader>
          {target === 'DIBATALKAN' && (
            <>
              <p className="rounded-xl bg-error-container px-4 py-3 text-body-sm text-error">
                Pesanan yang dibatalkan tidak dihitung dalam pendapatan dan pelanggan akan menerima notifikasi WhatsApp.
              </p>
              <div className="flex flex-col gap-2">
                <span id="cancel-reason-label" className="text-label-lg">
                  Alasan pembatalan
                </span>
                <div role="radiogroup" aria-labelledby="cancel-reason-label" className="flex flex-wrap gap-2">
                  {ADMIN_CANCEL_REASONS.map((r) => (
                    <FilterChip key={r} role="radio" aria-pressed={undefined} aria-checked={cancelReason === r} selected={cancelReason === r} onClick={() => setCancelReason(r)}>
                      {r === 'DIBATALKAN_ADMIN' ? 'Lainnya' : CANCEL_REASON_LABEL[r]}
                    </FilterChip>
                  ))}
                </div>
              </div>
            </>
          )}
          {needsPayment && (
            <div className="flex flex-col gap-2">
              <p className="rounded-xl bg-warning-container px-4 py-3 text-body-sm text-warning">
                Pembayaran masih {PAYMENT_STATUS_LABEL[order.paymentStatus]}. Sisa {formatRupiah(Math.max(0, order.totalPrice - order.amountPaid))} belum
                tercatat.
              </p>
              <div className="flex items-start gap-3 py-1">
                <Checkbox
                  id="paid-on-site"
                  checked={paidOnSite}
                  onCheckedChange={(v) => setPaidOnSite(v === true)}
                  aria-invalid={errors.paidOnSite ? true : undefined}
                  aria-describedby={errors.paidOnSite ? 'paid-on-site-error' : undefined}
                  className="mt-0.5"
                />
                <Label htmlFor="paid-on-site" className="cursor-pointer font-semibold leading-snug">
                  Pelanggan sudah melunasi di tempat (status pembayaran ikut menjadi Lunas)
                </Label>
              </div>
              {errors.paidOnSite && (
                <p id="paid-on-site-error" role="alert" className="text-body-sm text-error">
                  {errors.paidOnSite}
                </p>
              )}
            </div>
          )}
          {needsReason && (
            <Field id="order-reason" label="Alasan" required error={errors.reason}>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={500}
                placeholder={target === 'DIBATALKAN' ? 'Contoh: acara diundur, pelanggan meminta pembatalan.' : 'Tuliskan alasan perubahan status.'}
              />
            </Field>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant={target === 'DIBATALKAN' ? 'danger' : 'primary'} loading={mutation.isPending} loadingText="Menyimpan...">
              {reopening ? 'Buka Kembali' : ORDER_ACTION_LABEL[target]}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
