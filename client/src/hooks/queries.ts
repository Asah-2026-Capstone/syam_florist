// Hook TanStack Query untuk seluruh data. Halaman hanya memakai hook ini, sehingga Tahap 2 cukup mengganti isi lib/api.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as admin from '@/lib/api/admin'
import * as pub from '@/lib/api/public'
import type { Granularity } from '@/lib/reports'
import type { Category, Role } from '@/lib/types'

export const qk = {
  products: (q: pub.ProductQuery) => ['products', q] as const,
  product: (slug: string) => ['product', slug] as const,
  setting: ['setting'] as const,
  customOptions: ['custom-options'] as const,
  reviews: ['reviews'] as const,
  adminReviews: ['admin', 'reviews'] as const,
  orderSummary: (code: string) => ['order-summary', code] as const,
  session: ['admin', 'session'] as const,
  dashboard: ['admin', 'dashboard'] as const,
  adminOrders: (f: admin.AdminOrderFilters) => ['admin', 'orders', f] as const,
  adminOrder: (id: string) => ['admin', 'order', id] as const,
  adminProducts: (p: { q?: string; category?: Category }) => ['admin', 'products', p] as const,
  adminProduct: (id: string) => ['admin', 'product', id] as const,
  report: (from: string, to: string, g?: Granularity) => ['admin', 'report', from, to, g] as const,
  staff: ['admin', 'staff'] as const,
}

// ===== Publik =====
export const useProducts = (query: pub.ProductQuery = {}) =>
  useQuery({ queryKey: qk.products(query), queryFn: () => pub.getProducts(query), placeholderData: keepPreviousData })

export const useProduct = (slug: string) =>
  useQuery({ queryKey: qk.product(slug), queryFn: () => pub.getProduct(slug), enabled: !!slug })

export const useShopSetting = () => useQuery({ queryKey: qk.setting, queryFn: pub.getShopSetting, staleTime: 5 * 60_000 })

export const useCustomOptions = () => useQuery({ queryKey: qk.customOptions, queryFn: pub.getCustomOptions, staleTime: 60_000 })

export const useUploadReferences = () => useMutation({ mutationFn: pub.uploadReferences })

export const useReviews = () => useQuery({ queryKey: qk.reviews, queryFn: pub.getReviews, staleTime: 5 * 60_000 })

export const useCreateReview = () =>
  useMutation({ mutationFn: ({ code, ...input }: { code: string; phone: string; rating: number; comment: string }) => pub.createReview(code, input) })

export const useOrderSummary = (code: string) =>
  useQuery({ queryKey: qk.orderSummary(code), queryFn: () => pub.getOrderSummary(code), enabled: !!code })

export const useAiRecommendation = () => useMutation({ mutationFn: pub.getAiRecommendations })

export const useCreateOrder = () => useMutation({ mutationFn: pub.createOrder })

export const useCheckOrder = () =>
  useMutation({ mutationFn: ({ code, phone }: { code: string; phone: string }) => pub.checkOrderStatus(code, phone) })

export function useUploadProof(code: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (values: Parameters<typeof pub.uploadPaymentProof>[1]) => pub.uploadPaymentProof(code, values),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.orderSummary(code) }),
  })
}

// ===== Admin =====
function useInvalidateAdmin() {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: ['admin'] })
    qc.invalidateQueries({ queryKey: ['products'] })
    qc.invalidateQueries({ queryKey: ['product'] })
  }
}

export const useSession = () => useQuery({ queryKey: qk.session, queryFn: admin.getSession, staleTime: Infinity })

export function useLogin() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: admin.login, onSuccess: (s) => qc.setQueryData(qk.session, s) })
}

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({ mutationFn: admin.logout, onSuccess: () => qc.removeQueries({ queryKey: ['admin'] }) })
}

export const useDashboard = () => useQuery({ queryKey: qk.dashboard, queryFn: admin.getDashboard })

export const useAdminOrders = (filters: admin.AdminOrderFilters) =>
  useQuery({ queryKey: qk.adminOrders(filters), queryFn: () => admin.getAdminOrders(filters), placeholderData: keepPreviousData })

export const useAdminOrder = (id: string) =>
  useQuery({ queryKey: qk.adminOrder(id), queryFn: () => admin.getAdminOrder(id), enabled: !!id })

