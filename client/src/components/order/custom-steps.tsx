// Tiga langkah wizard pesanan custom (docs/SPEK-CUSTOM.md, desain "Pesan custom").
// Semua pilihan langsung tersimpan di draf sessionStorage.
import * as React from 'react'
import { Check, Loader2, Minus, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { WhatsappIcon, whatsappLink } from '@/components/shared/misc'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { useUploadReferences } from '@/hooks/queries'
import { errorMessage } from '@/lib/api/errors'
import { draftOtherFlowers, withStems, type CustomDraft, type DetailErrors, type StemLine } from '@/lib/custom-draft'
import { MAX_STEMS_PER_FLOWER, WRAP_SHEET_PRICE, bouquetBreakdown, formatPriceRangeCompact, hasFixedPrice, startingPrice, totalStems, type PriceRange } from '@/lib/custom-estimate'
import { formatRupiah } from '@/lib/format'
import { CUSTOM_KIND_LABEL, CUSTOM_SIZE_LABEL, MONEY_SOURCE_LABEL, WRAPPING_LABEL } from '@/lib/labels'
import {
  CUSTOM_SIZES,
  MAX_MONEY_SHEETS,
  MIN_MONEY_SHEETS,
  MONEY_DENOMINATIONS,
  MONEY_SOURCES,
  WRAPPINGS,
  hasWrapping,
  needsFlowerStep,
  type CustomKind,
  type CustomOptions,
  type MoneySource,
  type Occasion,
} from '@/lib/types'
import { cn } from '@/lib/utils'
import { IMAGE_MIME_TYPES, MAX_REFERENCE_FILES, imageFileError } from '@/lib/validation'
import { BouquetPreview } from './bouquet-preview'
import { EstimateCard, cardLabel, moneyText } from './custom-parts'
import { FlowerArt, toFlowerKind } from './flowers'

export interface StepProps {
  draft: CustomDraft
  update: (patch: Partial<CustomDraft> | ((d: CustomDraft) => Partial<CustomDraft>)) => void
  options: CustomOptions
  /** Pesan error per bagian, muncul setelah pelanggan menekan Lanjut */
  errors: Partial<Record<'kind' | 'size' | 'flowers' | 'colors', string>>
}

function SectionTitle({ id, children, note, hint }: { id: string; children: React.ReactNode; note?: string; hint?: string }) {
  return (
    <div className="mb-3">
      <h2 id={id} className="font-display text-headline-sm text-primary">
        {children}
        {note && <span className="ml-1.5 font-body text-body-sm font-normal text-on-surface-variant">({note})</span>}
      </h2>
      {hint && <p className="mt-0.5 text-body-sm text-on-surface-variant">{hint}</p>}
    </div>
  )
}

function ErrorText({ children }: { children?: string }) {
  if (!children) return null
  return (
    <p className="mt-2 text-body-sm text-error" role="alert">
      {children}
    </p>
  )
}

/** Lingkaran radio seperti desain */
function RadioDot({ checked }: { checked: boolean }) {
  return (
    <span
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-200',
        checked ? 'border-primary' : 'border-outline',
      )}
      aria-hidden="true"
    >
      <span className={cn('size-2.5 rounded-full bg-primary transition-transform duration-200 ease-spring', checked ? 'scale-100' : 'scale-0')} />
    </span>
  )
}

/** Chip pilihan tunggal/ganda: terpilih = marun penuh */
function Chip({ selected, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        'inline-flex min-h-11 items-center rounded-full border px-5 text-label-lg transition-colors duration-200',
        selected ? 'border-primary bg-primary text-on-primary' : 'border-primary/60 bg-surface-container-lowest/60 text-primary hover:bg-surface-container-low',
      )}
    >
      {children}
    </button>
  )
}

// ===== Langkah 1: jenis & ukuran =====

const KINDS: { value: CustomKind; caption: string }[] = [
  { value: 'BUKET', caption: 'Genggam, untuk hadiah' },
  { value: 'BUKET_UANG', caption: 'Uang kertas dirangkai' },
  { value: 'BUNGA_MEJA', caption: 'Dalam vas atau box' },
  { value: 'PAPAN', caption: 'Ucapan dan acara' },
  { value: 'STANDING', caption: 'Berdiri, acara besar' },
]

/** Pilihan acara di wizard (desain): urutan & nama khusus pesanan custom */
const OCCASION_CHOICES: { value: Occasion; label: string }[] = [
  { value: 'WISUDA', label: 'Wisuda' },
  { value: 'ULANG_TAHUN', label: 'Ulang tahun' },
  { value: 'ANNIVERSARY', label: 'Anniversary' },
  { value: 'GRAND_OPENING', label: 'Grand opening' },
  { value: 'DUKA', label: 'Duka cita' },
  { value: 'UMUM', label: 'Lainnya' },
]

