// Foto contoh per kategori, dipakai di beranda dan pemilih pesanan custom.
// Semua foto adalah foto asli toko. Kategori yang belum punya foto sendiri
// (Buket Lili, Buket Uang, Dekorasi Acara) sementara memakai foto terdekat.
import type { Category } from './types'

const img = (name: string) => `/images/products/${name}.jpg`

export const CATEGORY_MEDIA: Record<Category, { image: string; caption: string }> = {
  BUKET_MAWAR: { image: img('buket-mawar-merah-wisuda-elegan'), caption: 'Wisuda & ulang tahun' },
  BUKET_LILI: { image: img('buket-mawar-merah-wisuda-elegan'), caption: 'Sidang & hadiah' },
  BUKET_UANG: { image: img('buket-mawar-merah-wisuda-elegan'), caption: 'Pernikahan & kado' },
  KARANGAN_PAPAN: { image: img('papan-bunga-congratulations-grand-opening-biru'), caption: 'Ucapan selamat' },
  STANDING_FLOWER: { image: img('standing-flower-selamat-dan-sukses'), caption: 'Duka cita & peresmian' },
  DEKORASI_ACARA: { image: img('papan-bunga-wedding-bingkai-mawar-elegan'), caption: 'Akad & lamaran' },
}
