// API publik (tanpa login): /api/products, /api/settings, /api/ai, /api/orders, /api/uploads.
import type { OrderStatusResult, OrderSummary, ProductQuery, PublicSetting, ReviewsResponse } from '@shared/api-types'
import type { AiRecommendationResult, Product } from '../types'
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

// Server membatasi AI 12 detik; klien memberi sedikit kelonggaran untuk jaringan
const AI_CLIENT_TIMEOUT_MS = 15_000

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

export async function createOrder(values: OrderFormValues): Promise<{ code: string }> {
  let referenceImageUrls: string[] = []
  if (values.referenceFiles.length > 0) {
    const form = new FormData()
    values.referenceFiles.forEach((f) => form.append('files', f))
    referenceImageUrls = (await request<{ urls: string[] }>('/uploads/references', { form })).urls
  }
  const { referenceFiles: _files, items, ...rest } = values
  return request<{ code: string }>('/orders', {
    json: { ...rest, items: values.type === 'PRODUK' ? items : [], referenceImageUrls },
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
