// API admin. Tahap 1: data tiruan. Tahap 2: /api/admin/* dengan JWT cookie httpOnly.
import { DEMO_ADMIN } from '../dummy/settings'
import { todayWib, toWibDate, TIME_SLOTS } from '../dates'
import { fileToOptimizedDataUrl } from '../image-file'
import { formatRupiah } from '../format'
import { PAYMENT_STATUS_LABEL, ORDER_STATUS_LABEL } from '../labels'
import { generateOrderCode } from '../order-code'
import {
  checkOrderTransition,
  checkPaymentTransition,
  countsAsRevenue,
  derivedOrderFlags,
  hasPendingProof,
} from '../order-rules'
import { normalizeWhatsapp } from '../phone'
import { buildReportCsv, computeReport, type Granularity } from '../reports'
import type {
  Category,
  Order,
  OrderDetail,
  OrderSource,
  OrderStatus,
  PaymentStatus,
  Product,
} from '../types'
import { slugify } from '../utils'
import type { LoginValues, ManualTransactionValues, ProductFormValues } from '../validation'
import { ApiError } from './errors'
import { db, mockRequest, newId } from './mock-db'

// ===== Autentikasi =====
const loginAttempts: number[] = []
const LOGIN_WINDOW_MS = 15 * 60_000
const LOGIN_MAX = 5

export function login(values: LoginValues) {
  return mockRequest(() => {
    const now = Date.now()
    while (loginAttempts.length && now - loginAttempts[0] > LOGIN_WINDOW_MS) loginAttempts.shift()
    if (loginAttempts.length >= LOGIN_MAX) {
      throw new ApiError('RATE_LIMITED', 'Terlalu banyak percobaan masuk. Silakan coba lagi dalam 15 menit.')
    }
    if (values.email.toLowerCase() !== DEMO_ADMIN.email || values.password !== DEMO_ADMIN.password) {
      loginAttempts.push(now)
      throw new ApiError('UNAUTHORIZED', 'Email atau password salah. Periksa kembali lalu coba lagi.')
    }
    loginAttempts.length = 0
    db.session = { email: DEMO_ADMIN.email, name: DEMO_ADMIN.name }
    return db.session
  }, [600, 1000])
}

export function logout() {
  return mockRequest(() => {
    db.session = null
    return { ok: true }
  }, [200, 400])
}

export function getSession() {
  return mockRequest(() => db.session ?? { email: DEMO_ADMIN.email, name: DEMO_ADMIN.name }, [100, 200])
}

// ===== Helper =====
function actor() {
  return db.session?.name ?? DEMO_ADMIN.name
}

function findOrder(id: string) {
  const order = db.orders.find((o) => o.id === id)
  if (!order) throw new ApiError('NOT_FOUND', 'Pesanan tidak ditemukan.')
  return order
}

function pendingProof(order: Order) {
  return hasPendingProof(
    db.proofs.filter((p) => p.orderId === order.id),
    db.logs.filter((l) => l.orderId === order.id),
  )
}

export type AdminOrderRow = Order & { awaitingEstimate: boolean; awaitingVerification: boolean; waFailed: boolean }

function toRow(order: Order): AdminOrderRow {
  return {
    ...order,
    ...derivedOrderFlags(order, pendingProof(order)),
    waFailed: db.waLogs.some((w) => w.orderId === order.id && w.status === 'GAGAL'),
  }
}

function log(order: Order, from: string, to: string, reason: string | null) {
  db.logs.push({
    id: newId('log'),
    orderId: order.id,
    fromValue: from,
    toValue: to,
    actor: actor(),
    reason,
    createdAt: new Date().toISOString(),
  })
}

function notify(order: Order, message: string) {
  if (!order.customerPhone) return
  db.waLogs.push({
    id: newId('wa'),
    orderId: order.id,
    target: order.customerPhone,
    message,
    status: 'TERKIRIM',
    attempt: 1,
    createdAt: new Date().toISOString(),
  })
}

