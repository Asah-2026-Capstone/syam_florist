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

export const OCCASIONS = [
  'WISUDA',
  'SIDANG',
  'PERNIKAHAN',
  'ULANG_TAHUN',
  'DUKA',
  'GRAND_OPENING',
  'UMUM',
] as const
export type Occasion = (typeof OCCASIONS)[number]

export const ORDER_TYPES = ['PRODUK', 'CUSTOM'] as const
export type OrderType = (typeof ORDER_TYPES)[number]

export const FULFILLMENT_METHODS = ['AMBIL_TOKO', 'DIANTAR'] as const
export type FulfillmentMethod = (typeof FULFILLMENT_METHODS)[number]

export const PAYMENT_STATUSES = ['MENUNGGU_PEMBAYARAN', 'DP', 'LUNAS'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const ORDER_STATUSES = ['MENUNGGU_KONFIRMASI', 'DIPROSES', 'SELESAI', 'DIBATALKAN'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_SOURCES = ['ONLINE', 'MANUAL'] as const
export type OrderSource = (typeof ORDER_SOURCES)[number]

export const PAYMENT_METHODS = ['TRANSFER', 'TUNAI', 'QRIS'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export type WaStatus = 'TERKIRIM' | 'GAGAL'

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
  createdAt: string
  updatedAt: string
  /** Kosong untuk pesanan custom, transaksi manual, dan pesanan lama satu produk */
  items: OrderItem[]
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
