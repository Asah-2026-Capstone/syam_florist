// Panel admin untuk pesanan custom (docs/SPEK-CUSTOM.md): rincian rangkaian, Kirim Harga Final, dan ongkir.
import * as React from 'react'
import { toast } from 'sonner'
import { AlertTriangle, Flower2, ImageIcon, Send, Tag, Truck, XCircle } from 'lucide-react'
import { ColorDots, cardLabel, moneyText } from '@/components/order/custom-parts'
import { FlowerArt, toFlowerKind } from '@/components/order/flowers'
import { Field } from '@/components/shared/field'
import { RupiahInput } from '@/components/shared/misc'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { useOrderMutations } from '@/hooks/queries'
import type { AdminOrderDetail } from '@/lib/api/admin'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { formatPriceRangeCompact, isOutsideEstimate } from '@/lib/custom-estimate'
import { formatRupiah } from '@/lib/format'
import { imageUrl } from '@/lib/images'
import { CUSTOM_KIND_LABEL, CUSTOM_SIZE_LABEL, MONEY_SOURCE_LABEL, OCCASION_LABEL, WRAPPING_LABEL } from '@/lib/labels'
import { PROOF_UPLOAD_MINUTES, dpAmount } from '@/lib/order-rules'
import { hasWrapping, type CustomItem } from '@/lib/types'
import { cn } from '@/lib/utils'
import { finalPriceSchema, shippingFeeSchema } from '@/lib/validation'

const itemTitle = (c: Pick<CustomItem, 'kind' | 'size'>) => `${CUSTOM_KIND_LABEL[c.kind]} · ${CUSTOM_SIZE_LABEL[c.size]}`
const hasEstimate = (c: CustomItem) => c.estimateMax > 0
const catalogSubtotal = (order: AdminOrderDetail) => order.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-label-md uppercase tracking-wide text-on-surface-variant">{label}</dt>
      <dd className="text-body-sm text-on-surface">{children}</dd>
    </div>
  )
}

// ===== Rincian rangkaian =====