function adjustSoldCount(order: Order, from: PaymentStatus, to: PaymentStatus) {
  if (!order.productId) return
  const product = db.products.find((p) => p.id === order.productId)
  if (!product) return
  const wasSold = from !== 'MENUNGGU_PEMBAYARAN'
  const isSold = to !== 'MENUNGGU_PEMBAYARAN'
  if (!wasSold && isSold) product.soldCount += order.quantity
  if (wasSold && !isSold) product.soldCount = Math.max(0, product.soldCount - order.quantity)
}

// ===== Dashboard =====
export function getDashboard() {
  return mockRequest(() => {
    const today = todayWib()
    const month = today.slice(0, 7)
    const active = db.orders.filter((o) => o.orderStatus !== 'DIBATALKAN')
    return {
      ordersToday: active.filter((o) => toWibDate(o.createdAt) === today).length,
      awaitingPayment: active.filter((o) => o.paymentStatus === 'MENUNGGU_PEMBAYARAN' && o.source === 'ONLINE').length,
      revenueThisMonth: db.orders
        .filter((o) => countsAsRevenue(o) && toWibDate(o.createdAt).startsWith(month))
        .reduce((sum, o) => sum + o.amountPaid, 0),
      awaitingVerification: active.filter((o) => pendingProof(o) && o.paymentStatus !== 'LUNAS').length,
      newOrders: active.filter((o) => o.orderStatus === 'MENUNGGU_KONFIRMASI' && o.source === 'ONLINE').length,
      recentOrders: [...db.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6).map(toRow),
    }
  })
}

// ===== Pesanan =====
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

