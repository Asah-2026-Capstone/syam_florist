// Perkiraan harga pesanan custom (docs/SPEK-CUSTOM.md, "Rumus perkiraan harga").
// Dipakai frontend untuk tampilan dan backend untuk menghitung ulang saat pesanan dibuat,
// sehingga angka yang dilihat pelanggan sama dengan yang tersimpan.
import { formatRupiah, formatThousands } from './format'
import { needsFlowerStep, type CustomKind, type CustomRateOption, type CustomSize, type MoneySource } from './types'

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
 * min = harga dasar + jumlah tambahan bunga premium + tambahan tetap
 * max = (harga dasar + tambahan bunga) × maxFactor + tambahan tetap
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

/** Perkiraan harga satu rangkaian: buket uang menambah uang dari toko & bunga segar, jenis lain dari bunga premium */
export function estimateForItem(
  rate: Pick<CustomRateOption, 'basePrice' | 'maxFactor'>,
  kind: CustomKind,
  surcharges: number[],
  money: MoneyChoice = {},
): PriceRange {
  if (kind !== 'BUKET_UANG') return estimateCustom(rate, needsFlowerStep(kind) ? surcharges : [])
  const fromShop = money.moneySource === 'TOKO' ? moneyTotal(money) : 0
  return estimateCustom(rate, money.moneyWithFlowers ? [MONEY_FLOWER_ADDON] : [], fromShop)
}

/** Harga "mulai Rp X" pada pilihan ukuran: perkiraan terendah tanpa bunga premium */
export function startingPrice(rate: Pick<CustomRateOption, 'basePrice' | 'maxFactor'>) {
  return estimateCustom(rate).min
}

/** Harga final di luar rentang perkiraan wajib disertai catatan admin */
export function isOutsideEstimate(price: number, range: PriceRange) {
  return price < range.min || price > range.max
}

/** "Rp 400.000 – Rp 550.000" */
export function formatPriceRange({ min, max }: PriceRange) {
  return `${formatRupiah(min)} – ${formatRupiah(max)}`
}

/** "Rp 400.000 – 550.000" (Rp sekali, untuk baris ringkasan) */
export function formatPriceRangeCompact({ min, max }: PriceRange) {
  return `${formatRupiah(min)} – ${formatThousands(max)}`
}

/** Versi ringkas untuk ruang sempit: "Rp 400–550 rb" atau "Rp 1,1–1,5 jt" */
export function formatPriceRangeShort({ min, max }: PriceRange) {
  const juta = max >= 1_000_000
  const unit = juta ? 1_000_000 : 1_000
  const fmt = (v: number) => (v / unit).toLocaleString('id-ID', { maximumFractionDigits: juta ? 2 : 0 })
  return `Rp ${fmt(min)}–${fmt(max)} ${juta ? 'jt' : 'rb'}`
}
