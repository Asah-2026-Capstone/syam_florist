// Tipe data mengikuti skema Prisma di PRD Bab 10.
// Kolom DateTime dikirim API sebagai string ISO; pickupDate memakai format tanggal "YYYY-MM-DD" (WIB).

export const CATEGORIES = [
  'BUKET_MAWAR',
  'BUKET_LILI',
  'BUKET_MATAHARI',
  'BUKET_ROMANTIS',
  'BUKET_ULTAH',
  'BUKET_WISUDA',
  'BUKET_UANG',
  'BUNGA_MEJA',
  'KARANGAN_PAPAN',
  'STANDING_FLOWER',
  'DEKORASI_ACARA',
] as const
export type Category = (typeof CATEGORIES)[number]

export const OCCASIONS = ['WISUDA', 'SIDANG', 'PERNIKAHAN', 'ULANG_TAHUN', 'ANNIVERSARY', 'DUKA', 'GRAND_OPENING', 'UMUM'] as const
export type Occasion = (typeof OCCASIONS)[number]

export const ORDER_TYPES = ['PRODUK', 'CUSTOM'] as const
export type OrderType = (typeof ORDER_TYPES)[number]

export const FULFILLMENT_METHODS = ['AMBIL_TOKO', 'DIANTAR'] as const
export type FulfillmentMethod = (typeof FULFILLMENT_METHODS)[number]

