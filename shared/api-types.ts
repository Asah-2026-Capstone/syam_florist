// Bentuk data respons API yang dipakai bersama oleh backend (Express) dan frontend (React).
import type { PriceRange } from './custom-estimate'
import type {
  AiRecommendationResult,
  Category,
  Occasion,
  Order,
  OrderDetail,
  OrderSource,
  OrderStatus,
  PaymentStatus,
  Product,
  Role,
  PublicReview,
  ShopSetting,
} from './types'

export type { AiRecommendationResult }

/** Format respons sukses dan gagal (PRD Bab 10) */
export type ApiSuccess<T> = { success: true; data: T }
export type ApiFailure = {
  success: false
  error: { code: string; message: string; fields?: Record<string, string> }
}

export interface ProductQuery {
  category?: Category
  occasion?: Occasion
  q?: string
}

/** Data toko yang boleh dilihat publik (footer, kontak, tombol WhatsApp) */
export type PublicSetting = Pick<ShopSetting, 'shopAddress' | 'openHours' | 'whatsappAdmin' | 'dpPercent'>

export interface OrderSummary {
  order: Order & { product: Pick<Product, 'slug' | 'name' | 'imageUrls'> | null }
  setting: ShopSetting
  /** DP dari harga barang (tanpa ongkir) */
  dpAmount: number
  /** Batas unggah bukti transfer yang masih berjalan; null bila tidak ada pembatalan otomatis */
  proofDeadline: string | null
  /** Jumlah perkiraan harga item custom; null untuk pesanan katalog atau data lama */
  estimate: PriceRange | null
  awaitingEstimate: boolean
  awaitingVerification: boolean
  proofs: { id: string; amount: number; transferAt: string; createdAt: string }[]
}

export interface OrderStatusResult extends OrderSummary {
  timeline: { label: string; createdAt: string; reason: string | null }[]
  /** Pesanan Selesai yang belum diulas */
  canReview: boolean
  reviewed: boolean
}

export interface ReviewsResponse {
  items: PublicReview[]
  average: number
  count: number
}

export interface AdminSession {
  id: string
  email: string
  name: string
  role: Role
}

/** Akun staf panel admin (halaman Kelola Staf, khusus Superadmin) */
export interface StaffAccount {
  id: string
  email: string
  name: string
  role: Role
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type AdminOrderRow = Order & {
  awaitingEstimate: boolean
  awaitingVerification: boolean
  waFailed: boolean
  /** Perkiraan total pesanan custom (katalog + perkiraan custom); null bila tidak ada */
  estimate: PriceRange | null
}

export interface AdminOrderFilters {
  paymentStatus?: PaymentStatus
  orderStatus?: OrderStatus
  source?: OrderSource
  awaitingVerification?: boolean
  dateField?: 'createdAt' | 'pickupDate'
  from?: string
  to?: string
  q?: string
  page?: number
  pageSize?: number
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export type AdminOrderDetail = OrderDetail & {
  awaitingEstimate: boolean
  awaitingVerification: boolean
  dpPercent: number
  estimate: PriceRange | null
}

export interface DashboardData {
  ordersToday: number
  /** Pesanan custom yang belum dikirimi harga final */
  awaitingPrice: number
  awaitingPayment: number
  revenueThisMonth: number
  awaitingVerification: number
  newOrders: number
  /** Pesanan Menunggu Harga, terlama dulu (maks. 10). Tampil paling atas di dashboard. */
  awaitingPriceOrders: AdminOrderRow[]
  recentOrders: AdminOrderRow[]
}

export type AdminProductRow = Product & { orderCount: number }
