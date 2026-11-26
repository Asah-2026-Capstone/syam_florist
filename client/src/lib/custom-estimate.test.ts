import { describe, expect, it } from 'vitest'
import {
  ESTIMATE_STEP,
  estimateCustom,
  estimateForItem,
  findRate,
  formatPriceRange,
  formatPriceRangeCompact,
  formatPriceRangeShort,
  isOutsideEstimate,
  startingPrice,
} from './custom-estimate'
import { checkPaymentTransition, countsAsRevenue, nextPaymentStatuses } from './order-rules'
import type { CustomRateOption } from './types'

const rate = (basePrice: number, maxFactor = 1.35) => ({ basePrice, maxFactor })

describe('perkiraan harga custom', () => {
  it('min = harga dasar + tambahan bunga, max = min × faktor', () => {
    expect(estimateCustom(rate(325_000))).toEqual({ min: 325_000, max: 450_000 })
    // Anggrek (+75rb) dan hortensia (+50rb)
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
      { kind: 'BUKET', size: 'KECIL', basePrice: 200_000, maxFactor: 1.35, hint: '' },
      { kind: 'BUKET', size: 'SEDANG', basePrice: 325_000, maxFactor: 1.35, hint: '' },
    ]
    expect(startingPrice(findRate(rates, 'BUKET', 'SEDANG')!)).toBe(325_000)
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

  it('jenis selain buket bunga mengabaikan tambahan bunga premium', () => {
    expect(estimateForItem({ basePrice: 650_000, maxFactor: 1.35 }, 'PAPAN', [75_000])).toEqual(estimateCustom({ basePrice: 650_000, maxFactor: 1.35 }))
  })
})
