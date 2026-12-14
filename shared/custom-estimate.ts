// Perkiraan harga pesanan custom (docs/SPEK-CUSTOM.md, "Rumus perkiraan harga").
// Dipakai frontend untuk tampilan dan backend untuk menghitung ulang saat pesanan dibuat,
// sehingga angka yang dilihat pelanggan sama dengan yang tersimpan.
import { formatRupiah, formatThousands } from './format'
import { needsFlowerStep, type CustomKind, type CustomRateOption, type CustomSize, type MoneySource } from './types'
// Buket bunga dihitung per tangkai (bouquetPrice); jenis lain memakai tarif dasar × maxFactor (estimateCustom).

/** Perkiraan dibulatkan ke kelipatan ini (min ke bawah, maks ke atas) */
export const ESTIMATE_STEP = 25_000

export interface PriceRange {
  min: number
  max: number
}

export function findRate<T extends Pick<CustomRateOption, 'kind' | 'size'>>(rates: T[], kind: CustomKind, size: CustomSize) {
  return rates.find((r) => r.kind === kind && r.size === size)
}

/**
 * Tarif dasar (buket uang, bunga meja, papan, standing):
 * min = harga dasar + jumlah tambahan (mis. bunga segar buket uang) + tambahan tetap
 * max = (harga dasar + tambahan) × maxFactor + tambahan tetap
 * Tambahan tetap (uang buket uang dari toko) tidak ikut dikali maxFactor karena nilainya pasti.
 */
export function estimateCustom(rate: Pick<CustomRateOption, 'basePrice' | 'maxFactor'>, surcharges: number[] = [], fixedExtra = 0): PriceRange {
  const raw = rate.basePrice + surcharges.reduce((sum, s) => sum + Math.max(0, s), 0)
  const extra = Math.max(0, fixedExtra)
  const min = Math.max(ESTIMATE_STEP, Math.floor((raw + extra) / ESTIMATE_STEP) * ESTIMATE_STEP)
  const max = Math.max(min + ESTIMATE_STEP, Math.ceil((raw * Math.max(1, rate.maxFactor) + extra) / ESTIMATE_STEP) * ESTIMATE_STEP)
  return { min, max }
}

/** Tambahan perkiraan bila buket uang dicampur bunga segar (SEMENTARA, menunggu angka pemilik toko) */
export const MONEY_FLOWER_ADDON = 50_000

export interface MoneyChoice {
  moneyDenomination?: number | null
  moneySheets?: number | null
  moneySource?: MoneySource | null
  moneyWithFlowers?: boolean | null
}

/** Nilai uang yang dirangkai (pecahan × lembar) */
export function moneyTotal(m: MoneyChoice) {
  return (m.moneyDenomination ?? 0) * (m.moneySheets ?? 0)
}

/** Harga buket paling murah di toko ("bucket start dari 50k", data toko) */
export const BUKET_MIN_PRICE = 50_000

/** Jumlah tangkai satu bunga (satu warna) yang boleh dipesan dalam satu buket */
export const MAX_STEMS_PER_FLOWER = 100

/** Satu baris bunga di buket: harga per tangkai × jumlah tangkai */
export interface StemChoice {
  pricePerStem: number
  quantity: number
}

export function totalStems(stems: Pick<StemChoice, 'quantity'>[]) {
  return stems.reduce((sum, s) => sum + Math.max(0, s.quantity), 0)
}

/** Harga kertas kraft / plastik cellophane per lembar (data toko) */
export const WRAP_SHEET_PRICE = 10_000

/**
 * Lembar pembungkus dari total tangkai (info toko & tim data):
 * 1–3 tangkai pakai plastik biasa (gratis), 4–15 = 1 lembar, 16–25 = 2 lembar,
 * lalu +1 lembar setiap tambahan 25 tangkai (26–50 = 3, 51–75 = 4, 76–100 = 5, ...).
 */
export function wrapSheets(stems: number) {
  if (stems <= 3) return 0
  if (stems <= 15) return 1
  if (stems <= 25) return 2
  return 2 + Math.ceil((stems - 25) / 25)
}

/** Ukuran buket bunga ditentukan dari total tangkai (pelanggan tidak memilih ukuran) */
export function bouquetSize(stems: number): CustomSize {
  if (stems <= 7) return 'KECIL'
  if (stems <= 15) return 'SEDANG'
  return 'BESAR'
}