export const PAYMENT_STATUSES = ['MENUNGGU_HARGA', 'MENUNGGU_PEMBAYARAN', 'DP', 'LUNAS'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

/** Status yang boleh dipilih admin lewat ubah status pembayaran atau transaksi manual.
 *  MENUNGGU_HARGA hanya diatur sistem: saat pesanan custom dibuat dan saat harga final dikirim. */
export const SETTABLE_PAYMENT_STATUSES = ['MENUNGGU_PEMBAYARAN', 'DP', 'LUNAS'] as const
export type SettablePaymentStatus = (typeof SETTABLE_PAYMENT_STATUSES)[number]

export const CANCEL_REASONS = ['WAKTU_HABIS', 'DIBATALKAN_ADMIN', 'HARGA_DITOLAK', 'BUNGA_TIDAK_TERSEDIA'] as const
export type CancelReason = (typeof CANCEL_REASONS)[number]

export const ORDER_STATUSES = ['MENUNGGU_KONFIRMASI', 'DIPROSES', 'SELESAI', 'DIBATALKAN'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_SOURCES = ['ONLINE', 'MANUAL'] as const
export type OrderSource = (typeof ORDER_SOURCES)[number]

export const PAYMENT_METHODS = ['TRANSFER', 'TUNAI', 'QRIS'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export type WaStatus = 'TERKIRIM' | 'GAGAL'

// Peran akun panel admin: Superadmin = seluruh akses Admin + mengelola akun staf
export const ROLES = ['SUPERADMIN', 'ADMIN'] as const
export type Role = (typeof ROLES)[number]

// ===== Pesanan custom (docs/SPEK-CUSTOM.md) =====

export const CUSTOM_KINDS = ['BUKET', 'BUKET_UANG', 'BUNGA_MEJA', 'PAPAN', 'STANDING'] as const
export type CustomKind = (typeof CUSTOM_KINDS)[number]

/** Hanya buket bunga yang memilih bunga & warna di langkah 2; jenis lain langsung ke langkah 3 */
export function needsFlowerStep(kind: CustomKind) {
  return kind === 'BUKET'
}

/** Jenis yang punya wrapping dan pita */
export function hasWrapping(kind: CustomKind) {
  return kind === 'BUKET' || kind === 'BUKET_UANG'
}

/** Sumber uang buket uang: dibawa pelanggan ke toko, atau disediakan toko (ditambahkan ke harga) */
export const MONEY_SOURCES = ['PELANGGAN', 'TOKO'] as const
export type MoneySource = (typeof MONEY_SOURCES)[number]

/** Pecahan uang yang bisa dirangkai */
export const MONEY_DENOMINATIONS = [2_000, 5_000, 10_000, 20_000, 50_000, 100_000] as const

export const MIN_MONEY_SHEETS = 5
export const MAX_MONEY_SHEETS = 200

export const CUSTOM_SIZES = ['KECIL', 'SEDANG', 'BESAR'] as const
export type CustomSize = (typeof CUSTOM_SIZES)[number]

export const WRAPPINGS = ['KERTAS_KREM', 'KERTAS_PUTIH', 'SESUAI_REFERENSI', 'TERSERAH_FLORIST'] as const
export type Wrapping = (typeof WRAPPINGS)[number]

/** Jumlah warna yang boleh dipilih untuk satu rangkaian custom */
export const MAX_CUSTOM_COLORS = 3

/** Jumlah rangkaian custom dalam satu pesanan */
export const MAX_CUSTOM_ITEMS = 3

export interface CustomFlowerOption {
  id: string
  name: string
  meaning: string
  illustrationKey: string | null
  /** Harga jual per tangkai (data toko) */
  pricePerStem: number
  /** Warna yang tersedia untuk bunga ini (id warna, urut sesuai tampilan) */
  colorIds: string[]
}

export interface CustomColorOption {
  id: string
  name: string
  hex: string
}

export interface CustomRateOption {
  kind: CustomKind
  size: CustomSize
  basePrice: number
  maxFactor: number
  hint: string
}

/** Respons GET /api/custom/options: hanya bunga & warna aktif, berurutan sesuai sortOrder */
export interface CustomOptions {
  flowers: CustomFlowerOption[]
  colors: CustomColorOption[]
  rates: CustomRateOption[]
}

export interface Product {
  id: string
  name: string
  slug: string
  category: Category
  occasions: Occasion[]
  price: number
  description: string
  imageUrls: string[]
  isAvailable: boolean
  isPublished: boolean
  soldCount: number
  createdAt: string
  updatedAt: string
}

export interface PaymentProof {
  id: string
  orderId: string
  imageUrl: string
  amount: number
  transferAt: string
  createdAt: string
}

export interface OrderStatusLog {
  id: string
  orderId: string
  fromValue: string
  toValue: string
  actor: string
  reason: string | null
  createdAt: string
}

export interface WhatsappLog {
  id: string
  orderId: string | null
  target: string
  message: string
  status: WaStatus
  attempt: number
  createdAt: string
}

/** Satu baris produk dalam pesanan multi-produk (harga dikunci saat pesanan dibuat) */
export interface OrderItem {
  id: string
  productId: string | null
  productNameSnapshot: string
  quantity: number
  unitPrice: number
}

export interface Order {
  id: string
  code: string
  type: OrderType
  source: OrderSource
  productId: string | null
  productNameSnapshot: string
  quantity: number
  unitPrice: number
  totalPrice: number
  amountPaid: number
  customBaseCategory: Category | null
  customFlowerType: string | null
  customColor: string | null
  customShape: string | null
  customNotes: string | null
  referenceText: string | null
  referenceImageUrls: string[]
  customerName: string
  customerPhone: string
  pickupDate: string
  pickupTime: string
  method: FulfillmentMethod
  deliveryAddress: string | null
  cardMessage: string | null
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  orderStatus: OrderStatus
  adminNote: string | null
  /** Ongkir pesanan diantar (diisi admin). totalPrice sudah termasuk ongkir. */
  shippingFee: number
  /** Waktu harga final pesanan custom dikirim ke pelanggan */
  priceSentAt: string | null
  /** Batas unggah bukti bayar; null bila tidak ada pembatalan otomatis */
  paymentDeadline: string | null
  cancelReason: CancelReason | null
  createdAt: string
  updatedAt: string
  /** Kosong untuk pesanan custom, transaksi manual, dan pesanan lama satu produk */
  items: OrderItem[]
  /** Rangkaian custom (pesanan custom v2). Pesanan custom lama memakai kolom custom* di atas. */
  customItems: CustomItem[]
}

export interface CustomItem {
  id: string
  kind: CustomKind
  size: CustomSize
  occasion: Occasion | null
  otherFlowers: string | null
  wrapping: Wrapping | null
  /** Nama warna pita (buket bunga & buket uang) */
  ribbonColor: string | null
  /** Khusus buket uang */
  moneyDenomination: number | null
  moneySheets: number | null
  moneySource: MoneySource | null
  moneyWithFlowers: boolean | null
  cardMessage: string | null
  floristNote: string | null
  /** 0 untuk data lama yang dibuat sebelum ada perkiraan harga */
  estimateMin: number
  estimateMax: number
  finalPrice: number | null
  /** Catatan admin untuk pelanggan saat harga final dikirim */
  adminNote: string | null
  /** Satu baris = satu bunga dengan satu warna; quantity = jumlah tangkainya. color null untuk pesanan lama. */
  flowers: { id: string; name: string; illustrationKey: string | null; quantity: number; color: { id: string; name: string; hex: string } | null }[]
  /** Berurutan: rank 1 = warna utama */
  colors: { id: string; name: string; hex: string; rank: number }[]
  photoUrls: string[]
}

export interface OrderDetail extends Order {
  product: Pick<Product, 'id' | 'name' | 'slug' | 'imageUrls'> | null
  paymentProofs: PaymentProof[]
  statusLogs: OrderStatusLog[]
  waLogs: WhatsappLog[]
}

export interface ShopSetting {
  bankName: string
  accountNo: string
  accountName: string
  dpPercent: number
  shopAddress: string
  openHours: string
  whatsappAdmin: string
}

export interface AiFlowerRecommendation {
  flowerName: string
  definition: string
  reason: string
  product: Product | null
  productReason: string | null
}

export interface AiRecommendationResult {
  intro: string
  items: AiFlowerRecommendation[]
  note: string
}

export const MIN_REVIEW_RATING = 1
export const MAX_REVIEW_RATING = 5

/** Ulasan yang tampil di beranda. Nama disingkat (misalnya "Nadia P.") demi privasi. */
export interface PublicReview {
  id: string
  name: string
  rating: number
  comment: string
  createdAt: string
}

export interface AdminReview {
  id: string
  customerName: string
  rating: number
  comment: string
  isPublished: boolean
  createdAt: string
  order: { id: string; code: string; productNameSnapshot: string } | null
}