export function CustomItemsCard({ order, onPreview }: { order: AdminOrderDetail; onPreview: (src: string) => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flower2 className="size-5 text-secondary" aria-hidden="true" />
          Rangkaian Custom
        </CardTitle>
        <CardDescription>
          {order.customItems.length} rangkaian
          {order.estimate ? ` · perkiraan total ${formatPriceRangeCompact(order.estimate)}` : ''}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {order.customItems.map((c, index) => (
          <article key={c.id} className="flex flex-col gap-4 rounded-2xl border border-outline-variant bg-surface-container-low/60 p-4">
            <header className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary-fixed">
                  <FlowerArt kind={toFlowerKind(c.flowers[0]?.illustrationKey)} color={c.colors[0]?.hex} className="size-9" />
                </span>
                <div>
                  <p className="text-title-md text-primary">
                    {order.customItems.length > 1 && <span className="text-on-surface-variant">#{index + 1} </span>}
                    {itemTitle(c)}
                  </p>
                  {c.occasion && <p className="text-body-sm text-on-surface-variant">Acara {OCCASION_LABEL[c.occasion].toLowerCase()}</p>}
                </div>
              </div>
              <div className="text-right">
                {c.finalPrice !== null ? (
                  <>
                    <p className="text-label-md uppercase text-on-surface-variant">Harga final</p>
                    <p className="text-title-md tabular-nums text-primary">{formatRupiah(c.finalPrice)}</p>
                  </>
                ) : (
                  <>
                    <p className="text-label-md uppercase text-on-surface-variant">Perkiraan</p>
                    <p className="text-title-md tabular-nums text-primary">
                      {hasEstimate(c)
                        ? formatPriceRangeCompact({
                            min: c.estimateMin,
                            max: c.estimateMax,
                          })
                        : 'Tidak ada (pesanan lama)'}
                    </p>
                  </>
                )}
              </div>
            </header>

            <dl className="grid gap-4 sm:grid-cols-2">
              <Detail label="Bunga">
                <span className="flex flex-wrap gap-1.5">
                  {c.flowers.map((f, i) => (
                    <span key={`${f.id}-${f.color?.id ?? i}`} className="inline-flex items-center gap-1 rounded-full bg-surface-container-lowest py-0.5 pl-1 pr-2.5 text-label-md">
                      <FlowerArt kind={toFlowerKind(f.illustrationKey)} color={f.color?.hex} className="size-5" withStem={false} />
                      {f.name}
                      {f.color && <span className="text-on-surface-variant">{f.color.name.toLowerCase()}</span>}
                      {c.kind === 'BUKET' && <span className="tabular-nums text-on-surface-variant">×{f.quantity}</span>}
                    </span>
                  ))}
                  {c.otherFlowers && <span className="rounded-full border border-dashed border-outline px-2.5 py-0.5 text-label-md">+ {c.otherFlowers}</span>}
                  {c.flowers.length === 0 && !c.otherFlowers && '-'}
                </span>
              </Detail>
              <Detail label={c.kind === 'BUKET' ? 'Warna (urutan prioritas)' : 'Warna dominan'}>
                {c.colors.length ? <ColorDots colors={c.colors} /> : '-'}
              </Detail>
              {c.kind === 'BUKET_UANG' && (
                <>
                  <Detail label="Uang">{moneyText(c) ?? '-'}</Detail>
                  <Detail label="Asal uang">{c.moneySource ? MONEY_SOURCE_LABEL[c.moneySource] : '-'}</Detail>
                  <Detail label="Bunga segar">{c.moneyWithFlowers ? 'Ya, dicampur bunga segar' : 'Tidak'}</Detail>
                </>
              )}
              {hasWrapping(c.kind) && (
                <>
                  <Detail label="Wrapping">{c.wrapping ? WRAPPING_LABEL[c.wrapping] : 'Tidak dipilih'}</Detail>
                  <Detail label="Warna pita">{c.ribbonColor ?? 'Tidak dipilih'}</Detail>
                </>
              )}
              <Detail label={cardLabel(c.kind)}>{c.cardMessage ? `“${c.cardMessage}”` : '-'}</Detail>
            </dl>

            {c.floristNote && (
              <div className="rounded-xl bg-gold-pale/70 px-4 py-3">
                <p className="text-label-md uppercase tracking-wide text-gold-deep">Catatan untuk florist</p>
                <p className="mt-1 whitespace-pre-line text-body-sm">{c.floristNote}</p>
              </div>
            )}

            {c.photoUrls.length > 0 && (
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-label-md uppercase tracking-wide text-on-surface-variant">
                  <ImageIcon className="size-4" aria-hidden="true" />
                  Foto referensi
                </p>
                <ul className="flex flex-wrap gap-2">
                  {c.photoUrls.map((src, i) => (
                    <li key={src}>
                      <button
                        type="button"
                        onClick={() => onPreview(src)}
                        className="block size-20 overflow-hidden rounded-xl border border-outline-variant"
                        aria-label={`Perbesar foto referensi ${i + 1}`}
                      >
                        <img
                          src={imageUrl(src, 200)}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="size-full object-cover transition-transform hover:scale-105"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {c.adminNote && (
              <p className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3 text-body-sm">
                <span className="font-semibold">Catatan ke pelanggan:</span> {c.adminNote}
              </p>
            )}
          </article>
        ))}
      </CardContent>
    </Card>
  )
}

// ===== Kirim Harga Final =====

export function SendPriceCard({ order, onCancel }: { order: AdminOrderDetail; onCancel: () => void }) {
  const { price } = useOrderMutations(order.id)
  const delivered = order.method === 'DIANTAR'
  const [prices, setPrices] = React.useState<Record<string, number>>(() => Object.fromEntries(order.customItems.map((c) => [c.id, c.estimateMin || 0])))
  const [notes, setNotes] = React.useState<Record<string, string>>({})
  const [shipping, setShipping] = React.useState(0)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [confirming, setConfirming] = React.useState(false)

  const catalog = catalogSubtotal(order)
  const customTotal = order.customItems.reduce((s, c) => s + (prices[c.id] || 0), 0)
  const goods = catalog + customTotal
  const total = goods + (delivered ? shipping : 0)
  const dp = dpAmount(goods, order.dpPercent)
  const outside = (c: CustomItem) =>
    hasEstimate(c) &&
    isOutsideEstimate(prices[c.id] || 0, {
      min: c.estimateMin,
      max: c.estimateMax,
    })

  const validate = () => {
    const next: Record<string, string> = {}
    order.customItems.forEach((c, i) => {
      const r = finalPriceSchema.safeParse(prices[c.id])
      if (!r.success) next[`items.${i}.finalPrice`] = r.error.issues[0].message
      else if (outside(c) && !notes[c.id]?.trim()) next[`items.${i}.note`] = 'Harga di luar perkiraan. Jelaskan alasannya untuk pelanggan.'
    })
    if (delivered) {
      const r = shippingFeeSchema.safeParse(shipping)
      if (!r.success) next.shippingFee = r.error.issues[0].message
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const send = () =>
    price.mutate(
      {
        items: order.customItems.map((c) => ({
          id: c.id,
          finalPrice: prices[c.id],
          note: notes[c.id]?.trim() || undefined,
        })),
        shippingFee: delivered ? shipping : undefined,
      },
      {
        onSuccess: () => {
          setConfirming(false)
          toast.success('Harga final terkirim', {
            description: `Pelanggan punya ${PROOF_UPLOAD_MINUTES} menit untuk membayar DP.`,
          })
        },
        onError: (err) => {
          setConfirming(false)
          if (err instanceof ApiError && err.fields) setErrors(err.fields)
          toast.error('Harga final gagal dikirim', {
            description: errorMessage(err),
          })
        },
      },
    )

  return (
    <Card className="border-2 border-secondary shadow-card-hover">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Tag className="size-5 text-secondary" aria-hidden="true" />
          Kirim Harga Final
        </CardTitle>
        <CardDescription>
          Pelanggan belum membayar. Setelah dikirim, pelanggan mendapat WhatsApp dan punya {PROOF_UPLOAD_MINUTES} menit untuk membayar DP.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (validate()) setConfirming(true)
          }}
          className="flex flex-col gap-5"
        >
          {order.customItems.map((c, i) => (
            <div key={c.id} className="flex flex-col gap-2">
              <Field
                id={`final-${c.id}`}
                label={order.customItems.length > 1 ? `#${i + 1} ${itemTitle(c)}` : `Harga ${itemTitle(c).toLowerCase()}`}
                required
                error={errors[`items.${i}.finalPrice`]}
                hint={hasEstimate(c) ? `Perkiraan ${formatPriceRangeCompact({ min: c.estimateMin, max: c.estimateMax })}` : 'Pesanan lama tanpa perkiraan.'}
              >
                {(p) => <RupiahInput {...p} value={prices[c.id] ?? 0} onChange={(v) => setPrices((s) => ({ ...s, [c.id]: v }))} />}
              </Field>
              {outside(c) && (
                <p className="flex gap-2 rounded-xl bg-warning-container px-3 py-2 text-body-sm text-warning" role="status">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  Di luar perkiraan. Catatan untuk pelanggan wajib diisi.
                </p>
              )}
              <Field
                id={`note-${c.id}`}
                label="Catatan untuk pelanggan"
                optional={!outside(c)}
                required={outside(c)}
                error={errors[`items.${i}.note`]}
                counter={`${notes[c.id]?.length ?? 0}/500`}
              >
                <Textarea
                  rows={2}
                  maxLength={500}
                  value={notes[c.id] ?? ''}
                  onChange={(e) => setNotes((s) => ({ ...s, [c.id]: e.target.value }))}
                  placeholder="Contoh: hortensia diganti krisan biru karena stok kosong."
                />
              </Field>
            </div>
          ))}

          {delivered && (
            <Field id="shipping-fee" label="Ongkir" required error={errors.shippingFee} hint="Isi 0 bila gratis ongkir. Ongkir dibayar bersama pelunasan.">
              {(p) => <RupiahInput {...p} value={shipping} onChange={setShipping} />}
            </Field>
          )}

          <dl className="flex flex-col gap-1.5 rounded-xl bg-surface-container-low p-4 text-body-sm">
            {catalog > 0 && (
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-variant">Produk katalog</dt>
                <dd className="tabular-nums">{formatRupiah(catalog)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-on-surface-variant">Rangkaian custom</dt>
              <dd className="tabular-nums">{formatRupiah(customTotal)}</dd>
            </div>
            {delivered && (
              <div className="flex justify-between gap-3">
                <dt className="text-on-surface-variant">Ongkir</dt>
                <dd className="tabular-nums">{formatRupiah(shipping)}</dd>
              </div>
            )}
            <div className="mt-1 flex justify-between gap-3 border-t border-outline-variant pt-2 text-body-md">
              <dt className="font-semibold">Total</dt>
              <dd className="font-bold tabular-nums text-primary">{formatRupiah(total)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-on-surface-variant">
                DP {order.dpPercent}%{delivered ? ' (tanpa ongkir)' : ''}
              </dt>
              <dd className="font-semibold tabular-nums text-secondary">{formatRupiah(dp)}</dd>
            </div>
          </dl>

          <div className="flex flex-col gap-2">
            <Button type="submit" variant="secondary" size="lg">
              <Send aria-hidden="true" />
              Kirim Harga Final
            </Button>
            <Button type="button" variant="ghost" size="sm" className="justify-center text-error hover:bg-error-container" onClick={onCancel}>
              <XCircle aria-hidden="true" />
              Batalkan pesanan (bunga tidak tersedia / harga ditolak)
            </Button>
          </div>
        </form>
      </CardContent>

      <Dialog open={confirming} onOpenChange={(o) => !o && !price.isPending && setConfirming(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kirim harga final ke {order.customerName}?</DialogTitle>
            <DialogDescription>
              Pesanan {order.code}. Harga tidak bisa diubah setelah terkirim; bila ada perubahan, batalkan lalu minta pelanggan memesan ulang.
            </DialogDescription>
          </DialogHeader>
          <dl className="flex flex-col gap-1.5 rounded-xl bg-surface-container-low p-4 text-body-sm">
            <div className="flex justify-between gap-3">
              <dt>Total</dt>
              <dd className="font-bold tabular-nums">{formatRupiah(total)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>DP {order.dpPercent}%</dt>
              <dd className="font-bold tabular-nums">{formatRupiah(dp)}</dd>
            </div>
            <div className="flex justify-between gap-3 text-on-surface-variant">
              <dt>Batas bayar</dt>
              <dd>{PROOF_UPLOAD_MINUTES} menit setelah WhatsApp terkirim</dd>
            </div>
          </dl>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setConfirming(false)} disabled={price.isPending}>
              Periksa lagi
            </Button>
            <Button type="button" variant="secondary" onClick={send} loading={price.isPending} loadingText="Mengirim...">
              <Send aria-hidden="true" />
              Kirim ke WhatsApp
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

// ===== Ongkir pesanan katalog =====

export function ShippingFeeCard({ order }: { order: AdminOrderDetail }) {
  const { shipping } = useOrderMutations(order.id)
  const [value, setValue] = React.useState(order.shippingFee)
  const [error, setError] = React.useState<string>()
  const locked = order.paymentStatus === 'LUNAS'
  const unset = order.shippingFee === 0

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = shippingFeeSchema.safeParse(value)
    if (!r.success) return setError(r.error.issues[0].message)
    setError(undefined)
    shipping.mutate(r.data, {
      onSuccess: () =>
        toast.success('Ongkir disimpan', {
          description: 'Total baru dikirim ke WhatsApp pelanggan.',
        }),
      onError: (err) =>
        toast.error('Ongkir gagal disimpan', {
          description: errorMessage(err),
        }),
    })
  }

  return (
    <Card className={cn(unset && !locked && 'border-warning/60')}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Truck className="size-5 text-secondary" aria-hidden="true" />
          Ongkir
          {unset && !locked && <Badge variant="warning">Belum diisi</Badge>}
        </CardTitle>
        <CardDescription>{locked ? 'Pesanan sudah lunas.' : 'Ditambahkan ke total; dibayar bersama pelunasan.'}</CardDescription>
      </CardHeader>
      <CardContent>
        {locked ? (
          <p className="text-title-md tabular-nums">{formatRupiah(order.shippingFee)}</p>
        ) : (
          <form onSubmit={submit} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field id="catalog-shipping" label="Ongkir" error={error} className="flex-1">
              {(p) => <RupiahInput {...p} value={value} onChange={setValue} />}
            </Field>
            <Button type="submit" variant="outline" loading={shipping.isPending} loadingText="Menyimpan..." disabled={value === order.shippingFee && !unset}>
              Simpan Ongkir
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
