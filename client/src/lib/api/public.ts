// API publik (tanpa login): /api/products, /api/settings, /api/ai, /api/orders, /api/uploads.
import type { OrderStatusResult, OrderSummary, ProductQuery, PublicSetting, ReviewsResponse } from '@shared/api-types'
import type { CustomItemPayload } from '../custom-draft'
import type { AiRecommendationResult, CustomOptions, Product } from '../types'
import type { OrderFormValues, ProofFormValues } from '../validation'
import { ApiError } from './errors'
import { request } from './http'

export type { OrderStatusResult, OrderSummary, ProductQuery, ReviewsResponse }

export const getProducts = (query: ProductQuery = {}) => request<Product[]>('/products', { query: { ...query } })

export const getProduct = (slug: string) => request<Product>(`/products/${encodeURIComponent(slug)}`)

export const getShopSetting = () => request<PublicSetting>('/settings')

export const getReviews = () => request<ReviewsResponse>('/reviews')

export const createReview = (code: string, input: { phone: string; rating: number; comment: string }) =>
  request<{ id: string }>(`/orders/${encodeURIComponent(code.trim().toUpperCase())}/review`, { json: input })

// Server menunggu model klasifikasi (AI_TIMEOUT_MS, 12-20 detik) lalu teks Gemini (AI_REPLY_TIMEOUT_MS, 10 detik);
// klien memberi sedikit kelonggaran untuk jaringan
const AI_CLIENT_TIMEOUT_MS = 35_000

export async function getAiRecommendations(question: string): Promise<AiRecommendationResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), AI_CLIENT_TIMEOUT_MS)
  try {
    return await request<AiRecommendationResult>('/ai/recommendations', { json: { question }, signal: controller.signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw new ApiError('AI_TIMEOUT')
    if (err instanceof ApiError && err.code === 'NETWORK_ERROR') throw new ApiError('AI_UNAVAILABLE')
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export const getCustomOptions = () => request<CustomOptions>('/custom/options')

/** Unggah gambar referensi (maks. 3) dan kembalikan URL-nya */
export async function uploadReferences(files: File[]) {
  const form = new FormData()
  files.forEach((f) => form.append('files', f))
  return (await request<{ urls: string[] }>('/uploads/references', { form })).urls
}

export type CreateOrderInput = OrderFormValues & { customItems: CustomItemPayload[] }

/** Produk katalog, rangkaian custom, atau campuran. Jenis pesanan ditentukan server dari ada/tidaknya item custom. */
export async function createOrder(values: CreateOrderInput): Promise<{ code: string }> {
  const hasCatalog = values.items.length > 0
  // Ucapan & gambar referensi di form hanya untuk produk katalog; rangkaian custom punya kartu & foto sendiri
  const referenceImageUrls = hasCatalog && values.referenceFiles.length > 0 ? await uploadReferences(values.referenceFiles) : []
  const { referenceFiles: _files, type: _type, cardMessage, referenceText, ...rest } = values
  return request<{ code: string }>('/orders', {
    json: {
      ...rest,
      cardMessage: hasCatalog ? cardMessage : undefined,
      referenceText: hasCatalog ? referenceText : undefined,
      referenceImageUrls,
    },
  })
}

export const getOrderSummary = (code: string) => request<OrderSummary>(`/orders/${encodeURIComponent(code)}`)

export const checkOrderStatus = (code: string, phone: string) =>
  request<OrderStatusResult>(`/orders/${encodeURIComponent(code.trim().toUpperCase())}/check`, { json: { phone } })

export function uploadPaymentProof(code: string, values: ProofFormValues) {
  if (!values.file) throw new ApiError('VALIDATION_ERROR', 'Pilih foto bukti transfer.')
  const form = new FormData()
  form.append('file', values.file)
  form.append('amount', String(values.amount))
  form.append('transferAt', values.transferAt)
  return request<{ id: string }>(`/orders/${encodeURIComponent(code)}/proofs`, { form })
}