export function useOrderMutations(id: string) {
  const invalidate = useInvalidateAdmin()
  const opts = { onSuccess: invalidate }
  return {
    payment: useMutation({ mutationFn: (input: Parameters<typeof admin.updatePaymentStatus>[1]) => admin.updatePaymentStatus(id, input), ...opts }),
    status: useMutation({ mutationFn: (input: Parameters<typeof admin.updateOrderStatus>[1]) => admin.updateOrderStatus(id, input), ...opts }),
    price: useMutation({ mutationFn: (input: admin.CustomPriceInput) => admin.sendCustomPrice(id, input), ...opts }),
    shipping: useMutation({ mutationFn: (fee: number) => admin.updateShippingFee(id, fee), ...opts }),
    note: useMutation({ mutationFn: (note: string) => admin.updateAdminNote(id, note), ...opts }),
    resendWa: useMutation({ mutationFn: () => admin.resendWhatsapp(id), ...opts }),
  }
}

/** Hapus pesanan (Superadmin). Detail pesanan yang dihapus tidak dimuat ulang agar tidak muncul "tidak ditemukan" sebelum pindah halaman. */
export function useDeleteOrder(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (confirmCode: string) => admin.deleteOrder(id, confirmCode),
    onSuccess: () => {
      const detail = qk.adminOrder(id)
      qc.invalidateQueries({ queryKey: ['admin'], predicate: (q) => !detail.every((part, i) => q.queryKey[i] === part) })
      // Jumlah terjual & ulasan beranda bisa berubah
      qc.invalidateQueries({ queryKey: ['products'] })
      qc.invalidateQueries({ queryKey: ['product'] })
      qc.invalidateQueries({ queryKey: qk.reviews })
    },
  })
}

export function useCreateManualTransaction() {
  const invalidate = useInvalidateAdmin()
  return useMutation({ mutationFn: admin.createManualTransaction, onSuccess: invalidate })
}

export const useAdminProducts = (params: { q?: string; category?: Category } = {}) =>
  useQuery({ queryKey: qk.adminProducts(params), queryFn: () => admin.getAdminProducts(params), placeholderData: keepPreviousData })

export const useAdminProduct = (id: string | undefined) =>
  useQuery({ queryKey: qk.adminProduct(id ?? ''), queryFn: () => admin.getAdminProduct(id!), enabled: !!id })

export function useProductMutations() {
  const invalidate = useInvalidateAdmin()
  const opts = { onSuccess: invalidate }
  return {
    create: useMutation({ mutationFn: admin.createProduct, ...opts }),
    update: useMutation({ mutationFn: ({ id, values }: { id: string; values: Parameters<typeof admin.updateProduct>[1] }) => admin.updateProduct(id, values), ...opts }),
    availability: useMutation({ mutationFn: ({ id, value }: { id: string; value: boolean }) => admin.setProductAvailability(id, value), ...opts }),
    publish: useMutation({ mutationFn: ({ id, value }: { id: string; value: boolean }) => admin.setProductPublished(id, value), ...opts }),
    remove: useMutation({ mutationFn: admin.deleteProduct, ...opts }),
  }
}

export const useReport = (from: string, to: string, granularity?: Granularity, enabled = true) =>
  useQuery({
    queryKey: qk.report(from, to, granularity),
    queryFn: () => admin.getReportSummary(from, to, granularity),
    placeholderData: keepPreviousData,
    enabled,
  })

export const useExportCsv = () => useMutation({ mutationFn: ({ from, to }: { from: string; to: string }) => admin.exportReportCsv(from, to) })

export const useAdminReviews = () => useQuery({ queryKey: qk.adminReviews, queryFn: admin.getAdminReviews })

export function useReviewMutations() {
  const qc = useQueryClient()
  const onSuccess = () => {
    qc.invalidateQueries({ queryKey: qk.adminReviews })
    qc.invalidateQueries({ queryKey: qk.reviews })
  }
  return {
    publish: useMutation({ mutationFn: ({ id, value }: { id: string; value: boolean }) => admin.setReviewPublished(id, value), onSuccess }),
    remove: useMutation({ mutationFn: admin.deleteReview, onSuccess }),
  }
}

// ===== Kelola staf (Superadmin) =====
export const useStaff = () => useQuery({ queryKey: qk.staff, queryFn: admin.getStaff })

export function useStaffMutations() {
  const qc = useQueryClient()
  const onSuccess = () => {
    qc.invalidateQueries({ queryKey: qk.staff })
    // Nama atau peran akun sendiri bisa berubah
    qc.invalidateQueries({ queryKey: qk.session })
  }
  return {
    create: useMutation({ mutationFn: admin.createStaff, onSuccess }),
    update: useMutation({
      mutationFn: ({ id, ...input }: { id: string; name?: string; role?: Role; isActive?: boolean }) => admin.updateStaff(id, input),
      onSuccess,
    }),
    resetPassword: useMutation({ mutationFn: ({ id, password }: { id: string; password: string }) => admin.resetStaffPassword(id, password) }),
    remove: useMutation({ mutationFn: admin.deleteStaff, onSuccess }),
  }
}