/** Harga buket dibulatkan ke atas ke kelipatan ini: harga final admin harus kelipatan Rp 1.000 */
export const BUKET_PRICE_STEP = 1_000

/** Rincian harga buket bunga: bunga + pembungkus */
export function bouquetBreakdown(stems: StemChoice[]) {
  const count = totalStems(stems)
  const flowers = stems.reduce((sum, s) => sum + Math.max(0, s.pricePerStem) * Math.max(0, s.quantity), 0)
  const sheets = wrapSheets(count)
  const wrap = sheets * WRAP_SHEET_PRICE
  const price = Math.max(BUKET_MIN_PRICE, Math.ceil((flowers + wrap) / BUKET_PRICE_STEP) * BUKET_PRICE_STEP)
  return { stems: count, flowers, sheets, wrap, price }
}

/**
 * Harga pasti buket bunga: jumlah (tangkai × harga per tangkai) + pembungkus dari total tangkai,
 * dibulatkan ke atas ke Rp 1.000, minimal harga buket termurah toko. Dikembalikan sebagai rentang dengan min = max.
 */
export function bouquetPrice(stems: StemChoice[]): PriceRange {
  const { price } = bouquetBreakdown(stems)
  return { min: price, max: price }
}

/**
 * Harga satu rangkaian:
 * - buket bunga: harga pasti dari jumlah tangkai tiap bunga pilihan (bouquetPrice),
 * - buket uang: jasa rangkai + uang dari toko & bunga segar,
 * - jenis lain: tarif dasar (bunga pilihan diabaikan).
 */
export function estimateForItem(
  rate: Pick<CustomRateOption, 'basePrice' | 'maxFactor'>,
  kind: CustomKind,
  stems: StemChoice[],
  money: MoneyChoice = {},
): PriceRange {
  if (needsFlowerStep(kind)) return bouquetPrice(stems)
  if (kind !== 'BUKET_UANG') return estimateCustom(rate)
  const fromShop = money.moneySource === 'TOKO' ? moneyTotal(money) : 0
  return estimateCustom(rate, money.moneyWithFlowers ? [MONEY_FLOWER_ADDON] : [], fromShop)
}

/** Harga "mulai Rp X" pada pilihan ukuran (jenis selain buket bunga) */
export function startingPrice(rate: Pick<CustomRateOption, 'basePrice' | 'maxFactor'>) {
  return estimateCustom(rate).min
}

/**
 * Harga rangkaian sudah pasti sehingga pesanan bisa langsung dibayar tanpa menunggu harga dari admin:
 * buket bunga tanpa "bunga lain" (bunga di luar daftar harganya belum diketahui).
 */
export function hasFixedPrice(item: { kind: CustomKind; otherFlowers?: string | null }) {
  return needsFlowerStep(item.kind) && !item.otherFlowers?.trim()
}

/** Harga final di luar rentang perkiraan wajib disertai catatan admin */
export function isOutsideEstimate(price: number, range: PriceRange) {
  return price < range.min || price > range.max
}

/** Harga pasti (buket bunga) atau masih rentang perkiraan */
export function isExactPrice({ min, max }: PriceRange) {
  return min === max
}

/** "Rp 400.000 – Rp 550.000", atau "Rp 132.500" bila harganya pasti */
export function formatPriceRange({ min, max }: PriceRange) {
  return min === max ? formatRupiah(min) : `${formatRupiah(min)} – ${formatRupiah(max)}`
}

/** "Rp 400.000 – 550.000" (Rp sekali, untuk baris ringkasan) */
export function formatPriceRangeCompact({ min, max }: PriceRange) {
  return min === max ? formatRupiah(min) : `${formatRupiah(min)} – ${formatThousands(max)}`
}

/** Versi ringkas untuk ruang sempit: "Rp 400–550 rb" atau "Rp 1,1–1,5 jt" */
export function formatPriceRangeShort({ min, max }: PriceRange) {
  const juta = max >= 1_000_000
  const unit = juta ? 1_000_000 : 1_000
  const fmt = (v: number) => (v / unit).toLocaleString('id-ID', { maximumFractionDigits: juta ? 2 : min === max ? 1 : 0 })
  if (min === max) return `Rp ${fmt(min)} ${juta ? 'jt' : 'rb'}`
  return `Rp ${fmt(min)}–${fmt(max)} ${juta ? 'jt' : 'rb'}`
}
