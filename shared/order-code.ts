// Kode pesanan JENIS-YYMMDD-XXXX, contoh BKT-261128-K7P2.
// JENIS menunjukkan isi pesanan; XXXX acak tanpa karakter membingungkan (0, O, 1, I, L).
// Bagian acak wajib ada: halaman pembayaran & unggah bukti cukup dibuka dengan kode pesanan,
// jadi kode tidak boleh berurutan atau mudah ditebak.
// Pesanan lama tetap memakai awalan SF agar tautan yang sudah dikirim ke pelanggan tetap berlaku.
import { todayWib } from './dates'
import type { Category } from './types'

export const ORDER_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export const ORDER_CODE_PREFIX_LABEL = {
  BKT: 'Buket',
  PPN: 'Karangan bunga papan',
  STF: 'Standing flower',
  BMJ: 'Bunga meja',
  DKR: 'Dekorasi acara',
  CST: 'Rangkaian custom',
  CMP: 'Campuran (beberapa jenis)',
  SF: 'Umum / pesanan lama',
} as const

export type OrderCodePrefix = keyof typeof ORDER_CODE_PREFIX_LABEL

export const ORDER_CODE_PATTERN = /^(BKT|PPN|STF|BMJ|DKR|CST|CMP|SF)-\d{6}-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}$/

function categoryPrefix(category: Category): OrderCodePrefix {
  if (category.startsWith('BUKET_')) return 'BKT'
  switch (category) {
    case 'KARANGAN_PAPAN':
      return 'PPN'
    case 'STANDING_FLOWER':
      return 'STF'
    case 'BUNGA_MEJA':
      return 'BMJ'
    case 'DEKORASI_ACARA':
      return 'DKR'
    default:
      return 'SF'
  }
}

/**
 * Awalan kode dari isi pesanan:
 * hanya custom → CST; custom + katalog atau katalog berbeda jenis → CMP; satu jenis katalog → jenisnya;
 * tanpa produk katalog (mis. transaksi manual dengan nama produk bebas) → SF.
 */
export function orderCodePrefix(categories: readonly Category[], hasCustom = false): OrderCodePrefix {
  if (hasCustom) return categories.length > 0 ? 'CMP' : 'CST'
  const kinds = new Set(categories.map(categoryPrefix))
  if (kinds.size === 0) return 'SF'
  return kinds.size > 1 ? 'CMP' : [...kinds][0]
}

export function generateOrderCode(prefix: OrderCodePrefix = 'SF', now: Date = new Date(), random: () => number = Math.random) {
  const ymd = todayWib(now).replace(/-/g, '').slice(2)
  let suffix = ''
  for (let i = 0; i < 4; i++) {
    suffix += ORDER_CODE_ALPHABET[Math.floor(random() * ORDER_CODE_ALPHABET.length)]
  }
  return `${prefix}-${ymd}-${suffix}`
}

export function normalizeOrderCode(input: string) {
  return input.trim().toUpperCase()
}
