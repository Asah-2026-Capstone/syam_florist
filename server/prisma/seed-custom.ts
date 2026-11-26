// Data awal pilihan pesanan custom (docs/SPEK-CUSTOM.md).
// Tarif dan tambahan harga masih SEMENTARA, menunggu angka dari pemilik toko.
// Seed hanya membuat data yang belum ada, sehingga perubahan admin di database tidak tertimpa.
import type { CustomKind, CustomSize, PrismaClient } from '@prisma/client'

export const SEED_FLOWERS = [
  {
    id: 'flw_mawar',
    name: 'Mawar',
    meaning: 'Cinta & apresiasi',
    illustrationKey: 'mawar',
    surcharge: 0,
  },
  {
    id: 'flw_lili',
    name: 'Lili',
    meaning: 'Ketulusan',
    illustrationKey: 'lili',
    surcharge: 25_000,
  },
  {
    id: 'flw_tulip',
    name: 'Tulip',
    meaning: 'Kebahagiaan',
    illustrationKey: 'tulip',
    surcharge: 50_000,
  },
  {
    id: 'flw_matahari',
    name: 'Matahari',
    meaning: 'Semangat',
    illustrationKey: 'matahari',
    surcharge: 0,
  },
  {
    id: 'flw_krisan',
    name: 'Krisan',
    meaning: 'Doa & harapan',
    illustrationKey: 'krisan',
    surcharge: 0,
  },
  {
    id: 'flw_anggrek',
    name: 'Anggrek',
    meaning: 'Keanggunan',
    illustrationKey: 'anggrek',
    surcharge: 75_000,
  },
  {
    id: 'flw_babybreath',
    name: "Baby's breath",
    meaning: 'Pemanis buket',
    illustrationKey: 'babybreath',
    surcharge: 0,
  },
  {
    id: 'flw_hortensia',
    name: 'Hortensia',
    meaning: 'Rasa syukur',
    illustrationKey: 'hortensia',
    surcharge: 50_000,
  },
]

export const SEED_COLORS = [
  { id: 'clr_merah', name: 'Merah', hex: '#B3263A' },
  { id: 'clr_merah_muda', name: 'Merah muda', hex: '#E58FA4' },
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
  { kind: 'BUKET', size: 'KECIL', basePrice: 200_000, hint: STEMS.KECIL },
  { kind: 'BUKET', size: 'SEDANG', basePrice: 325_000, hint: STEMS.SEDANG },
  { kind: 'BUKET', size: 'BESAR', basePrice: 550_000, hint: STEMS.BESAR },
  // Buket uang: tarif jasa rangkai saja. Uang yang disediakan toko ditambahkan terpisah (shared/custom-estimate.ts).
  {
    kind: 'BUKET_UANG',
    size: 'KECIL',
    basePrice: 100_000,
    hint: '±10–20 lembar',
  },
  {
    kind: 'BUKET_UANG',
    size: 'SEDANG',
    basePrice: 150_000,
    hint: '±25–50 lembar',
  },
  {
    kind: 'BUKET_UANG',
    size: 'BESAR',
    basePrice: 250_000,
    hint: '±60–100 lembar',
  },
  { kind: 'BUNGA_MEJA', size: 'KECIL', basePrice: 350_000, hint: STEMS.KECIL },
  {
    kind: 'BUNGA_MEJA',
    size: 'SEDANG',
    basePrice: 500_000,
    hint: STEMS.SEDANG,
  },
  { kind: 'BUNGA_MEJA', size: 'BESAR', basePrice: 750_000, hint: STEMS.BESAR },
  { kind: 'PAPAN', size: 'KECIL', basePrice: 650_000, hint: '±80 × 120 cm' },
  { kind: 'PAPAN', size: 'SEDANG', basePrice: 850_000, hint: '±120 × 180 cm' },
  { kind: 'PAPAN', size: 'BESAR', basePrice: 1_100_000, hint: '±150 × 220 cm' },
  {
    kind: 'STANDING',
    size: 'KECIL',
    basePrice: 900_000,
    hint: 'Tinggi ±120 cm',
  },
  {
    kind: 'STANDING',
    size: 'SEDANG',
    basePrice: 1_150_000,
    hint: 'Tinggi ±150 cm',
  },
  {
    kind: 'STANDING',
    size: 'BESAR',
    basePrice: 1_500_000,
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
