// Draf wizard custom dan keranjang pesanan (docs/SPEK-CUSTOM.md). Keduanya disimpan di sessionStorage sampai
// pesanan terkirim, sehingga tetap ada saat halaman dimuat ulang atau pelanggan berpindah ke katalog lalu kembali.
// Tidak ada keranjang di database. Foto referensi langsung diunggah, jadi yang disimpan hanya URL-nya.
import * as React from 'react'
import { bouquetSize, estimateForItem, findRate, totalStems, type PriceRange } from './custom-estimate'
import {
  MAX_CUSTOM_ITEMS,
  MAX_MONEY_SHEETS,
  MIN_MONEY_SHEETS,
  hasWrapping,
  needsFlowerStep,
  type CustomKind,
  type CustomOptions,
  type CustomSize,
  type MoneySource,
  type Occasion,
  type Wrapping,
} from './types'

// ===== Penyimpanan sessionStorage yang bisa di-subscribe =====

function createSessionStore<T extends object>(key: string, empty: T) {
  const listeners = new Set<() => void>()
  let cache: { raw: string | null; value: T } | null = null

  function read(): T {
    let raw: string | null
    try {
      raw = sessionStorage.getItem(key)
    } catch {
      // sessionStorage bisa diblokir (mode privat tertentu): data hanya hidup di memori
      return cache?.value ?? empty
    }
    if (cache && cache.raw === raw) return cache.value
    let value = empty
    if (raw) {
      try {
        value = { ...empty, ...(JSON.parse(raw) as Partial<T>) }
      } catch {
        value = empty
      }
    }
    cache = { raw, value }
    return value
  }

  function write(next: T | null) {
    const raw = next ? JSON.stringify(next) : null
    try {
      if (raw) sessionStorage.setItem(key, raw)
      else sessionStorage.removeItem(key)
    } catch {
      // abaikan: cache memori tetap dipakai
    }
    cache = { raw, value: next ?? empty }
    listeners.forEach((l) => l())
  }

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  return {
    read,
    write,
    update: (patch: Partial<T> | ((v: T) => Partial<T>)) => {
      const current = read()
      write({
        ...current,
        ...(typeof patch === 'function' ? patch(current) : patch),
      })
    },
    useValue: () => React.useSyncExternalStore(subscribe, read, () => empty),
  }
}

// ===== Draf wizard =====

/** DEKORASI = Dekorasi Acara, dihitung langsung lewat WhatsApp (bukan jenis CustomKind) */
export type DraftKind = CustomKind | 'DEKORASI'

export interface CustomDraft {
  kind?: DraftKind
  size?: CustomSize
  occasion?: Occasion
  /** Khusus buket bunga: satu baris = satu bunga dengan satu warna dan jumlah tangkainya */
  stems: StemLine[]
  otherFlowers: string
  wrapping?: Wrapping
  /** Warna pita (buket bunga & buket uang) */
  ribbonColorId?: string
  /** Khusus buket uang */
  moneyDenomination?: number
  moneySheets?: number
  moneySource?: MoneySource
  moneyWithFlowers?: boolean
  cardMessage: string
  floristNote: string
  photoUrls: string[]
}

export interface StemLine {
  flowerId: string
  colorId: string
  quantity: number
}

export const EMPTY_DRAFT: CustomDraft = {
  stems: [],
  otherFlowers: '',
  cardMessage: '',
  floristNote: '',
  photoUrls: [],
}

const draftStore = createSessionStore<CustomDraft>('sf:custom-draft:v2', EMPTY_DRAFT)

export function useCustomDraft() {
  const draft = draftStore.useValue()
  const update = React.useCallback((patch: Partial<CustomDraft> | ((d: CustomDraft) => Partial<CustomDraft>)) => draftStore.update(patch), [])
  const clear = React.useCallback(() => draftStore.write(null), [])
  return { draft, update, clear }
}

// ===== Keranjang pesanan =====

export interface CartLine {
  productId: string
  quantity: number
}

