// Potongan UI pesanan custom yang dipakai wizard, form Isi Data, dan halaman pesanan terkirim.
import type * as React from 'react'
import { draftOtherFlowers, type CustomDraft } from '@/lib/custom-draft'
import { formatPriceRange, totalStems, type PriceRange } from '@/lib/custom-estimate'
import { formatRupiah } from '@/lib/format'
import { CUSTOM_KIND_LABEL, CUSTOM_SIZE_LABEL, MONEY_SOURCE_LABEL, OCCASION_LABEL, WRAPPING_LABEL } from '@/lib/labels'
import {
  hasWrapping,
  needsFlowerStep,
  type CustomItem,
  type CustomKind,
  type CustomOptions,
  type CustomSize,
  type MoneySource,
  type Occasion,
  type Wrapping,
} from '@/lib/types'
import { cn } from '@/lib/utils'

// ===== Indikator langkah =====

export const WIZARD_STEPS = ['Jenis dan ukuran', 'Bunga dan warna', 'Detail dan ringkasan'] as const

/** `skipFlowers`: jenis selain buket bunga tidak punya langkah bunga & warna, jadi hanya dua langkah yang tampil */
export function WizardSteps({ step, skipFlowers = false }: { step: 1 | 2 | 3; skipFlowers?: boolean }) {
  const steps = skipFlowers ? WIZARD_STEPS.filter((_, i) => i !== 1) : WIZARD_STEPS
  const current = skipFlowers && step === 3 ? 2 : step
  return (
    <nav aria-label="Langkah pesanan custom" className="flex flex-col gap-2">
      <p className="text-label-lg text-primary" aria-live="polite">
        Langkah {current} dari {steps.length} · {steps[current - 1]}
      </p>
      <ol className={cn('grid gap-2', skipFlowers ? 'grid-cols-2' : 'grid-cols-3')}>
        {steps.map((label, i) => (
          <li key={label} aria-current={i + 1 === current ? 'step' : undefined}>
            <span className="sr-only">
              {label}
              {i + 1 < current ? ' (selesai)' : ''}
            </span>
            <span
              className={cn('block h-1.5 rounded-full transition-colors duration-500', i + 1 <= current ? 'bg-primary' : 'bg-surface-container-highest')}
              aria-hidden="true"
            />
          </li>
        ))}
      </ol>
    </nav>
  )
}

// ===== Perkiraan harga =====

export function EstimateCard({ estimate, className }: { estimate: PriceRange | null; className?: string }) {
  return (
    <section
      aria-live="polite"
      aria-label="Perkiraan harga"
      className={cn('rounded-2xl border border-outline-variant bg-surface-container-lowest p-4', className)}
    >
      <p className="text-label-md uppercase tracking-wide text-on-surface-variant">{estimate && estimate.min === estimate.max ? 'Harga rangkaian' : 'Perkiraan harga'}</p>
      {estimate ? (
        <p key={`${estimate.min}-${estimate.max}`} className="mt-1 animate-fade-up font-body text-headline-sm font-bold tabular-nums text-primary">
          {formatPriceRange(estimate)}
        </p>
      ) : (
        <p className="mt-1 text-body-md text-on-surface-variant">Pilih jenis dan ukuran untuk melihat perkiraan.</p>
      )}
    </section>
  )
}

// ===== Rincian item custom =====

/** Bentuk tampilan yang sama untuk draf (sebelum dikirim) dan item dari server */
export interface CustomItemView {
  kind: CustomKind
  size: CustomSize
  sizeHint?: string
  occasion?: Occasion | null
  flowers: string[]
  otherFlowers?: string | null
  colors: { name: string; hex: string }[]
  wrapping?: Wrapping | null
  ribbonColor?: string | null
  moneyDenomination?: number | null
  moneySheets?: number | null
  moneySource?: MoneySource | null
  moneyWithFlowers?: boolean | null
  cardMessage?: string | null
  floristNote?: string | null
  photoUrls: string[]
}

/** "50 lembar × Rp 10.000 (Rp 500.000)" */
export function moneyText(item: Pick<CustomItemView, 'moneyDenomination' | 'moneySheets'>) {
  if (!item.moneyDenomination || !item.moneySheets) return null
  return `${item.moneySheets} lembar × ${formatRupiah(item.moneyDenomination)} (${formatRupiah(item.moneyDenomination * item.moneySheets)})`
}

/** Label kartu ucapan sesuai jenis: papan & standing flower menulis ucapan di rangkaiannya */
export function cardLabel(kind: CustomKind) {
  return kind === 'PAPAN' ? 'Tulisan di papan' : kind === 'STANDING' ? 'Tulisan ucapan' : 'Kartu ucapan'
}

