import { describe, expect, it } from 'vitest'
import {
  BUKET_MIN_PRICE,
  ESTIMATE_STEP,
  bouquetBreakdown,
  bouquetPrice,
  bouquetSize,
  estimateCustom,
  estimateForItem,
  findRate,
  formatPriceRange,
  formatPriceRangeCompact,
  formatPriceRangeShort,
  hasFixedPrice,
  isOutsideEstimate,
  startingPrice,
  totalStems,
  wrapSheets,
} from './custom-estimate'
import { checkPaymentTransition, countsAsRevenue, nextPaymentStatuses } from './order-rules'
import type { CustomRateOption } from './types'

const rate = (basePrice: number, maxFactor = 1.35) => ({ basePrice, maxFactor })

describe('perkiraan harga custom', () => {
  it('tarif dasar: min = harga dasar + tambahan, max = min × faktor', () => {
    expect(estimateCustom(rate(325_000))).toEqual({ min: 325_000, max: 450_000 })
    expect(estimateCustom(rate(325_000), [75_000, 50_000])).toEqual({ min: 450_000, max: 625_000 })
  })

  it('dibulatkan ke kelipatan 25 ribu: min ke bawah, max ke atas', () => {
    const r = estimateCustom(rate(310_000))
    expect(r.min).toBe(300_000)
    expect(r.max).toBe(425_000) // 310.000 × 1,35 = 418.500
    expect(r.min % ESTIMATE_STEP).toBe(0)
    expect(r.max % ESTIMATE_STEP).toBe(0)
  })

  it('max selalu di atas min, walau faktor tidak masuk akal', () => {
    expect(estimateCustom(rate(300_000, 1))).toEqual({ min: 300_000, max: 325_000 })
    expect(estimateCustom(rate(300_000, 0.5))).toEqual({ min: 300_000, max: 325_000 })
  })

  it('tambahan negatif diabaikan', () => {
    expect(estimateCustom(rate(300_000), [-100_000])).toEqual(estimateCustom(rate(300_000)))
  })

  it('harga "mulai" dan pencarian tarif', () => {
    const rates: CustomRateOption[] = [
      { kind: 'PAPAN', size: 'KECIL', basePrice: 600_000, maxFactor: 1.35, hint: '' },
      { kind: 'PAPAN', size: 'SEDANG', basePrice: 1_000_000, maxFactor: 1.35, hint: '' },
    ]
    expect(startingPrice(findRate(rates, 'PAPAN', 'KECIL')!)).toBe(600_000)
    expect(findRate(rates, 'PAPAN', 'BESAR')).toBeUndefined()
  })

  it('harga final di luar rentang', () => {
    const range = { min: 400_000, max: 550_000 }
    expect(isOutsideEstimate(400_000, range)).toBe(false)
    expect(isOutsideEstimate(550_000, range)).toBe(false)
    expect(isOutsideEstimate(375_000, range)).toBe(true)
    expect(isOutsideEstimate(600_000, range)).toBe(true)
  })

  it('format rentang', () => {
    expect(formatPriceRange({ min: 400_000, max: 550_000 })).toBe('Rp 400.000 – Rp 550.000')
    expect(formatPriceRangeCompact({ min: 650_000, max: 1_050_000 })).toBe('Rp 650.000 – 1.050.000')
    expect(formatPriceRangeShort({ min: 400_000, max: 550_000 })).toBe('Rp 400–550 rb')
    expect(formatPriceRangeShort({ min: 1_150_000, max: 1_575_000 })).toBe('Rp 1,15–1,58 jt')
  })

  it('format harga pasti (min = max)', () => {
    expect(formatPriceRange({ min: 132_500, max: 132_500 })).toBe('Rp 132.500')
    expect(formatPriceRangeCompact({ min: 132_500, max: 132_500 })).toBe('Rp 132.500')
    expect(formatPriceRangeShort({ min: 132_500, max: 132_500 })).toBe('Rp 132,5 rb')
  })
})