export function getAdminOrders(filters: AdminOrderFilters = {}) {
  return mockRequest(() => {
    const q = filters.q?.trim().toLowerCase()
    const field = filters.dateField ?? 'createdAt'
    const items = db.orders
      .filter((o) => {
        if (filters.paymentStatus && o.paymentStatus !== filters.paymentStatus) return false
        if (filters.orderStatus && o.orderStatus !== filters.orderStatus) return false
        if (filters.source && o.source !== filters.source) return false
        if (filters.awaitingVerification && !(pendingProof(o) && o.paymentStatus !== 'LUNAS' && o.orderStatus !== 'DIBATALKAN')) return false
        const date = field === 'createdAt' ? toWibDate(o.createdAt) : o.pickupDate
        if (filters.from && date < filters.from) return false
        if (filters.to && date > filters.to) return false
        if (q && !o.code.toLowerCase().includes(q) && !o.customerName.toLowerCase().includes(q)) return false
        return true
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const pageSize = filters.pageSize ?? 10
    const page = Math.max(1, filters.page ?? 1)
    return {
      items: items.slice((page - 1) * pageSize, page * pageSize).map(toRow),
      total: items.length,
      page,
      pageSize,
    }
  })
}

export type AdminOrderDetail = OrderDetail & {
  awaitingEstimate: boolean
  awaitingVerification: boolean
  dpPercent: number
}

export function getAdminOrder(id: string) {
  return mockRequest((): AdminOrderDetail => {
    const order = findOrder(id)
    const product = order.productId ? db.products.find((p) => p.id === order.productId) : undefined
    return {
      ...order,
      ...derivedOrderFlags(order, pendingProof(order)),
      dpPercent: db.setting.dpPercent,
      product: product
        ? { id: product.id, name: product.name, slug: product.slug, imageUrls: product.imageUrls }
        : null,
      paymentProofs: db.proofs
        .filter((p) => p.orderId === id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      statusLogs: db.logs.filter((l) => l.orderId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      waLogs: db.waLogs.filter((w) => w.orderId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }
  })
}

export function updatePaymentStatus(id: string, input: { to: PaymentStatus; amountPaid?: number; reason?: string }) {
  return mockRequest(() => {
    const order = findOrder(id)
    const check = checkPaymentTransition(order, input.to)
    if (!check.allowed) throw new ApiError('INVALID_STATUS_TRANSITION', check.message)
    if (check.needsReason && !input.reason?.trim()) {
      throw new ApiError('VALIDATION_ERROR', 'Perubahan mundur wajib disertai catatan alasan.')
    }
    let amountPaid = 0
    if (input.to === 'LUNAS') amountPaid = order.totalPrice
    if (input.to === 'DP') {
      amountPaid = input.amountPaid ?? 0
      if (amountPaid < 1000 || amountPaid >= order.totalPrice) {
        throw new ApiError('VALIDATION_ERROR', 'Nominal DP minimal Rp 1.000 dan harus lebih kecil dari total.')
      }
    }
    const from = order.paymentStatus
    adjustSoldCount(order, from, input.to)
    order.paymentStatus = input.to
    order.amountPaid = amountPaid
    order.updatedAt = new Date().toISOString()
    log(order, from, input.to, input.reason?.trim() || null)
    notify(
      order,
      `Halo Kak ${order.customerName}, status pembayaran pesanan ${order.code} kini ${PAYMENT_STATUS_LABEL[input.to]}. Terima kasih.`,
    )
    return toRow(order)
  })
}

export function updateOrderStatus(id: string, input: { to: OrderStatus; reason?: string; paidOnSite?: boolean }) {
  return mockRequest(() => {
    const order = findOrder(id)
    const check = checkOrderTransition(order, input.to, { paidOnSite: input.paidOnSite })
    if (!check.allowed) throw new ApiError('INVALID_STATUS_TRANSITION', check.message)
    if (check.needsReason && !input.reason?.trim()) {
      throw new ApiError('VALIDATION_ERROR', 'Perubahan ini wajib disertai catatan alasan.')
    }
    if (input.to === 'SELESAI' && order.paymentStatus !== 'LUNAS' && input.paidOnSite) {
      if (order.totalPrice <= 0) throw new ApiError('VALIDATION_ERROR', 'Isi harga final pesanan custom terlebih dahulu.')
      const fromPay = order.paymentStatus
      adjustSoldCount(order, fromPay, 'LUNAS')
      order.paymentStatus = 'LUNAS'
      order.amountPaid = order.totalPrice
      log(order, fromPay, 'LUNAS', 'Pelunasan di tempat')
    }
    const from = order.orderStatus
    order.orderStatus = input.to
    order.updatedAt = new Date().toISOString()
    log(order, from, input.to, input.reason?.trim() || null)
    if (input.to === 'SELESAI' || input.to === 'DIBATALKAN') {
      notify(
        order,
        `Halo Kak ${order.customerName}, pesanan ${order.code} kini berstatus ${ORDER_STATUS_LABEL[input.to]}.${
          input.to === 'SELESAI' ? ' Terima kasih sudah memesan di Syam Florist.' : ''
        }`,
      )
    }
    return toRow(order)
  })
}

export function updateCustomPrice(id: string, price: number) {
  return mockRequest(() => {
    const order = findOrder(id)
    if (order.type !== 'CUSTOM') throw new ApiError('FORBIDDEN', 'Harga final hanya untuk pesanan custom.')
    if (order.orderStatus === 'DIBATALKAN') throw new ApiError('FORBIDDEN', 'Pesanan sudah dibatalkan.')
    if (price < order.amountPaid) {
      throw new ApiError('VALIDATION_ERROR', `Harga final tidak boleh lebih kecil dari yang sudah dibayar (${formatRupiah(order.amountPaid)}).`)
    }
    order.unitPrice = price
    order.totalPrice = price
    order.updatedAt = new Date().toISOString()
    notify(order, `Halo Kak ${order.customerName}, estimasi harga pesanan ${order.code} adalah ${formatRupiah(price)}. Silakan transfer DP untuk melanjutkan.`)
    return toRow(order)
  })
}

export function updateAdminNote(id: string, note: string) {
  return mockRequest(() => {
    const order = findOrder(id)
    order.adminNote = note.trim() || null
    order.updatedAt = new Date().toISOString()
    return toRow(order)
  })
}

export function resendWhatsapp(id: string) {
  return mockRequest(() => {
    const order = findOrder(id)
    const iso = new Date().toISOString()
    for (const failed of db.waLogs.filter((w) => w.orderId === id && w.status === 'GAGAL')) {
      db.waLogs.push({ ...failed, id: newId('wa'), status: 'TERKIRIM', attempt: 1, createdAt: iso })
      failed.status = 'TERKIRIM'
    }
    if (!db.waLogs.some((w) => w.orderId === id && w.createdAt === iso)) {
      notify(order, `Halo Kak ${order.customerName}, berikut pengingat pesanan ${order.code}. Status: ${ORDER_STATUS_LABEL[order.orderStatus]}, pembayaran ${PAYMENT_STATUS_LABEL[order.paymentStatus]}.`)
    }
    return { ok: true }
  }, [800, 1300])
}

// ===== Transaksi manual =====
export function createManualTransaction(values: ManualTransactionValues) {
  return mockRequest(() => {
    const product = values.productId ? db.products.find((p) => p.id === values.productId) : undefined
    if (values.productId && !product) throw new ApiError('NOT_FOUND', 'Produk tidak ditemukan.')
    const now = new Date()
    const iso = now.toISOString()
    let code = generateOrderCode(now)
    while (db.orders.some((o) => o.code === code)) code = generateOrderCode(now)
    const total = values.quantity * values.unitPrice
    const hour = Number(
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', hour12: false }).format(now),
    )
    const slot = TIME_SLOTS.find((s) => Number(s.slice(0, 2)) >= hour) ?? TIME_SLOTS[TIME_SLOTS.length - 1]
    const order: Order = {
      id: newId('ord'),
      code,
      type: 'PRODUK',
      source: 'MANUAL',
      productId: product?.id ?? null,
      productNameSnapshot: product?.name ?? values.customProductName ?? 'Produk Manual',
      quantity: values.quantity,
      unitPrice: values.unitPrice,
      totalPrice: total,
      amountPaid: values.paymentStatus === 'LUNAS' ? total : values.paymentStatus === 'DP' ? (values.amountPaid ?? 0) : 0,
      customBaseCategory: null,
      customFlowerType: null,
      customColor: null,
      customShape: null,
      customNotes: values.notes || null,
      referenceText: null,
      referenceImageUrls: [],
      customerName: values.customerName || 'Pelanggan di Toko',
      customerPhone: values.customerPhone ? normalizeWhatsapp(values.customerPhone) : '',
      pickupDate: todayWib(now),
      pickupTime: slot,
      method: 'AMBIL_TOKO',
      deliveryAddress: null,
      cardMessage: null,
      paymentMethod: values.paymentMethod,
      paymentStatus: values.paymentStatus,
      orderStatus: values.paymentStatus === 'LUNAS' ? 'SELESAI' : 'DIPROSES',
      adminNote: null,
      createdAt: iso,
      updatedAt: iso,
    }
    adjustSoldCount(order, 'MENUNGGU_PEMBAYARAN', order.paymentStatus)
    db.orders.unshift(order)
    if (values.sendSummary && order.customerPhone) {
      notify(order, `Terima kasih Kak ${order.customerName}. Ringkasan transaksi ${code}: ${order.productNameSnapshot} x${order.quantity}, total ${formatRupiah(total)}.`)
    }
    return { id: order.id, code }
  })
}

// ===== Produk =====
export function getAdminProducts(params: { q?: string; category?: Category } = {}) {
  return mockRequest(() => {
    const q = params.q?.trim().toLowerCase()
    return db.products
      .filter((p) => (!params.category || p.category === params.category) && (!q || p.name.toLowerCase().includes(q)))
      .map((p) => ({ ...p, orderCount: db.orders.filter((o) => o.productId === p.id).length }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  })
}

export function getAdminProduct(id: string) {
  return mockRequest(() => {
    const product = db.products.find((p) => p.id === id)
    if (!product) throw new ApiError('NOT_FOUND', 'Produk tidak ditemukan.')
    return { ...product, orderCount: db.orders.filter((o) => o.productId === id).length }
  })
}

function uniqueSlug(name: string, excludeId?: string) {
  const base = slugify(name) || 'produk'
  let slug = base
  let n = 2
  while (db.products.some((p) => p.slug === slug && p.id !== excludeId)) slug = `${base}-${n++}`
  return slug
}

async function uploadImages(files: File[]) {
  try {
    return await Promise.all(files.map((f) => fileToOptimizedDataUrl(f, 1600, 0.82)))
  } catch {
    throw new ApiError('UPLOAD_FAILED')
  }
}

export async function createProduct(values: ProductFormValues) {
  const uploaded = await uploadImages(values.newImages)
  return mockRequest((): Product => {
    const iso = new Date().toISOString()
    const product: Product = {
      id: newId('prd'),
      name: values.name,
      slug: uniqueSlug(values.name),
      category: values.category,
      occasions: values.occasions,
      price: values.price,
      description: values.description,
      imageUrls: [...values.imageUrls, ...uploaded],
      isAvailable: values.isAvailable,
      isPublished: values.isPublished,
      soldCount: 0,
      createdAt: iso,
      updatedAt: iso,
    }
    db.products.unshift(product)
    return product
  }, [800, 1400])
}

export async function updateProduct(id: string, values: ProductFormValues) {
  const uploaded = await uploadImages(values.newImages)
  return mockRequest((): Product => {
    const product = db.products.find((p) => p.id === id)
    if (!product) throw new ApiError('NOT_FOUND', 'Produk tidak ditemukan.')
    Object.assign(product, {
      name: values.name,
      slug: product.name === values.name ? product.slug : uniqueSlug(values.name, id),
      category: values.category,
      occasions: values.occasions,
      price: values.price,
      description: values.description,
      imageUrls: [...values.imageUrls, ...uploaded],
      isAvailable: values.isAvailable,
      isPublished: values.isPublished,
      updatedAt: new Date().toISOString(),
    })
    return product
  }, [800, 1400])
}

export function setProductAvailability(id: string, isAvailable: boolean) {
  return mockRequest(() => {
    const product = db.products.find((p) => p.id === id)
    if (!product) throw new ApiError('NOT_FOUND', 'Produk tidak ditemukan.')
    product.isAvailable = isAvailable
    product.updatedAt = new Date().toISOString()
    return product
  }, [250, 500])
}

export function setProductPublished(id: string, isPublished: boolean) {
  return mockRequest(() => {
    const product = db.products.find((p) => p.id === id)
    if (!product) throw new ApiError('NOT_FOUND', 'Produk tidak ditemukan.')
    if (isPublished && product.imageUrls.length === 0) {
      throw new ApiError('VALIDATION_ERROR', 'Tambahkan minimal satu gambar sebelum mempublikasikan produk.')
    }
    product.isPublished = isPublished
    product.updatedAt = new Date().toISOString()
    return product
  }, [250, 500])
}

export function deleteProduct(id: string) {
  return mockRequest(() => {
    const index = db.products.findIndex((p) => p.id === id)
    if (index === -1) throw new ApiError('NOT_FOUND', 'Produk tidak ditemukan.')
    if (db.orders.some((o) => o.productId === id)) {
      throw new ApiError(
        'FORBIDDEN',
        'Produk ini sudah memiliki pesanan sehingga tidak dapat dihapus permanen. Sembunyikan produk dari katalog sebagai gantinya.',
      )
    }
    db.products.splice(index, 1)
    return { ok: true }
  })
}

// ===== Laporan =====
export function getReportSummary(from: string, to: string, granularity?: Granularity) {
  return mockRequest(() => computeReport(db.orders, from, to, granularity), [500, 900])
}

export function exportReportCsv(from: string, to: string) {
  return mockRequest(() => buildReportCsv(db.orders, from, to), [400, 700])
}
