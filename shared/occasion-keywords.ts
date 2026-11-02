// Kata kunci acara dalam pertanyaan pelanggan. Dipakai frontend untuk menampilkan produk cadangan saat AI gagal.
import type { Occasion } from './types'

export const OCCASION_KEYWORDS: [Occasion, RegExp][] = [
  ['WISUDA', /wisuda|lulus|kelulusan|toga|sarjana/],
  ['SIDANG', /sidang|skripsi|tesis|seminar|ujian/],
  ['PERNIKAHAN', /nikah|pernikahan|pengantin|akad|resepsi|lamaran|tunangan|anniversary|hari jadi/],
  ['ULANG_TAHUN', /ulang tahun|ultah|birthday|ulta/],
  ['DUKA', /duka|meninggal|wafat|belasungkawa|takziah|pemakaman|berpulang/],
  ['GRAND_OPENING', /grand opening|pembukaan|peresmian|buka toko|usaha baru|launching|kantor baru/],
]

export function detectOccasion(text: string): Occasion | undefined {
  const lower = text.toLowerCase()
  return OCCASION_KEYWORDS.find(([, re]) => re.test(lower))?.[0]
}
