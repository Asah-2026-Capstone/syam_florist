// API admin (/api/admin/*, sesi JWT di cookie httpOnly).
import type {
  AdminOrderDetail,
  AdminOrderFilters,
  AdminOrderRow,
  AdminProductRow,
  AdminSession,
  DashboardData,
  Paginated,
  StaffAccount,
} from '@shared/api-types'
import type { Granularity, ReportSummary } from '../reports'
import type { AdminReview, CancelReason, Category, OrderStatus, PaymentStatus, Product, Role } from '../types'
import type { LoginValues, ManualTransactionValues, ProductFormValues, StaffCreateValues } from '../validation'
import { request } from './http'

export type { AdminOrderDetail, AdminOrderFilters, AdminOrderRow, StaffAccount }

// ===== Autentikasi =====
export const login = (values: LoginValues) => request<AdminSession>('/admin/auth/login', { json: values })
export const logout = () => request<{ ok: true }>('/admin/auth/logout', { method: 'POST' })
export const getSession = () => request<AdminSession>('/admin/auth/me')

// ===== Dashboard & pesanan =====
export const getDashboard = () => request<DashboardData>('/admin/dashboard')

export const getAdminOrders = (filters: AdminOrderFilters = {}) =>
  request<Paginated<AdminOrderRow>>('/admin/orders', { query: { ...filters } })

export const getAdminOrder = (id: string) => request<AdminOrderDetail>(`/admin/orders/${id}`)

export const updatePaymentStatus = (id: string, input: { to: PaymentStatus; amountPaid?: number; reason?: string }) =>
  request<AdminOrderDetail>(`/admin/orders/${id}/payment-status`, { method: 'PATCH', json: input })

export const updateOrderStatus = (id: string, input: { to: OrderStatus; reason?: string; paidOnSite?: boolean; cancelReason?: CancelReason }) =>
  request<AdminOrderDetail>(`/admin/orders/${id}/order-status`, { method: 'PATCH', json: input })

export interface CustomPriceInput {
  items: { id: string; finalPrice: number; note?: string }[]
  /** Wajib untuk pesanan yang diantar */
  shippingFee?: number
}

/** Kirim Harga Final pesanan custom (hanya saat Menunggu Harga) */
export const sendCustomPrice = (id: string, input: CustomPriceInput) =>
  request<AdminOrderDetail>(`/admin/orders/${id}/custom-price`, { method: 'PATCH', json: input })

/** Ongkir pesanan katalog yang diantar */
export const updateShippingFee = (id: string, shippingFee: number) =>
  request<AdminOrderDetail>(`/admin/orders/${id}/shipping-fee`, { method: 'PATCH', json: { shippingFee } })

export const updateAdminNote = (id: string, note: string) =>
  request<AdminOrderDetail>(`/admin/orders/${id}/note`, { method: 'PATCH', json: { note } })

export const resendWhatsapp = (id: string) =>
  request<{ sent: number; failed: number; reason?: string }>(`/admin/orders/${id}/resend-wa`, { method: 'POST' })

export const createManualTransaction = (values: ManualTransactionValues) =>
  request<{ id: string; code: string; whatsappSent: boolean }>('/admin/transactions', { json: values })

// ===== Produk =====
export const getAdminProducts = (params: { q?: string; category?: Category } = {}) =>
  request<AdminProductRow[]>('/admin/products', { query: { ...params } })

export const getAdminProduct = (id: string) => request<AdminProductRow>(`/admin/products/${id}`)

function productForm(values: ProductFormValues) {
  const { newImages, ...data } = values
  const form = new FormData()
  form.append('data', JSON.stringify(data))
  newImages.forEach((f) => form.append('images', f))
  return form
}

export const createProduct = (values: ProductFormValues) => request<Product>('/admin/products', { form: productForm(values) })

export const updateProduct = (id: string, values: ProductFormValues) =>
  request<Product>(`/admin/products/${id}`, { method: 'PUT', form: productForm(values) })

export const setProductAvailability = (id: string, isAvailable: boolean) =>
  request<Product>(`/admin/products/${id}/availability`, { method: 'PATCH', json: { isAvailable } })

export const setProductPublished = (id: string, isPublished: boolean) =>
  request<Product>(`/admin/products/${id}/publish`, { method: 'PATCH', json: { isPublished } })

export const deleteProduct = (id: string) => request<{ ok: true }>(`/admin/products/${id}`, { method: 'DELETE' })

// ===== Laporan =====
export const getReportSummary = (from: string, to: string, granularity?: Granularity) =>
  request<ReportSummary>('/admin/reports/summary', { query: { from, to, granularity } })

export const exportReportCsv = (from: string, to: string) =>
  request<string>('/admin/reports/export', { query: { from, to }, raw: true })

export const getAdminReviews = () => request<AdminReview[]>('/admin/reviews')

export const setReviewPublished = (id: string, isPublished: boolean) =>
  request<{ id: string; isPublished: boolean }>(`/admin/reviews/${id}/publish`, { method: 'PATCH', json: { isPublished } })

export const deleteReview = (id: string) => request<{ deleted: true }>(`/admin/reviews/${id}`, { method: 'DELETE' })

// ===== Kelola staf (khusus Superadmin) =====
export const getStaff = () => request<StaffAccount[]>('/admin/staff')
export const createStaff = (values: StaffCreateValues) => request<StaffAccount>('/admin/staff', { json: values })
export const updateStaff = (id: string, input: { name?: string; role?: Role; isActive?: boolean }) =>
  request<StaffAccount>(`/admin/staff/${id}`, { method: 'PATCH', json: input })
export const resetStaffPassword = (id: string, password: string) =>
  request<{ ok: true }>(`/admin/staff/${id}/password`, { method: 'PATCH', json: { password } })
export const deleteStaff = (id: string) => request<{ deleted: true }>(`/admin/staff/${id}`, { method: 'DELETE' })

/** Khusus Superadmin: hapus permanen, kode pesanan diketik ulang sebagai konfirmasi */
export const deleteOrder = (id: string, confirmCode: string) =>
  request<{ deleted: true }>(`/admin/orders/${id}`, { method: 'DELETE', json: { confirmCode } })