describe('harga buket bunga per tangkai', () => {
  it('pembungkus dari total tangkai', () => {
    // 1–3 plastik biasa (gratis), 4–15 = 1 lembar, 16–25 = 2, lalu +1 per 25 tangkai
    expect([1, 3, 4, 15, 16, 25, 26, 50, 51, 100, 500].map(wrapSheets)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 21])
  })

  it('ukuran buket mengikuti total tangkai', () => {
    expect([1, 7, 8, 15, 16, 100].map(bouquetSize)).toEqual(['KECIL', 'KECIL', 'SEDANG', 'SEDANG', 'BESAR', 'BESAR'])
  })

  it('harga pasti: jumlah (tangkai × harga per tangkai) + pembungkus, dibulatkan ke atas Rp 1.000', () => {
    // 5 mawar + 3 aster = 8 tangkai → 1 lembar: 100.000 + 22.500 + 10.000 = 132.500 → 133.000
    const stems = [
      { pricePerStem: 20_000, quantity: 5 },
      { pricePerStem: 7_500, quantity: 3 },
    ]
    expect(bouquetPrice(stems)).toEqual({ min: 133_000, max: 133_000 })
    expect(totalStems(stems)).toBe(8)
    expect(bouquetBreakdown(stems)).toEqual({ stems: 8, flowers: 122_500, sheets: 1, wrap: 10_000, price: 133_000 })
    // 20 mawar → 2 lembar: 400.000 + 20.000
    expect(bouquetPrice([{ pricePerStem: 20_000, quantity: 20 }]).min).toBe(420_000)
    // Lily memang mahal: 3 tangkai pakai plastik biasa → 450.000
    expect(bouquetPrice([{ pricePerStem: 150_000, quantity: 3 }]).min).toBe(450_000)
    // Tidak di bawah harga buket termurah toko
    expect(bouquetPrice([{ pricePerStem: 7_500, quantity: 2 }]).min).toBe(BUKET_MIN_PRICE)
  })

  it('jenis lain mengabaikan bunga pilihan', () => {
    expect(estimateForItem(rate(600_000), 'PAPAN', [{ pricePerStem: 150_000, quantity: 5 }])).toEqual(estimateCustom(rate(600_000)))
    expect(estimateForItem(rate(10_000), 'BUKET', [{ pricePerStem: 20_000, quantity: 6 }])).toEqual({ min: 130_000, max: 130_000 })
  })

  it('harga pasti hanya buket bunga tanpa bunga lain', () => {
    expect(hasFixedPrice({ kind: 'BUKET' })).toBe(true)
    expect(hasFixedPrice({ kind: 'BUKET', otherFlowers: '  ' })).toBe(true)
    expect(hasFixedPrice({ kind: 'BUKET', otherFlowers: 'eucalyptus' })).toBe(false)
    expect(hasFixedPrice({ kind: 'PAPAN' })).toBe(false)
  })
})

describe('status Menunggu Harga', () => {
  const base = { orderStatus: 'MENUNGGU_KONFIRMASI' as const, type: 'CUSTOM' as const, totalPrice: 0 }

  it('tidak bisa diubah lewat ubah status pembayaran biasa', () => {
    expect(checkPaymentTransition({ ...base, paymentStatus: 'MENUNGGU_HARGA' }, 'DP').allowed).toBe(false)
    expect(checkPaymentTransition({ ...base, paymentStatus: 'MENUNGGU_HARGA' }, 'MENUNGGU_PEMBAYARAN').allowed).toBe(false)
    expect(nextPaymentStatuses('MENUNGGU_HARGA')).toEqual([])
  })

  it('tidak bisa dimasuki kembali', () => {
    const priced = { ...base, totalPrice: 400_000 }
    expect(checkPaymentTransition({ ...priced, paymentStatus: 'MENUNGGU_PEMBAYARAN' }, 'MENUNGGU_HARGA').allowed).toBe(false)
    expect(checkPaymentTransition({ ...priced, paymentStatus: 'DP' }, 'MENUNGGU_HARGA').allowed).toBe(false)
  })

  it('bukan pendapatan', () => {
    expect(countsAsRevenue({ paymentStatus: 'MENUNGGU_HARGA', orderStatus: 'MENUNGGU_KONFIRMASI' })).toBe(false)
  })
})

describe('perkiraan buket uang', () => {
  const rate = { basePrice: 150_000, maxFactor: 1.35 }

  it('uang dari pelanggan: hanya jasa rangkai', () => {
    expect(estimateForItem(rate, 'BUKET_UANG', [], { moneyDenomination: 10_000, moneySheets: 50, moneySource: 'PELANGGAN' })).toEqual({ min: 150_000, max: 225_000 })
  })

  it('uang dari toko ditambahkan tanpa dikali faktor, bunga segar menambah biaya', () => {
    expect(estimateForItem(rate, 'BUKET_UANG', [], { moneyDenomination: 10_000, moneySheets: 50, moneySource: 'TOKO', moneyWithFlowers: true })).toEqual({
      min: 700_000,
      max: 775_000,
    })
  })

})
