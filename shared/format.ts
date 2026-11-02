// Format Rupiah, tanggal, dan jam dalam zona Asia/Jakarta (WIB).

export const TIME_ZONE = 'Asia/Jakarta'

const rupiahFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

/** 350000 -> "Rp 350.000" */
export function formatRupiah(value: number) {
  return `Rp ${rupiahFormatter.format(Math.round(value))}`
}

/** 350000 -> "350.000" (untuk input Rupiah) */
export function formatThousands(value: number) {
  return rupiahFormatter.format(Math.round(value))
}

/** "350.000" -> 350000 */
export function parseThousands(text: string) {
  const digits = text.replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

function toDate(value: string | Date) {
  if (value instanceof Date) return value
  // "YYYY-MM-DD" dibaca sebagai tengah hari WIB agar tidak bergeser hari
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T12:00:00+07:00`)
  return new Date(value)
}

/** "Jumat, 12 Jun 2026" */
export function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: TIME_ZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(toDate(value))
}

/** "12 Jun 2026" */
export function formatDateShort(value: string | Date) {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(toDate(value))
}

/** "12 Jun 2026 · 10.30 WIB" */
export function formatDateTime(value: string | Date) {
  const d = toDate(value)
  const time = new Intl.DateTimeFormat('id-ID', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(d)
    .replace(':', '.')
  return `${formatDateShort(d)} · ${time} WIB`
}

/** "10.30" -> "10.30 WIB" */
export function formatTime(slot: string) {
  return `${slot} WIB`
}

/** "6281234567890" -> "0812 3456 7890" */
export function formatPhone(normalized: string) {
  const local = normalized.startsWith('62') ? `0${normalized.slice(2)}` : normalized
  return local.replace(/(\d{4})(?=\d)/g, '$1 ').trim()
}