export function StepKind({ draft, update, options, errors, whatsapp }: StepProps & { whatsapp?: string }) {
  const kind = draft.kind === 'DEKORASI' ? undefined : draft.kind
  const decorMessage = 'Halo Syam Florist, saya ingin konsultasi dekorasi acara. Acaranya: '

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="font-display text-headline-lg text-primary md:text-display-md">Rangkai sesuai keinginan</h1>
        <p className="mt-2 text-body-md text-on-surface-variant">
          {kind && !needsFlowerStep(kind)
            ? 'Mulai dari jenis dan ukuran. Detail rangkaian diisi di langkah berikutnya.'
            : 'Mulai dari jenis rangkaian. Bunga, warna, dan jumlah tangkai dipilih di langkah berikutnya.'}
        </p>
      </header>

      <section aria-labelledby="kind-title">
        <SectionTitle id="kind-title">Jenis rangkaian</SectionTitle>
        <div role="radiogroup" aria-labelledby="kind-title" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {KINDS.map((k, i) => {
            const active = kind === k.value
            return (
              <button
                key={k.value}
                type="button"
                role="radio"
                aria-checked={active}
                id={i === 0 ? 'custom-kind' : undefined}
                aria-invalid={i === 0 && !!errors.kind ? true : undefined}
                onClick={() => update((d) => ({ kind: k.value, ...(k.value === 'BUKET' ? withStems({ kind: 'BUKET' }, d.stems) : {}) }))}
                className={cn(
                  'flex items-start gap-3 rounded-2xl border bg-surface-container-lowest p-4 text-left transition-[border-color,box-shadow] duration-200',
                  active ? 'border-primary shadow-[inset_0_0_0_1px_theme(colors.primary.DEFAULT)]' : 'border-outline-variant hover:border-primary/50',
                )}
              >
                <span className="mt-0.5">
                  <RadioDot checked={active} />
                </span>
                <span className="min-w-0">
                  <span className="block text-title-md text-on-surface">{CUSTOM_KIND_LABEL[k.value]}</span>
                  <span className="block text-body-sm text-on-surface-variant">{k.caption}</span>
                </span>
              </button>
            )
          })}
        </div>
        <ErrorText>{errors.kind}</ErrorText>
        {whatsapp && (
          <p className="mt-3 text-body-sm text-on-surface-variant">
            Butuh dekorasi acara?{' '}
            <a
              href={whatsappLink(whatsapp, decorMessage)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-primary underline underline-offset-2"
            >
              <WhatsappIcon className="size-4" />
              Konsultasi lewat WhatsApp
            </a>
          </p>
        )}
      </section>

      {/* Buket bunga tidak memilih ukuran: ukurannya mengikuti jumlah tangkai di langkah 2 */}
      {kind !== 'BUKET' && (
      <section aria-labelledby="size-title">
        <SectionTitle id="size-title">Ukuran</SectionTitle>
        {kind && !options.rates.some((r) => r.kind === kind) && (
          <p role="status" className="mb-3 rounded-xl border border-warning/30 bg-warning-container px-4 py-3 text-body-sm text-warning">
            Ukuran {CUSTOM_KIND_LABEL[kind].toLowerCase()} belum tersedia. Silakan pilih jenis lain atau hubungi kami lewat WhatsApp.
          </p>
        )}
        <div role="radiogroup" aria-labelledby="size-title" className="flex flex-col gap-3">
          {CUSTOM_SIZES.map((s, i) => {
            const rate = options.rates.find((r) => r.kind === (kind ?? 'BUKET') && r.size === s)
            const active = draft.size === s
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={active}
                disabled={!rate}
                id={i === 0 ? 'custom-size' : undefined}
                aria-invalid={i === 0 && !!errors.size ? true : undefined}
                onClick={() => update({ size: s })}
                className={cn(
                  'flex min-h-[4.5rem] items-center gap-4 rounded-2xl border bg-surface-container-lowest px-4 py-3 text-left transition-[border-color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:opacity-40',
                  active ? 'border-primary shadow-[inset_0_0_0_1px_theme(colors.primary.DEFAULT)]' : 'border-outline-variant hover:border-primary/50',
                )}
              >
                <RadioDot checked={active} />
                <span className="min-w-0 flex-1">
                  <span className="block text-title-md text-on-surface">{CUSTOM_SIZE_LABEL[s]}</span>
                  <span className="block text-body-sm text-on-surface-variant">{rate?.hint}</span>
                </span>
                {rate && (
                  <span className="shrink-0 text-right text-label-lg tabular-nums text-primary">
                    <span className="font-normal text-on-surface-variant">mulai </span>
                    {formatRupiah(startingPrice(rate))}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        <ErrorText>{errors.size}</ErrorText>
      </section>
      )}

      <section aria-labelledby="occasion-title">
        <SectionTitle id="occasion-title" note="opsional">
          Untuk acara apa?
        </SectionTitle>
        <div role="radiogroup" aria-labelledby="occasion-title" className="flex flex-wrap gap-2.5">
          {OCCASION_CHOICES.map((o) => (
            <Chip
              key={o.value}
              role="radio"
              aria-checked={draft.occasion === o.value}
              selected={draft.occasion === o.value}
              onClick={() =>
                update({
                  occasion: draft.occasion === o.value ? undefined : o.value,
                })
              }
            >
              {o.label}
            </Chip>
          ))}
        </div>
      </section>
    </div>
  )
}

// ===== Langkah 2: bunga & warna =====

export function StepFlowers({ draft, update, options, errors, estimate, removedNotice }: StepProps & { estimate: PriceRange | null; removedNotice: boolean }) {
  const lines = draft.stems.flatMap((l) => {
    const flower = options.flowers.find((f) => f.id === l.flowerId)
    const color = options.colors.find((c) => c.id === l.colorId)
    return flower && color ? [{ ...l, flower, color }] : []
  })
  const flowerNames = [
    ...lines.map((l) => `${l.flower.name} ${l.color.name.toLowerCase()} ×${l.quantity}`),
    ...(draft.otherFlowers.trim() ? [draft.otherFlowers.trim()] : []),
  ]
  const breakdown = bouquetBreakdown(lines.map((l) => ({ pricePerStem: l.flower.pricePerStem, quantity: l.quantity })))
  const colorsOf = (flowerId: string) => {
    const flower = options.flowers.find((f) => f.id === flowerId)
    return flower ? flower.colorIds.flatMap((id) => options.colors.filter((c) => c.id === id)) : []
  }
  const setStems = (fn: (stems: StemLine[]) => StemLine[]) => update((d) => withStems(d, fn(d.stems)))

  // Ketuk bunga: tambahkan dengan warna pertama yang tersedia, atau hapus semua barisnya
  const toggleFlower = (flowerId: string) =>
    setStems((stems) => {
      if (stems.some((l) => l.flowerId === flowerId)) return stems.filter((l) => l.flowerId !== flowerId)
      const color = colorsOf(flowerId)[0]
      return color ? [...stems, { flowerId, colorId: color.id, quantity: 1 }] : stems
    })
  const setLine = (index: number, patch: Partial<StemLine>) => setStems((stems) => stems.map((l, i) => (i === index ? { ...l, ...patch } : l)))
  const removeLine = (index: number) => setStems((stems) => stems.filter((_, i) => i !== index))
  const setQty = (index: number, qty: number) => setLine(index, { quantity: Math.min(MAX_STEMS_PER_FLOWER, Math.max(1, Math.round(qty) || 1)) })
  // Satu bunga boleh beberapa warna: tambah baris dengan warna yang belum dipakai
  const unusedColor = (flowerId: string) => colorsOf(flowerId).find((c) => !draft.stems.some((l) => l.flowerId === flowerId && l.colorId === c.id))
  const addColorLine = (flowerId: string) => {
    const color = unusedColor(flowerId)
    if (color) setStems((stems) => [...stems, { flowerId, colorId: color.id, quantity: 1 }])
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
      {/* Pratinjau: di HP paling atas, di desktop kolom kanan yang menempel */}
      <figure className="flex flex-col gap-2 lg:sticky lg:top-24 lg:order-last lg:col-span-5">
        <div className="overflow-hidden rounded-arch border border-gold/40 bg-surface-container px-6 pt-6">
          <BouquetPreview
            kinds={[]}
            colors={[]}
            heads={lines.map((l) => ({ kind: toFlowerKind(l.flower.illustrationKey), color: l.color.hex, quantity: l.quantity }))}
            kind={draft.kind === 'DEKORASI' ? undefined : draft.kind}
            size={draft.size}
          />
        </div>
        <figcaption className="flex flex-col gap-1">
          <span className="font-display text-headline-sm italic text-primary">Pratinjau rangkaian</span>
          <span className="text-body-md text-on-surface">{flowerNames.length > 0 ? flowerNames.join(', ') : 'Belum ada bunga dipilih'}</span>
          <span className="text-body-sm text-on-surface-variant">
            Ilustrasi hanya gambaran. Florist kami akan menyesuaikan dengan bunga segar yang tersedia.
          </span>
        </figcaption>
        <EstimateCard estimate={estimate} className="mt-2 hidden lg:block" />
      </figure>

      <div className="flex flex-col gap-8 lg:col-span-7">
        {removedNotice && (
          <p role="status" className="rounded-xl border border-warning/30 bg-warning-container px-4 py-3 text-body-sm text-warning">
            Beberapa bunga atau warna yang Anda pilih sudah tidak tersedia, jadi kami hapus dari pilihan. Silakan pilih ulang.
          </p>
        )}

        <section aria-labelledby="flower-title">
          <SectionTitle id="flower-title" hint="Boleh lebih dari satu. Ketuk lagi untuk membatalkan.">
            Pilih bunganya
          </SectionTitle>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {options.flowers.map((f, i) => {
              const active = draft.stems.some((l) => l.flowerId === f.id)
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={active}
                  id={i === 0 ? 'custom-flowers' : undefined}
                  aria-invalid={i === 0 && !!errors.flowers ? true : undefined}
                  onClick={() => toggleFlower(f.id)}
                  className={cn(
                    'relative flex flex-col items-center gap-0.5 rounded-xl border bg-surface-container-lowest px-1 pb-2.5 pt-2 text-center transition-[border-color,box-shadow] duration-200 active:animate-pop',
                    active ? 'border-primary shadow-[inset_0_0_0_1px_theme(colors.primary.DEFAULT)]' : 'border-outline-variant hover:border-primary/50',
                  )}
                >
                  <FlowerArt kind={toFlowerKind(f.illustrationKey)} color={colorsOf(f.id)[0]?.hex} className="size-10 sm:size-12" />
                  <span className="text-label-md text-on-surface sm:text-label-lg">{f.name}</span>
                  <span className="text-[11px] leading-[14px] text-on-surface-variant sm:text-label-md sm:font-normal">{f.meaning}</span>
                  <span className="text-[11px] font-semibold leading-[14px] tabular-nums text-primary sm:text-label-md">
                    {formatRupiah(f.pricePerStem)}
                    <span className="font-normal text-on-surface-variant">/tangkai</span>
                  </span>
                  <span className="mt-1 flex gap-0.5" aria-hidden="true">
                    {colorsOf(f.id).map((c) => (
                      <span key={c.id} className="size-2.5 rounded-full border border-on-surface/15" style={{ backgroundColor: c.hex }} />
                    ))}
                  </span>
                  {active && (
                    <span
                      className="absolute right-1.5 top-1.5 flex size-5 animate-bloom items-center justify-center rounded-full bg-primary text-on-primary"
                      aria-hidden="true"
                    >
                      <Check className="size-3" />
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          <ErrorText>{errors.flowers}</ErrorText>

          {lines.length > 0 && (
            <div className="mt-4 flex flex-col gap-2" role="group" aria-labelledby="stem-title">
              <p id="stem-title" className="text-label-lg text-on-surface">
                Warna & jumlah tangkai
              </p>
              <ul className="flex flex-col divide-y divide-outline-variant rounded-xl border border-outline-variant bg-surface-container-lowest">
                {lines.map((l, index) => {
                  const nextColor = unusedColor(l.flowerId)
                  const lastOfFlower = !lines.slice(index + 1).some((x) => x.flowerId === l.flowerId)
                  return (
                    <li key={`${l.flowerId}-${l.colorId}`} className="flex flex-col gap-2 px-3 py-3">
                      <div className="flex items-center gap-3">
                        <FlowerArt kind={toFlowerKind(l.flower.illustrationKey)} color={l.color.hex} className="size-9 shrink-0" withStem={false} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-label-lg text-on-surface">
                            {l.flower.name} {l.color.name.toLowerCase()}
                          </span>
                          <span className="block text-body-sm tabular-nums text-on-surface-variant">
                            {formatRupiah(l.flower.pricePerStem)} × {l.quantity} ={' '}
                            <span className="font-semibold text-primary">{formatRupiah(l.flower.pricePerStem * l.quantity)}</span>
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeLine(index)}
                          aria-label={`Hapus ${l.flower.name} ${l.color.name.toLowerCase()}`}
                          className="flex size-8 shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-container hover:text-error"
                        >
                          <X className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pl-12">
                        <span className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Warna ${l.flower.name}`}>
                          {colorsOf(l.flowerId).map((c) => {
                            const selected = c.id === l.colorId
                            // Warna yang sudah dipakai baris lain bunga yang sama tidak bisa dipilih lagi
                            const taken = !selected && draft.stems.some((x) => x.flowerId === l.flowerId && x.colorId === c.id)
                            return (
                              <button
                                key={c.id}
                                type="button"
                                role="radio"
                                aria-checked={selected}
                                aria-label={c.name}
                                title={c.name}
                                disabled={taken}
                                onClick={() => setLine(index, { colorId: c.id })}
                                className={cn(
                                  'size-7 rounded-full border transition-[box-shadow] disabled:cursor-not-allowed disabled:opacity-30',
                                  selected ? 'border-primary shadow-[0_0_0_2px_theme(colors.surface.container.lowest),0_0_0_4px_theme(colors.primary.DEFAULT)]' : 'border-on-surface/15',
                                )}
                                style={{ backgroundColor: c.hex }}
                              />
                            )
                          })}
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setQty(index, l.quantity - 1)}
                            disabled={l.quantity <= 1}
                            aria-label={`Kurangi tangkai ${l.flower.name} ${l.color.name.toLowerCase()}`}
                            className="flex size-8 items-center justify-center rounded-full border border-outline-variant text-primary transition-colors hover:border-primary disabled:opacity-40"
                          >
                            <Minus className="size-4" aria-hidden="true" />
                          </button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={MAX_STEMS_PER_FLOWER}
                            value={l.quantity}
                            onChange={(e) => setQty(index, Number(e.target.value))}
                            aria-label={`Jumlah tangkai ${l.flower.name} ${l.color.name.toLowerCase()}`}
                            className="h-8 w-12 rounded-lg border border-outline-variant bg-transparent text-center text-label-lg tabular-nums [appearance:textfield] focus:border-primary focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <button
                            type="button"
                            onClick={() => setQty(index, l.quantity + 1)}
                            disabled={l.quantity >= MAX_STEMS_PER_FLOWER}
                            aria-label={`Tambah tangkai ${l.flower.name} ${l.color.name.toLowerCase()}`}
                            className="flex size-8 items-center justify-center rounded-full border border-outline-variant text-primary transition-colors hover:border-primary disabled:opacity-40"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                          </button>
                        </span>
                      </div>
                      {lastOfFlower && nextColor && (
                        <button
                          type="button"
                          onClick={() => addColorLine(l.flowerId)}
                          className="ml-12 inline-flex w-fit items-center gap-1 text-label-md text-primary underline underline-offset-2 hover:text-secondary"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          {l.flower.name} warna lain
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
              <dl className="flex flex-col gap-1 rounded-xl bg-surface-container px-3 py-2 text-body-sm tabular-nums">
                <div className="flex justify-between gap-3">
                  <dt className="text-on-surface-variant">Bunga ({breakdown.stems} tangkai)</dt>
                  <dd>{formatRupiah(breakdown.flowers)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-on-surface-variant">
                    Pembungkus {breakdown.sheets === 0 ? '(plastik biasa)' : `(${breakdown.sheets} lembar × ${formatRupiah(WRAP_SHEET_PRICE)})`}
                  </dt>
                  <dd>{breakdown.wrap === 0 ? 'Gratis' : formatRupiah(breakdown.wrap)}</dd>
                </div>
              </dl>
            </div>
          )}

          <label className="mt-4 flex flex-col gap-1.5">
            <span className="text-label-lg text-on-surface">
              Bunga lain <span className="font-normal text-on-surface-variant">(opsional)</span>
            </span>
            <Input
              id="custom-other-flowers"
              value={draft.otherFlowers}
              maxLength={100}
              onChange={(e) => update({ otherFlowers: e.target.value })}
              placeholder="Contoh: eucalyptus, gerbera"
            />
            {draft.otherFlowers.trim() && (
              <span className="text-body-sm text-on-surface-variant">Harga bunga lain dikonfirmasi admin dulu sebelum Anda membayar.</span>
            )}
          </label>
        </section>

        <EstimateCard estimate={estimate} className="lg:hidden" />
      </div>
    </div>
  )
}

// ===== Langkah 3: detail & ringkasan =====

/** Foto langsung diunggah saat dipilih; yang disimpan di draf hanya URL-nya */
function PhotoPicker({ urls, onAdd, onRemove }: { urls: string[]; onAdd: (urls: string[]) => void; onRemove: (url: string) => void }) {
  const upload = useUploadReferences()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const room = MAX_REFERENCE_FILES - urls.length

  const pick = (list: FileList | null) => {
    const files = Array.from(list ?? []).filter((f) => {
      const err = imageFileError(f)
      if (err) toast.error(`${f.name} tidak bisa dipakai`, { description: err })
      return !err
    })
    if (inputRef.current) inputRef.current.value = ''
    if (files.length === 0) return
    if (files.length > room)
      toast.error(`Maksimal ${MAX_REFERENCE_FILES} foto`, {
        description: `Hanya ${room} foto pertama yang diunggah.`,
      })
    upload.mutate(files.slice(0, room), {
      onSuccess: onAdd,
      onError: (e) => toast.error('Foto gagal diunggah', { description: errorMessage(e) }),
    })
  }

  return (
    <div className="flex flex-wrap gap-2.5">
      {urls.map((url, i) => (
        <div key={url} className="relative size-20 overflow-hidden rounded-xl bg-surface-container">
          <img src={url} alt={`Foto referensi ${i + 1}`} className="size-full object-cover" />
          <button
            type="button"
            onClick={() => onRemove(url)}
            aria-label={`Hapus foto referensi ${i + 1}`}
            className="absolute right-0.5 top-0.5 flex size-7 items-center justify-center rounded-full bg-primary/85 text-on-primary hover:bg-primary"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
      {room > 0 && (
        <label
          htmlFor="custom-photos"
          className="flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-primary/50 text-label-md text-primary transition-colors hover:bg-surface-container-low"
        >
          {upload.isPending ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <Plus className="size-5" aria-hidden="true" />}
          {upload.isPending ? 'Mengunggah' : 'Tambah'}
          <input
            ref={inputRef}
            id="custom-photos"
            type="file"
            accept={IMAGE_MIME_TYPES.join(',')}
            multiple
            disabled={upload.isPending}
            className="sr-only"
            onChange={(e) => pick(e.target.files)}
          />
        </label>
      )}
      <span className="sr-only" aria-live="polite">
        {upload.isPending ? 'Mengunggah foto referensi' : ''}
      </span>
    </div>
  )
}

function SummaryRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5">
      <dt className="shrink-0 text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="min-w-0 text-right text-body-sm font-semibold text-on-surface">{children}</dd>
    </div>
  )
}

function FieldLabel({ id, children, note }: { id?: string; children: React.ReactNode; note?: string }) {
  return (
    <p id={id} className="mb-2 text-label-lg text-on-surface">
      {children}
      {note && <span className="font-normal text-on-surface-variant"> ({note})</span>}
    </p>
  )
}

/** Teks contoh per jenis rangkaian */
const CARD_PLACEHOLDER: Record<CustomKind, string> = {
  BUKET: 'Contoh: Selamat wisuda, Rizky!',
  BUKET_UANG: 'Contoh: Selamat menempuh hidup baru, Dina & Arif',
  BUNGA_MEJA: 'Contoh: Turut berduka cita, keluarga besar Hartono',
  PAPAN: 'Contoh: Selamat & Sukses atas pembukaan Toko Maju. Dari: PT Sinar Jaya',
  STANDING: 'Contoh: Happy Wedding Dina & Arif. Dari: Keluarga Besar Hartono',
}

const NOTE_PLACEHOLDER: Record<CustomKind, string> = {
  BUKET: 'Contoh: mawar lebih banyak dari aster. Tambah pita krem.',
  BUKET_UANG: 'Contoh: uang dilipat bentuk kipas, ditambah bunga mawar putih.',
  BUNGA_MEJA: 'Contoh: pakai vas kaca bening, dominan bunga putih.',
  PAPAN: 'Contoh: dominan merah-emas, nama perusahaan dibuat lebih besar.',
  STANDING: 'Contoh: dua tingkat, dominan putih dan krem.',
}

const MONEY_SOURCE_HINT: Record<MoneySource, string> = {
  PELANGGAN: 'Uangnya dibawa ke toko sebelum dirangkai. Harga hanya jasa rangkai.',
  TOKO: 'Kami siapkan uangnya. Nilai uang ditambahkan ke harga.',
}

export function StepDetails({
  draft,
  update,
  options,
  estimate,
  errors,
  onEdit,
}: Omit<StepProps, 'errors'> & {
  estimate: PriceRange | null
  errors: DetailErrors
  onEdit: () => void
}) {
  const kind: CustomKind = draft.kind && draft.kind !== 'DEKORASI' ? draft.kind : 'BUKET'
  const withFlowerStep = needsFlowerStep(kind)
  const wrapped = hasWrapping(kind)
  const isMoney = kind === 'BUKET_UANG'
  const flowers = [
    ...(withFlowerStep
      ? draft.stems.flatMap((l) => {
          const flower = options.flowers.find((f) => f.id === l.flowerId)
          const color = options.colors.find((c) => c.id === l.colorId)
          return flower ? [`${flower.name}${color ? ` ${color.name.toLowerCase()}` : ''} ×${l.quantity}`] : []
        })
      : []),
    ...(draftOtherFlowers(draft) ? [draftOtherFlowers(draft)!] : []),
  ]
  // Buket bunga tanpa "bunga lain": harga pasti, langsung bayar DP setelah pesanan dikirim
  const fixed = hasFixedPrice({ kind, otherFlowers: draftOtherFlowers(draft) })
  const ribbon = options.colors.find((c) => c.id === draft.ribbonColorId)
  const occasion = OCCASION_CHOICES.find((o) => o.value === draft.occasion)?.label
  // Isian jenis lain yang tersisa di draf (misalnya setelah pindah dari buket uang) tidak ikut ditampilkan
  const money = isMoney ? moneyText(draft) : null

  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
      <section className="flex flex-col gap-6 rounded-2xl bg-surface-container-lowest p-5 shadow-card lg:col-span-7" aria-label="Detail rangkaian">
        <header>
          <h1 className="font-display text-headline-sm text-primary">Detail {CUSTOM_KIND_LABEL[kind].toLowerCase()}</h1>
          {!withFlowerStep && !isMoney && (
            <p className="mt-1 text-body-sm text-on-surface-variant">Bunga dan warna dipilihkan florist sesuai acara. Ada keinginan khusus? Tulis di catatan atau lampirkan foto referensi.</p>
          )}
        </header>

        <div>
          <FieldLabel note={`opsional, maks. ${MAX_REFERENCE_FILES}`}>Foto referensi</FieldLabel>
          <PhotoPicker
            urls={draft.photoUrls}
            onAdd={(urls) =>
              update((d) => ({
                photoUrls: [...d.photoUrls, ...urls].slice(0, MAX_REFERENCE_FILES),
              }))
            }
            onRemove={(url) =>
              update((d) => ({
                photoUrls: d.photoUrls.filter((u) => u !== url),
              }))
            }
          />
        </div>

        {isMoney && (
          <>
            <div>
              <FieldLabel id="money-denom-title">Pecahan uang</FieldLabel>
              <div role="radiogroup" aria-labelledby="money-denom-title" className="flex flex-wrap gap-2.5">
                {MONEY_DENOMINATIONS.map((v, i) => (
                  <Chip
                    key={v}
                    role="radio"
                    aria-checked={draft.moneyDenomination === v}
                    aria-invalid={i === 0 && !!errors.moneyDenomination ? true : undefined}
                    selected={draft.moneyDenomination === v}
                    onClick={() => update({ moneyDenomination: v })}
                  >
                    {formatRupiah(v)}
                  </Chip>
                ))}
              </div>
              <ErrorText>{errors.moneyDenomination}</ErrorText>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-label-lg text-on-surface">Jumlah lembar</span>
              <Input
                id="custom-money-sheets"
                type="number"
                inputMode="numeric"
                min={MIN_MONEY_SHEETS}
                max={MAX_MONEY_SHEETS}
                value={draft.moneySheets ?? ''}
                aria-invalid={errors.moneySheets ? true : undefined}
                onChange={(e) =>
                  update({
                    moneySheets: e.target.value === '' ? undefined : Math.trunc(Number(e.target.value)),
                  })
                }
                placeholder={`${MIN_MONEY_SHEETS}–${MAX_MONEY_SHEETS} lembar`}
                className="max-w-48"
              />
              <span className="text-body-sm text-on-surface-variant" aria-live="polite">
                {money && draft.moneyDenomination && draft.moneySheets
                  ? `Total uang: ${formatRupiah(draft.moneyDenomination * draft.moneySheets)}`
                  : `Antara ${MIN_MONEY_SHEETS} dan ${MAX_MONEY_SHEETS} lembar.`}
              </span>
              <ErrorText>{errors.moneySheets}</ErrorText>
            </label>

            <div>
              <FieldLabel id="money-source-title">Uangnya dari mana?</FieldLabel>
              <div role="radiogroup" aria-labelledby="money-source-title" className="grid gap-3 sm:grid-cols-2">
                {MONEY_SOURCES.map((src, i) => {
                  const active = draft.moneySource === src
                  return (
                    <button
                      key={src}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      aria-invalid={i === 0 && !!errors.moneySource ? true : undefined}
                      onClick={() => update({ moneySource: src })}
                      className={cn(
                        'flex items-start gap-3 rounded-2xl border bg-surface-container-lowest p-4 text-left transition-[border-color,box-shadow] duration-200',
                        active ? 'border-primary shadow-[inset_0_0_0_1px_theme(colors.primary.DEFAULT)]' : 'border-outline-variant hover:border-primary/50',
                      )}
                    >
                      <span className="mt-0.5">
                        <RadioDot checked={active} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-title-md text-on-surface">{MONEY_SOURCE_LABEL[src]}</span>
                        <span className="block text-body-sm text-on-surface-variant">{MONEY_SOURCE_HINT[src]}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
              <ErrorText>{errors.moneySource}</ErrorText>
            </div>

            <div>
              <FieldLabel id="money-flower-title">Campur bunga segar?</FieldLabel>
              <div role="radiogroup" aria-labelledby="money-flower-title" className="flex flex-wrap gap-2.5">
                <Chip
                  role="radio"
                  aria-checked={!draft.moneyWithFlowers}
                  selected={!draft.moneyWithFlowers}
                  onClick={() => update({ moneyWithFlowers: false })}
                >
                  Uang saja
                </Chip>
                <Chip
                  role="radio"
                  aria-checked={!!draft.moneyWithFlowers}
                  selected={!!draft.moneyWithFlowers}
                  onClick={() => update({ moneyWithFlowers: true })}
                >
                  Ya, tambah bunga segar
                </Chip>
              </div>
              {draft.moneyWithFlowers && (
                <label className="mt-3 flex flex-col gap-1.5">
                  <span className="text-label-lg text-on-surface">
                    Bunga yang diinginkan <span className="font-normal text-on-surface-variant">(opsional)</span>
                  </span>
                  <Input
                    id="custom-other-flowers"
                    value={draft.otherFlowers}
                    maxLength={100}
                    onChange={(e) => update({ otherFlowers: e.target.value })}
                    placeholder="Contoh: mawar merah, baby's breath"
                  />
                </label>
              )}
            </div>
          </>
        )}

        {wrapped && (
          <>
            <div>
              <FieldLabel id="wrap-title" note="opsional">
                Wrapping
              </FieldLabel>
              <div role="radiogroup" aria-labelledby="wrap-title" className="flex flex-wrap gap-2.5">
                {WRAPPINGS.map((w) => (
                  <Chip
                    key={w}
                    role="radio"
                    aria-checked={draft.wrapping === w}
                    selected={draft.wrapping === w}
                    onClick={() => update({ wrapping: draft.wrapping === w ? undefined : w })}
                  >
                    {WRAPPING_LABEL[w]}
                  </Chip>
                ))}
              </div>
              {draft.wrapping === 'SESUAI_REFERENSI' && (
                <p className={cn('mt-2 text-body-sm', draft.photoUrls.length === 0 ? 'text-warning' : 'text-on-surface-variant')}>
                  {draft.photoUrls.length === 0
                    ? 'Unggah foto referensi di atas agar florist bisa mengikuti wrapping-nya.'
                    : 'Florist akan mengikuti wrapping pada foto referensi Anda.'}
                </p>
              )}
            </div>

            <div>
              <FieldLabel id="ribbon-title" note="opsional">
                Warna pita
              </FieldLabel>
              <div role="radiogroup" aria-labelledby="ribbon-title" className="flex flex-wrap gap-2">
                {options.colors.map((c) => {
                  const active = draft.ribbonColorId === c.id
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => update({ ribbonColorId: active ? undefined : c.id })}
                      className={cn(
                        'flex min-h-11 items-center gap-2 rounded-full border py-1.5 pl-1.5 pr-3 text-label-lg transition-[background-color,border-color,box-shadow] duration-200',
                        active
                          ? 'border-primary bg-surface-container shadow-[inset_0_0_0_1px_theme(colors.primary.DEFAULT)]'
                          : 'border-outline-variant bg-surface-container-lowest hover:border-primary/50',
                      )}
                    >
                      <span className="size-7 rounded-full border border-on-surface/15" style={{ backgroundColor: c.hex }} aria-hidden="true" />
                      <span className="text-on-surface">{c.name}</span>
                      {active && <Check className="size-4 text-primary" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="flex justify-between text-label-lg text-on-surface">
            {cardLabel(kind)}
            <span className="font-normal tabular-nums text-on-surface-variant">{draft.cardMessage.length}/150</span>
          </span>
          {kind === 'PAPAN' || kind === 'STANDING' ? (
            <Textarea
              id="custom-card"
              rows={2}
              value={draft.cardMessage}
              maxLength={150}
              onChange={(e) => update({ cardMessage: e.target.value })}
              placeholder={CARD_PLACEHOLDER[kind]}
            />
          ) : (
            <Input
              id="custom-card"
              value={draft.cardMessage}
              maxLength={150}
              onChange={(e) => update({ cardMessage: e.target.value })}
              placeholder={CARD_PLACEHOLDER[kind]}
            />
          )}
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="flex justify-between text-label-lg text-on-surface">
            Catatan untuk florist
            <span className="font-normal tabular-nums text-on-surface-variant">{draft.floristNote.length}/500</span>
          </span>
          <Textarea
            id="custom-note"
            rows={3}
            value={draft.floristNote}
            maxLength={500}
            onChange={(e) => update({ floristNote: e.target.value })}
            placeholder={NOTE_PLACEHOLDER[kind]}
          />
        </label>
      </section>

      <div className="flex flex-col gap-5 lg:sticky lg:top-24 lg:col-span-5">
        <section className="rounded-2xl bg-surface-container p-5" aria-labelledby="custom-summary-title">
          <h2 id="custom-summary-title" className="mb-2 font-display text-headline-sm text-primary">
            Ringkasan custom
          </h2>
          <dl>
            {draft.size && (
              <SummaryRow label="Jenis">
                {CUSTOM_KIND_LABEL[kind]} · {withFlowerStep ? `${totalStems(draft.stems)} tangkai` : CUSTOM_SIZE_LABEL[draft.size]}
              </SummaryRow>
            )}
            {occasion && <SummaryRow label="Acara">{occasion}</SummaryRow>}
            {money && <SummaryRow label="Uang">{money}</SummaryRow>}
            {isMoney && draft.moneySource && <SummaryRow label="Asal uang">{MONEY_SOURCE_LABEL[draft.moneySource]}</SummaryRow>}
            {(withFlowerStep || flowers.length > 0) && <SummaryRow label="Bunga">{flowers.join(', ')}</SummaryRow>}
            {isMoney && draft.moneyWithFlowers && flowers.length === 0 && <SummaryRow label="Bunga">Bunga segar, dipilihkan florist</SummaryRow>}
            {wrapped && draft.wrapping && <SummaryRow label="Wrapping">{WRAPPING_LABEL[draft.wrapping]}</SummaryRow>}
            {wrapped && ribbon && <SummaryRow label="Warna pita">{ribbon.name}</SummaryRow>}
            {draft.photoUrls.length > 0 && <SummaryRow label="Foto referensi">{draft.photoUrls.length} foto</SummaryRow>}
            <div className="mt-2 flex justify-between gap-4 border-t border-outline-variant pt-3">
              <dt className="shrink-0 text-body-sm text-on-surface-variant">{fixed ? 'Harga' : 'Perkiraan harga'}</dt>
              <dd className="text-right text-body-sm font-bold tabular-nums text-primary">{estimate ? formatPriceRangeCompact(estimate) : '-'}</dd>
            </div>
          </dl>
          {isMoney && draft.moneySource === 'TOKO' && (
            <p className="mt-2 text-body-sm text-on-surface-variant">Perkiraan sudah termasuk nilai uang yang disiapkan toko.</p>
          )}
          <button type="button" onClick={onEdit} className="mt-3 min-h-11 text-label-lg text-primary underline underline-offset-2 hover:text-secondary">
            {withFlowerStep ? 'Ubah bunga atau warna' : 'Ubah jenis atau ukuran'}
          </button>
        </section>

        <section className="rounded-2xl bg-secondary-fixed p-5 text-on-secondary-container" aria-labelledby="custom-pay-title">
          <h2 id="custom-pay-title" className="font-body text-title-md">
            Cara bayar pesanan custom
          </h2>
          {fixed ? (
            <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 text-body-sm">
              <li>Harga sudah pasti, tidak perlu menunggu konfirmasi.</li>
              <li>Kirim pesanan, lalu bayar DP dalam 15 menit.</li>
              <li>Admin mengecek pembayaran dan ketersediaan bunga, lalu memproses pesanan.</li>
            </ol>
          ) : (
            <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 text-body-sm">
              <li>Kirim pesanan tanpa bayar dulu.</li>
              <li>Admin mengecek ketersediaan bunga, lalu mengonfirmasi harga lewat WhatsApp.</li>
              <li>Bayar DP dalam 15 menit setelah harga dikirim.</li>
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}
