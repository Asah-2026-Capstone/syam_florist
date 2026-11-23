// Foto contoh per kategori, dipakai di beranda dan pemilih pesanan custom.
import { unsplash } from './images'
import type { Category } from './types'

export const CATEGORY_MEDIA: Record<Category, { image: string; caption: string }> = {
  // Foto asli toko (sama dengan produk Buket Mawar Merah Wisuda Elegan)
  BUKET_MAWAR: { image: '/images/products/buket-mawar-merah-wisuda-elegan.jpg', caption: 'Wisuda & ulang tahun' },
  BUKET_LILI: { image: unsplash('1523694576729-dc99e9c0f9b4'), caption: 'Sidang & hadiah' },
  BUKET_UANG: { image: unsplash('1567696153798-9111f9cd3d0d'), caption: 'Pernikahan & kado' },
  KARANGAN_PAPAN: { image: unsplash('1455659817273-f96807779a8a'), caption: 'Ucapan selamat' },
  STANDING_FLOWER: { image: unsplash('1530092285049-1c42085fd395'), caption: 'Duka cita & peresmian' },
  DEKORASI_ACARA: { image: unsplash('1519225421980-715cb0215aed'), caption: 'Akad & lamaran' },
}
