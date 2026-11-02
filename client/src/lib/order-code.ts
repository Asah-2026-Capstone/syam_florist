// Kode pesanan SF-YYMMDD-XXXX. XXXX tanpa karakter membingungkan (0, O, 1, I, L).
import { todayWib } from './dates'

export const ORDER_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const ORDER_CODE_PATTERN = /^SF-\d{6}-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}$/

export function generateOrderCode(now: Date = new Date(), random: () => number = Math.random) {
  const ymd = todayWib(now).replace(/-/g, '').slice(2)
  let suffix = ''
  for (let i = 0; i < 4; i++) {
    suffix += ORDER_CODE_ALPHABET[Math.floor(random() * ORDER_CODE_ALPHABET.length)]
  }
  return `SF-${ymd}-${suffix}`
}

export function normalizeOrderCode(input: string) {
  return input.trim().toUpperCase()
}
