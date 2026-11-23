// Foto contoh per kategori, dipakai di beranda dan pemilih pesanan custom.
// Semua foto adalah foto asli toko. Dekorasi Acara belum punya foto sendiri,
// jadi sementara memakai foto terdekat.
import type { Category } from './types'

const img = (name: string) => `/images/products/${name}.jpg`

export const CATEGORY_MEDIA: Record<Category, { image: string; caption: string }> = {
  BUKET_MAWAR: { image: img('buket-mawar-merah-wisuda-elegan'), caption: 'Wisuda & ulang tahun' },
  BUKET_LILI: { image: img('buket-lily-pink-mewah'), caption: 'Sidang & hadiah' },
  BUKET_MATAHARI: { image: img('buket-bunga-matahari-satin-cokelat'), caption: 'Ceria & penuh semangat' },
  BUKET_ROMANTIS: { image: img('buket-romantis-hati-mawar-merah'), caption: 'Anniversary & lamaran' },
  BUKET_ULTAH: { image: img('buket-ulang-tahun-mawar-fuchsia-dan-lily'), caption: 'Kado ulang tahun' },
  BUKET_WISUDA: { image: img('buket-wisuda-boneka-toga-dan-mawar-merah'), caption: 'Wisuda & sidang' },
  BUKET_UANG: { image: img('buket-uang-mawar-rupiah-lipat'), caption: 'Pernikahan & kado' },
  BUNGA_MEJA: { image: img('bunga-meja-mawar-pink-dan-lily-duka-cita'), caption: 'Duka cita & meja tamu' },
  KARANGAN_PAPAN: { image: img('papan-bunga-congratulations-grand-opening-biru'), caption: 'Ucapan selamat' },
  STANDING_FLOWER: { image: img('standing-flower-selamat-dan-sukses'), caption: 'Duka cita & peresmian' },
  DEKORASI_ACARA: { image: img('papan-bunga-wedding-bingkai-mawar-elegan'), caption: 'Akad & lamaran' },
}