export function draftView(draft: CustomDraft, options: CustomOptions): CustomItemView | null {
  if (!draft.kind || draft.kind === 'DEKORASI' || !draft.size) return null
  return {
    kind: draft.kind,
    size: draft.size,
    sizeHint: needsFlowerStep(draft.kind)
      ? `${totalStems(draft.stems)} tangkai`
      : options.rates.find((r) => r.kind === draft.kind && r.size === draft.size)?.hint,
    occasion: draft.occasion,
    flowers: needsFlowerStep(draft.kind)
      ? draft.stems.flatMap((l) => {
          const flower = options.flowers.find((f) => f.id === l.flowerId)
          const color = options.colors.find((c) => c.id === l.colorId)
          return flower ? [stemLabel(flower.name, color?.name, l.quantity)] : []
        })
      : [],
    otherFlowers: draftOtherFlowers(draft) ?? null,
    // Buket bunga: warna sudah tertulis per bunga
    colors: [],
    wrapping: hasWrapping(draft.kind) ? draft.wrapping : null,
    ribbonColor: hasWrapping(draft.kind) ? options.colors.find((c) => c.id === draft.ribbonColorId)?.name : null,
    ...(draft.kind === 'BUKET_UANG'
      ? {
          moneyDenomination: draft.moneyDenomination,
          moneySheets: draft.moneySheets,
          moneySource: draft.moneySource,
          moneyWithFlowers: !!draft.moneyWithFlowers,
        }
      : {}),
    cardMessage: draft.cardMessage.trim() || null,
    floristNote: draft.floristNote.trim() || null,
    photoUrls: draft.photoUrls,
  }
}

export function serverItemView(item: CustomItem): CustomItemView {
  return {
    ...item,
    sizeHint: item.kind === 'BUKET' ? `${totalStems(item.flowers)} tangkai` : undefined,
    flowers: item.flowers.map((f) => (item.kind === 'BUKET' ? stemLabel(f.name, f.color?.name, f.quantity) : f.name)),
    // Buket bunga: warna sudah tertulis per bunga (pesanan lama tanpa warna per bunga tetap menampilkan warnanya)
    colors: item.kind === 'BUKET' && item.flowers.some((f) => f.color) ? [] : item.colors,
  }
}

/** "Mawar merah ×5" */
export function stemLabel(flower: string, color: string | undefined, quantity: number) {
  return `${flower}${color ? ` ${color.toLowerCase()}` : ''} ×${quantity}`
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 border-b border-outline-variant py-3 last:border-0">
      <dt className="text-body-sm text-on-surface-variant">{label}</dt>
      <dd className="min-w-0 break-words text-body-sm font-semibold text-on-surface">{children}</dd>
    </div>
  )
}

export function ColorDots({ colors }: { colors: { name: string; hex: string }[] }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1.5">
      {colors.map((c, i) => (
        <span key={c.name} className="inline-flex items-center gap-1.5">
          <span className="size-4 rounded-full border border-on-surface/15" style={{ backgroundColor: c.hex }} aria-hidden="true" />
          {c.name}
          {i === 0 && colors.length > 1 && <span className="rounded-full bg-secondary-fixed px-1.5 text-label-md text-on-secondary-container">Utama</span>}
        </span>
      ))}
    </span>
  )
}

/** `bare`: hanya baris dt/dd, untuk disisipkan ke dalam <dl> lain */
export function CustomItemDetails({ item, bare }: { item: CustomItemView; bare?: boolean }) {
  const rows = (
    <>
      <Row label="Rangkaian">{CUSTOM_KIND_LABEL[item.kind]}</Row>
      <Row label="Ukuran">
        {CUSTOM_SIZE_LABEL[item.size]}
        {item.sizeHint && <span className="font-normal text-on-surface-variant"> ({item.sizeHint})</span>}
      </Row>
      {item.occasion && <Row label="Acara">{OCCASION_LABEL[item.occasion]}</Row>}
      {moneyText(item) && <Row label="Uang">{moneyText(item)}</Row>}
      {item.moneySource && <Row label="Asal uang">{MONEY_SOURCE_LABEL[item.moneySource]}</Row>}
      {item.kind === 'BUKET_UANG' && <Row label="Bunga segar">{item.moneyWithFlowers ? 'Ya, dicampur bunga segar' : 'Tidak'}</Row>}
      {(item.kind !== 'BUKET_UANG' || item.otherFlowers) && (
        <Row label="Bunga">
          {[...item.flowers, ...(item.otherFlowers ? [item.otherFlowers] : [])].join(', ') || (item.kind === 'BUKET' ? '-' : 'Dipilihkan florist')}
        </Row>
      )}
      {item.colors.length > 0 && <Row label="Warna">{item.colors.length > 0 ? <ColorDots colors={item.colors} /> : '-'}</Row>}
      {item.wrapping && <Row label="Wrapping">{WRAPPING_LABEL[item.wrapping]}</Row>}
      {item.ribbonColor && <Row label="Warna pita">{item.ribbonColor}</Row>}
      {item.cardMessage && <Row label={cardLabel(item.kind)}>“{item.cardMessage}”</Row>}
      {item.floristNote && <Row label="Catatan florist">{item.floristNote}</Row>}
      {item.photoUrls.length > 0 && (
        <Row label="Foto referensi">
          <span className="flex gap-2">
            {item.photoUrls.map((url, i) => (
              <a key={url} href={url} target="_blank" rel="noreferrer" className="block size-14 overflow-hidden rounded-lg border border-outline-variant">
                <img src={url} alt={`Foto referensi ${i + 1}`} className="size-full object-cover" loading="lazy" />
              </a>
            ))}
          </span>
        </Row>
      )}
    </>
  )
  return bare ? rows : <dl>{rows}</dl>
}
