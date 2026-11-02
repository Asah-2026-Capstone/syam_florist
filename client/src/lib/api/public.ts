// API publik (tanpa login). Tahap 1: data tiruan. Tahap 2: GET/POST ke /api/products, /api/orders, /api/ai.
import { FLOWERS, OCCASION_FLOWERS, OCCASION_INTRO, OCCASION_KEYWORDS, TOPIC_KEYWORDS } from '../dummy/ai'
import { toWibDate } from '../dates'
import { fileToOptimizedDataUrl } from '../image-file'
import { CATEGORY_LABEL, statusValueLabel } from '../labels'
import { generateOrderCode, normalizeOrderCode } from '../order-code'
import { derivedOrderFlags, dpAmount, hasPendingProof } from '../order-rules'
import { normalizeWhatsapp } from '../phone'
import type {
  AiRecommendationResult,
  Category,
  Occasion,
  Order,
  OrderStatusLog,
  Product,
  ShopSetting,
} from '../types'
import { aiQuestionSchema, imageFileError, type OrderFormValues, type ProofFormValues } from '../validation'
import { ApiError } from './errors'
import { db, mockRequest, newId } from './mock-db'

export interface ProductQuery {
  category?: Category
  occasion?: Occasion
  q?: string
}

function matchesQuery(p: Product, query: ProductQuery) {
  if (query.category && p.category !== query.category) return false
  if (query.occasion && !p.occasions.includes(query.occasion)) return false
  if (query.q) {
    const q = query.q.trim().toLowerCase()
    if (q && !p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false
  }
  return true
}

export function getProducts(query: ProductQuery = {}) {
  return mockRequest(() =>
    db.products
      .filter((p) => p.isPublished && matchesQuery(p, query))
      // Produk tersedia lebih dulu, lalu terlaris
      .sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable) || b.soldCount - a.soldCount),
  )
}

export function getProduct(slug: string) {
  return mockRequest(() => {
    const product = db.products.find((p) => p.slug === slug && p.isPublished)
    if (!product) throw new ApiError('NOT_FOUND', 'Produk tidak ditemukan atau sudah tidak dijual.')
    return product
  })
}

export function getShopSetting() {
  return mockRequest(() => db.setting, [150, 300])
}

// ===== Rekomendasi AI =====
const AI_TIMEOUT_MS = 12_000

export async function getAiRecommendations(question: string): Promise<AiRecommendationResult> {
  const parsed = aiQuestionSchema.safeParse({ question })
  if (!parsed.success) throw new ApiError('VALIDATION_ERROR', parsed.error.issues[0].message)

  const request = mockRequest(() => {
    const text = parsed.data.question.toLowerCase()
    if (!TOPIC_KEYWORDS.test(text)) {
      throw new ApiError(
        'VALIDATION_ERROR',
        'Maaf, kami hanya bisa membantu pertanyaan seputar bunga, acara, dan pesanan di Syam Florist. Coba tanyakan, misalnya, "bunga untuk wisuda".',
      )
    }
    db.aiCalls += 1
    const occasion: Occasion = OCCASION_KEYWORDS.find(([, re]) => re.test(text))?.[0] ?? 'UMUM'
    // Hanya produk yang tersedia dan terpublikasi yang boleh direkomendasikan
    const candidates = db.products.filter((p) => p.isPublished && p.isAvailable)
    const used = new Set<string>()

    const items = OCCASION_FLOWERS[occasion].slice(0, 3).map((key) => {
      const flower = FLOWERS[key]
      const hasFlower = (p: Product) => `${p.name} ${p.description}`.toLowerCase().includes(flower.keyword)
      const product =
        candidates.find((p) => !used.has(p.id) && p.occasions.includes(occasion) && hasFlower(p)) ??
        candidates.find((p) => !used.has(p.id) && hasFlower(p)) ??
        candidates.find((p) => !used.has(p.id) && p.occasions.includes(occasion)) ??
        null
      if (product) used.add(product.id)
      return {
        flowerName: flower.name,
        definition: flower.definition,
        reason: flower.meaning[occasion] ?? flower.meaning.default,
        product,
        productReason: product
          ? `${product.name} memakai ${flower.name.toLowerCase()} dan cocok untuk momen ini.`
          : null,
      }
    })

    return {
      intro: OCCASION_INTRO[occasion],
      items,
      note: 'Rekomendasi ini bersifat saran. Ketersediaan bunga akan kami konfirmasi saat pemesanan.',
    }
  }, [1200, 2200]).catch((err: unknown) => {
    if (err instanceof ApiError && err.code === 'NETWORK_ERROR') throw new ApiError('AI_UNAVAILABLE')
    throw err
  })

  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ApiError('AI_TIMEOUT')), AI_TIMEOUT_MS)
  })
  try {
    return await Promise.race([request, timeout])
  } finally {
    clearTimeout(timer)
  }
}