export interface OrderCart {
  /** Rangkaian custom yang sudah lengkap (lolos langkah 2) */
  customItems: CustomDraft[]
  /** Produk katalog */
  items: CartLine[]
  /** Indeks item custom yang sedang diubah di wizard, atau null untuk item baru */
  editing: number | null
}

const EMPTY_CART: OrderCart = { customItems: [], items: [], editing: null }
const cartStore = createSessionStore<OrderCart>('sf:order-cart:v2', EMPTY_CART)

export function useOrderCart() {
  return cartStore.useValue()
}

export const cart = {
  /** Simpan draf wizard ke keranjang (ganti item yang sedang diubah), lalu kosongkan draf */
  commitDraft() {
    const draft = draftStore.read()
    if (!isDraftComplete(draft)) return false
    cartStore.update((c) => {
      const customItems = [...c.customItems]
      if (c.editing !== null && c.editing < customItems.length) customItems[c.editing] = draft
      else customItems.push(draft)
      return {
        customItems: customItems.slice(0, MAX_CUSTOM_ITEMS),
        editing: null,
      }
    })
    draftStore.write(null)
    return true
  },
  /** Buka item custom di wizard untuk diubah */
  editCustom(index: number) {
    const item = cartStore.read().customItems[index]
    if (!item) return
    draftStore.write(item)
    cartStore.update({ editing: index })
  },
  /** Mulai buket bunga baru dengan bunga yang sudah dipilihkan (dari saran rekomendasi AI). Draf lama diganti. */
  startBouquetWith(stems: StemLine[], occasion?: Occasion) {
    draftStore.write({ ...EMPTY_DRAFT, kind: 'BUKET', occasion, ...withStems({ kind: 'BUKET' }, stems) })
    cartStore.update({ editing: null })
  },
  /** Mulai rangkaian custom baru (draf lama yang belum ditambahkan tetap dipakai) */
  startNewCustom() {
    if (cartStore.read().editing !== null) {
      draftStore.write(null)
      cartStore.update({ editing: null })
    }
  },
  removeCustom(index: number) {
    cartStore.update((c) => ({
      customItems: c.customItems.filter((_, i) => i !== index),
      editing: null,
    }))
  },
  setItems(items: CartLine[]) {
    cartStore.update({ items })
  },
  /** Tambah produk katalog (atau naikkan jumlahnya bila sudah ada) */
  addProduct(productId: string) {
    cartStore.update((c) =>
      c.items.some((i) => i.productId === productId)
        ? {}
        : {
            items: [...c.items.filter((i) => i.productId), { productId, quantity: 1 }],
          },
    )
  },
  clear() {
    cartStore.write(null)
    draftStore.write(null)
  },
}

// ===== Aturan langkah =====

export function isStep1Done(d: CustomDraft): d is CustomDraft & { kind: CustomKind; size: CustomSize } {
  return !!d.kind && d.kind !== 'DEKORASI' && !!d.size
}

/** Langkah 2 (bunga & warna) selesai, atau tidak perlu untuk jenis ini: langkah 3 boleh dibuka */
export function isStep2Done(d: CustomDraft) {
  if (!isStep1Done(d)) return false
  return !needsFlowerStep(d.kind) || d.stems.length > 0
}

export type DetailErrors = Partial<Record<'moneyDenomination' | 'moneySheets' | 'moneySource', string>>

/** Isian wajib di langkah 3 (saat ini hanya buket uang) */
export function detailErrors(d: CustomDraft): DetailErrors {
  const e: DetailErrors = {}
  if (d.kind !== 'BUKET_UANG') return e
  if (!d.moneyDenomination) e.moneyDenomination = 'Pilih pecahan uang.'
  if (!d.moneySheets || !Number.isInteger(d.moneySheets) || d.moneySheets < MIN_MONEY_SHEETS || d.moneySheets > MAX_MONEY_SHEETS) {
    e.moneySheets = `Isi jumlah lembar antara ${MIN_MONEY_SHEETS} dan ${MAX_MONEY_SHEETS}.`
  }
  if (!d.moneySource) e.moneySource = 'Pilih asal uangnya.'
  return e
}

