// Data awal pilihan pesanan custom (docs/SPEK-CUSTOM.md).
// Bunga & harga per tangkai dari data toko (product catalog tim data). Buket bunga dihitung per tangkai
// (shared/custom-estimate.ts); basePrice buket = pembungkus Rp 10.000 per lembar.
// Seed hanya membuat data yang belum ada, sehingga perubahan admin di database tidak tertimpa.
import type { CustomKind, CustomSize, PrismaClient } from '@prisma/client'

export const SEED_FLOWERS = [
  { id: 'flw_mawar', name: 'Mawar', meaning: 'Cinta & apresiasi', illustrationKey: 'mawar', pricePerStem: 20_000, colorIds: ['clr_merah', 'clr_putih', 'clr_merah_muda', 'clr_magenta'] },
  { id: 'flw_lili', name: 'Lily', meaning: 'Ketulusan', illustrationKey: 'lili', pricePerStem: 150_000, colorIds: ['clr_putih', 'clr_merah_muda', 'clr_ungu'] },
  { id: 'flw_matahari', name: 'Matahari', meaning: 'Semangat', illustrationKey: 'matahari', pricePerStem: 30_000, colorIds: ['clr_kuning'] },
  { id: 'flw_tulip', name: 'Tulip', meaning: 'Kebahagiaan', illustrationKey: 'tulip', pricePerStem: 15_000, colorIds: ['clr_merah', 'clr_merah_muda', 'clr_putih', 'clr_kuning'] },
  { id: 'flw_aster', name: 'Aster', meaning: 'Kesetiaan', illustrationKey: 'krisan', pricePerStem: 7_500, colorIds: ['clr_putih', 'clr_merah_muda', 'clr_ungu', 'clr_biru', 'clr_kuning'] },
  { id: 'flw_pikok', name: 'Pikok', meaning: 'Pemanis buket', illustrationKey: 'babybreath', pricePerStem: 7_500, colorIds: ['clr_putih', 'clr_ungu'] },
  { id: 'flw_calimero', name: 'Calimero', meaning: 'Keceriaan', illustrationKey: 'krisan', pricePerStem: 7_500, colorIds: ['clr_kuning', 'clr_ungu'] },
  { id: 'flw_ruskus', name: 'Daun Ruskus', meaning: 'Daun pelengkap', illustrationKey: 'daun', pricePerStem: 7_500, colorIds: ['clr_hijau'] },
  { id: 'flw_sridago', name: 'Daun Sridago', meaning: 'Daun pelengkap', illustrationKey: 'daun', pricePerStem: 7_500, colorIds: ['clr_hijau'] },
]

export const SEED_COLORS = [
  { id: 'clr_merah', name: 'Merah', hex: '#B3263A' },
  { id: 'clr_merah_muda', name: 'Merah muda', hex: '#E58FA4' },
  { id: 'clr_magenta', name: 'Magenta', hex: '#B0306A' },
  { id: 'clr_peach', name: 'Peach', hex: '#F2B38F' },
  { id: 'clr_putih', name: 'Putih', hex: '#FFFDF8' },
  { id: 'clr_kuning', name: 'Kuning', hex: '#F2C744' },
  { id: 'clr_ungu', name: 'Ungu', hex: '#8B5FA8' },
  { id: 'clr_biru', name: 'Biru', hex: '#7F9BD6' },
  { id: 'clr_krem', name: 'Krem', hex: '#EED9B4' },
  { id: 'clr_hijau', name: 'Hijau', hex: '#7FA36B' },
]

const STEMS: Record<CustomSize, string> = {
  KECIL: '±5–7 tangkai',
  SEDANG: '±10–15 tangkai',
  BESAR: '±20–25 tangkai',
}

export const SEED_RATES: {
  kind: CustomKind
  size: CustomSize
  basePrice: number
  hint: string
}[] = [
  { kind: 'BUKET', size: 'KECIL', basePrice: 10_000, hint: STEMS.KECIL },
  { kind: 'BUKET', size: 'SEDANG', basePrice: 20_000, hint: STEMS.SEDANG },
  { kind: 'BUKET', size: 'BESAR', basePrice: 30_000, hint: STEMS.BESAR },
  // Buket uang: tarif jasa rangkai saja. Uang yang disediakan toko ditambahkan terpisah (shared/custom-estimate.ts).
  {
    kind: 'BUKET_UANG',
    size: 'KECIL',
    basePrice: 50_000,
    hint: '±10–20 lembar',
  },
  {
    kind: 'BUKET_UANG',
    size: 'SEDANG',
    basePrice: 75_000,
    hint: '±25–50 lembar',
  },
  {
    kind: 'BUKET_UANG',
    size: 'BESAR',
    basePrice: 125_000,
    hint: '±60–100 lembar',
  },
  { kind: 'BUNGA_MEJA', size: 'KECIL', basePrice: 250_000, hint: STEMS.KECIL },
  {
    kind: 'BUNGA_MEJA',
    size: 'SEDANG',
    basePrice: 350_000,
    hint: STEMS.SEDANG,
  },
  { kind: 'BUNGA_MEJA', size: 'BESAR', basePrice: 500_000, hint: STEMS.BESAR },
  { kind: 'PAPAN', size: 'KECIL', basePrice: 600_000, hint: '±80 × 120 cm' },
  { kind: 'PAPAN', size: 'SEDANG', basePrice: 1_000_000, hint: '±120 × 180 cm' },
  { kind: 'PAPAN', size: 'BESAR', basePrice: 1_500_000, hint: '±150 × 220 cm' },
  {
    kind: 'STANDING',
    size: 'KECIL',
    basePrice: 500_000,
    hint: 'Tinggi ±120 cm',
  },
  {
    kind: 'STANDING',
    size: 'SEDANG',
    basePrice: 650_000,
    hint: 'Tinggi ±150 cm',
  },
  {
    kind: 'STANDING',
    size: 'BESAR',
    basePrice: 850_000,
    hint: 'Tinggi ±180 cm',
  },
]

export const SEED_MAX_FACTOR = 1.35

export async function seedCustomOptions(prisma: PrismaClient) {
  for (const [i, f] of SEED_FLOWERS.entries()) {
    await prisma.flower.upsert({
      where: { id: f.id },
      update: {},
      create: { ...f, sortOrder: i },
    })
  }
  for (const [i, c] of SEED_COLORS.entries()) {
    await prisma.color.upsert({
      where: { id: c.id },
      update: {},
      create: { ...c, sortOrder: i },
    })
  }
  for (const r of SEED_RATES) {
    await prisma.customRate.upsert({
      where: { kind_size: { kind: r.kind, size: r.size } },
      update: {},
      create: { ...r, maxFactor: SEED_MAX_FACTOR },
    })
  }
}
