// Aturan tanggal & slot jam pemesanan (PRD Bab 6 C). Semua dihitung dalam WIB.
import { TIME_ZONE } from './format'

export const MIN_DAYS_PRODUCT = 1
export const MIN_DAYS_CUSTOM = 2
export const MAX_DAYS_AHEAD = 60

/** Tanggal hari ini (WIB) dalam format YYYY-MM-DD */
export function todayWib(now: Date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** Tambah n hari ke tanggal YYYY-MM-DD */
export function addDays(date: string, days: number) {
  const [y, m, d] = date.split('-').map(Number)
  const result = new Date(Date.UTC(y, m - 1, d + days))
  return result.toISOString().slice(0, 10)
}

/** Selisih hari kalender antara dua tanggal YYYY-MM-DD (b - a) */
export function diffDays(a: string, b: string) {
  const toUtc = (s: string) => {
    const [y, m, d] = s.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000)
}

/** Konversi waktu (ISO/Date) ke tanggal WIB YYYY-MM-DD */
export function toWibDate(value: string | Date) {
  return todayWib(value instanceof Date ? value : new Date(value))
}

export function pickupDateBounds(type: 'PRODUK' | 'CUSTOM', now: Date = new Date()) {
  const today = todayWib(now)
  return {
    min: addDays(today, type === 'CUSTOM' ? MIN_DAYS_CUSTOM : MIN_DAYS_PRODUCT),
    max: addDays(today, MAX_DAYS_AHEAD),
  }
}

/** Slot 08.00 sampai 20.00, interval 30 menit (25 slot) */
export const TIME_SLOTS: string[] = Array.from({ length: 25 }, (_, i) => {
  const minutes = 8 * 60 + i * 30
  const h = String(Math.floor(minutes / 60)).padStart(2, '0')
  const m = String(minutes % 60).padStart(2, '0')
  return `${h}.${m}`
})

export function isValidTimeSlot(slot: string) {
  return TIME_SLOTS.includes(slot)
}

/** Minggu toko buka lebih singkat: 09.00 sampai 17.00 */
export const SUNDAY_HOURS = { open: '09.00', close: '17.00' }

/** Hari dalam minggu dari tanggal YYYY-MM-DD (0 = Minggu) */
export function dayOfWeek(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

/** Jam buka-tutup untuk tanggal tertentu; tanpa tanggal memakai jam hari biasa */
export function openHoursFor(date?: string) {
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date) && dayOfWeek(date) === 0) return SUNDAY_HOURS
  return { open: TIME_SLOTS[0], close: TIME_SLOTS[TIME_SLOTS.length - 1] }
}

/** Slot jam yang tersedia pada tanggal ambil/kirim tertentu */
export function timeSlotsFor(date?: string) {
  const { open, close } = openHoursFor(date)
  return TIME_SLOTS.filter((s) => s >= open && s <= close)
}