// ===== Pesanan =====
export async function createOrder(values: OrderFormValues): Promise<{ code: string }> {
  // Unggah referensi desain (POST /api/uploads/references di Tahap 2)
  let referenceImageUrls: string[] = []
  try {
    referenceImageUrls = await Promise.all(values.referenceFiles.map((f) => fileToOptimizedDataUrl(f, 1000, 0.72)))
  } catch {
    throw new ApiError('UPLOAD_FAILED')
  }

  return mockRequest(() => {
    const now = new Date()
    let product: Product | undefined
    if (values.type === 'PRODUK') {
      product = db.products.find((p) => p.id === values.productId && p.isPublished)
      if (!product) throw new ApiError('NOT_FOUND', 'Produk tidak ditemukan. Silakan pilih produk lain.')
      if (!product.isAvailable) throw new ApiError('PRODUCT_UNAVAILABLE')
    }

    let code = generateOrderCode(now)
    while (db.orders.some((o) => o.code === code)) code = generateOrderCode(now)

    // Harga diambil dari data produk, bukan dari isian browser
    const unitPrice = product?.price ?? 0
    const quantity = values.type === 'PRODUK' ? values.quantity : 1
    const iso = now.toISOString()
    const order: Order = {
      id: newId('ord'),
      code,
      type: values.type,
      source: 'ONLINE',
      productId: product?.id ?? null,
      productNameSnapshot: product?.name ?? `Custom: ${values.customBaseCategory ? CATEGORY_LABEL[values.customBaseCategory] : 'Rangkaian Bunga'}`,
      quantity,
      unitPrice,
      totalPrice: unitPrice * quantity,
      amountPaid: 0,
      customBaseCategory: values.type === 'CUSTOM' ? (values.customBaseCategory ?? null) : null,
      customFlowerType: values.type === 'CUSTOM' ? values.customFlowerType || null : null,
      customColor: values.type === 'CUSTOM' ? values.customColor || null : null,
      customShape: values.type === 'CUSTOM' ? values.customShape || null : null,
      customNotes: values.type === 'CUSTOM' ? values.customNotes || null : null,
      referenceText: values.referenceText || null,
      referenceImageUrls,
      customerName: values.customerName,
      customerPhone: normalizeWhatsapp(values.customerPhone),
      pickupDate: values.pickupDate,
      pickupTime: values.pickupTime,
      method: values.method,
      deliveryAddress: values.method === 'DIANTAR' ? values.deliveryAddress || null : null,
      cardMessage: values.cardMessage || null,
      paymentMethod: 'TRANSFER',
      paymentStatus: 'MENUNGGU_PEMBAYARAN',
      orderStatus: 'MENUNGGU_KONFIRMASI',
      adminNote: null,
      createdAt: iso,
      updatedAt: iso,
    }
    db.orders.unshift(order)
    db.waLogs.push(
      {
        id: newId('wa'),
        orderId: order.id,
        target: order.customerPhone,
        message: `Halo Kak ${order.customerName}, pesanan ${code} sudah kami terima. Silakan transfer DP agar pesanan segera kami proses.`,
        status: 'TERKIRIM',
        attempt: 1,
        createdAt: iso,
      },
      {
        id: newId('wa'),
        orderId: order.id,
        target: db.setting.whatsappAdmin,
        message: `Pesanan baru ${code} dari ${order.customerName}.`,
        status: 'TERKIRIM',
        attempt: 1,
        createdAt: iso,
      },
    )
    return { code }
  }, [700, 1200])
}


export interface OrderSummary {
  order: Order & { product: Pick<Product, 'slug' | 'name' | 'imageUrls'> | null }
  setting: ShopSetting
  dpAmount: number
  dpDeadline: string
  awaitingEstimate: boolean
  awaitingVerification: boolean
  proofs: { id: string; amount: number; transferAt: string; createdAt: string }[]
}