/** Siap dimasukkan ke pesanan */
export function isDraftComplete(d: CustomDraft) {
  return isStep2Done(d) && Object.keys(detailErrors(d)).length === 0
}

/** Buang bunga/warna yang sudah tidak aktif atau tidak tersedia lagi untuk bunganya. Mengembalikan null bila tidak ada yang berubah. */
export function pruneDraft(d: CustomDraft, options: CustomOptions): Partial<CustomDraft> | null {
  const stems = d.stems.filter((l) => {
    const flower = options.flowers.find((f) => f.id === l.flowerId)
    return !!flower && flower.colorIds.includes(l.colorId) && options.colors.some((c) => c.id === l.colorId)
  })
  const ribbonGone = !!d.ribbonColorId && !options.colors.some((c) => c.id === d.ribbonColorId)
  if (stems.length === d.stems.length && !ribbonGone) return null
  return {
    ...withStems(d, stems),
    ...(ribbonGone ? { ribbonColorId: undefined } : {}),
  }
}

/** Ubah baris bunga sekaligus ukuran buket (ditentukan dari total tangkai) */
export function withStems(d: Pick<CustomDraft, 'kind'>, stems: StemLine[]): Partial<CustomDraft> {
  return d.kind === 'BUKET' ? { stems, size: bouquetSize(totalStems(stems)) } : { stems }
}

export function draftEstimate(d: CustomDraft, options: CustomOptions | undefined): PriceRange | null {
  if (!options || !isStep1Done(d)) return null
  const rate = findRate(options.rates, d.kind, d.size)
  if (!rate) return null
  if (needsFlowerStep(d.kind)) {
    // Buket bunga: harga baru ada setelah memilih bunga
    const stems = d.stems.flatMap((l) => {
      const flower = options.flowers.find((f) => f.id === l.flowerId)
      return flower ? [{ pricePerStem: flower.pricePerStem, quantity: l.quantity }] : []
    })
    return stems.length > 0 ? estimateForItem(rate, d.kind, stems, d) : null
  }
  return estimateForItem(rate, d.kind, [], d)
}

/** "Bunga lain" hanya berlaku untuk buket bunga dan buket uang yang dicampur bunga segar; sisa dari jenis lain diabaikan */
export function draftOtherFlowers(d: CustomDraft) {
  const usable = !!d.kind && d.kind !== 'DEKORASI' && (needsFlowerStep(d.kind) || (d.kind === 'BUKET_UANG' && !!d.moneyWithFlowers))
  return usable ? d.otherFlowers.trim() || undefined : undefined
}

/** Isi satu elemen customItems untuk POST /api/orders */
export function draftToCustomItem(d: CustomDraft) {
  if (!isDraftComplete(d) || !isStep1Done(d)) return null
  const text = (v: string) => v.trim() || undefined
  const wrapped = hasWrapping(d.kind)
  const money = d.kind === 'BUKET_UANG'
  return {
    kind: d.kind,
    size: d.size,
    occasion: d.occasion,
    // Bunga yang dipilih saat jenisnya masih buket bunga tidak ikut terkirim untuk jenis lain
    stems: needsFlowerStep(d.kind) ? d.stems.map(({ flowerId, colorId, quantity }) => ({ flowerId, colorId, quantity })) : [],
    // Selain buket bunga, bunga & warna dipilihkan florist; bunga lain hanya untuk buket bunga & buket uang bercampur bunga segar
    otherFlowers: draftOtherFlowers(d),
    wrapping: wrapped ? d.wrapping : undefined,
    ribbonColorId: wrapped ? d.ribbonColorId : undefined,
    moneyDenomination: money ? d.moneyDenomination : undefined,
    moneySheets: money ? d.moneySheets : undefined,
    moneySource: money ? d.moneySource : undefined,
    moneyWithFlowers: money ? !!d.moneyWithFlowers : undefined,
    cardMessage: text(d.cardMessage),
    floristNote: text(d.floristNote),
    photoUrls: d.photoUrls,
  }
}

export type CustomItemPayload = NonNullable<ReturnType<typeof draftToCustomItem>>