function findOrderByCode(code: string) {
  const order = db.orders.find((o) => o.code === normalizeOrderCode(code))
  if (!order) throw new ApiError('NOT_FOUND', 'Pesanan dengan kode ini tidak ditemukan.')
  return order
}

function orderLogs(orderId: string): OrderStatusLog[] {
  return db.logs.filter((l) => l.orderId === orderId).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

function buildSummary(order: Order): OrderSummary {
  const product = order.productId ? db.products.find((p) => p.id === order.productId) : undefined
  const proofs = db.proofs.filter((p) => p.orderId === order.id)
  const flags = derivedOrderFlags(order, hasPendingProof(proofs, orderLogs(order.id)))
  // Batas waktu DP: 24 jam setelah pesanan dibuat, dan tidak melewati jadwal pengambilan
  const created = Date.parse(order.createdAt)
  const pickup = Date.parse(`${order.pickupDate}T${order.pickupTime.replace('.', ':')}:00+07:00`)
  const deadline = Math.min(created + 24 * 3_600_000, pickup)
  return {
    order: { ...order, product: product ? { slug: product.slug, name: product.name, imageUrls: product.imageUrls } : null },
    setting: db.setting,
    dpAmount: dpAmount(order.totalPrice, db.setting.dpPercent),
    dpDeadline: new Date(deadline).toISOString(),
    ...flags,
    proofs: proofs.map(({ id, amount, transferAt, createdAt }) => ({ id, amount, transferAt, createdAt })),
  }
}

export function getOrderSummary(code: string) {
  return mockRequest(() => buildSummary(findOrderByCode(code)))
}

export interface OrderStatusResult extends OrderSummary {
  timeline: { label: string; createdAt: string; reason: string | null }[]
}

export function checkOrderStatus(code: string, phone: string) {
  return mockRequest((): OrderStatusResult => {
    const order = db.orders.find((o) => o.code === normalizeOrderCode(code))
    // Pesan yang sama untuk kode salah atau nomor salah agar data pelanggan tidak bisa ditebak
    if (!order || order.customerPhone !== normalizeWhatsapp(phone)) {
      throw new ApiError(
        'NOT_FOUND',
        'Pesanan tidak ditemukan. Pastikan kode pesanan dan nomor WhatsApp sama dengan saat memesan.',
      )
    }
    const timeline = [
      { label: 'Pesanan dibuat', createdAt: order.createdAt, reason: null },
      ...db.proofs
        .filter((p) => p.orderId === order.id)
        .map((p) => ({ label: 'Bukti transfer dikirim', createdAt: p.createdAt, reason: null })),
      ...orderLogs(order.id).map((l) => ({
        label: `${statusValueLabel(l.fromValue)} → ${statusValueLabel(l.toValue)}`,
        createdAt: l.createdAt,
        reason: null,
      })),
    ].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return { ...buildSummary(order), timeline }
  })
}


export async function uploadPaymentProof(code: string, values: ProofFormValues) {
  if (!values.file) throw new ApiError('VALIDATION_ERROR', 'Pilih foto bukti transfer.')
  const fileError = imageFileError(values.file)
  if (fileError) throw new ApiError('UPLOAD_FAILED', fileError)
  let imageUrl: string
  try {
    imageUrl = await fileToOptimizedDataUrl(values.file, 1000, 0.75)
  } catch {
    throw new ApiError('UPLOAD_FAILED')
  }
  return mockRequest(() => {
    const order = findOrderByCode(code)
    if (order.orderStatus === 'DIBATALKAN') {
      throw new ApiError('FORBIDDEN', 'Pesanan ini sudah dibatalkan sehingga bukti transfer tidak dapat dikirim.')
    }
    const iso = new Date().toISOString()
    db.proofs.push({
      id: newId('prf'),
      orderId: order.id,
      imageUrl,
      amount: values.amount,
      transferAt: values.transferAt,
      createdAt: iso,
    })
    db.waLogs.push({
      id: newId('wa'),
      orderId: order.id,
      target: db.setting.whatsappAdmin,
      message: `Bukti transfer pesanan ${order.code} sebesar Rp ${values.amount} sudah diunggah pelanggan.`,
      status: 'TERKIRIM',
      attempt: 1,
      createdAt: iso,
    })
    return { ok: true, createdDate: toWibDate(iso) }
  }, [900, 1500])
}
