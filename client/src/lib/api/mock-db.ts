// Penyimpanan data tiruan untuk Tahap 1 (tanpa backend). Disimpan di sessionStorage agar data bertahan saat
// halaman dimuat ulang. Seluruh file di folder ini akan diganti pemanggilan HTTP ke API pada Tahap 2.
import { buildDummyOrders } from '../dummy/orders'
import { DUMMY_PRODUCTS } from '../dummy/products'
import { DUMMY_SETTING } from '../dummy/settings'
import type { Order, OrderStatusLog, PaymentProof, Product, ShopSetting, WhatsappLog } from '../types'
import { sleep } from '../utils'
import { ApiError } from './errors'

const STORAGE_KEY = 'sf-mock-db-v1'
const FAIL_KEY = 'sf-mock-fail'

export interface MockDb {
  products: Product[]
  orders: Order[]
  proofs: PaymentProof[]
  logs: OrderStatusLog[]
  waLogs: WhatsappLog[]
  setting: ShopSetting
  aiCalls: number
  session: { email: string; name: string } | null
}

function seed(): MockDb {
  const dataset = buildDummyOrders()
  return {
    products: structuredClone(DUMMY_PRODUCTS),
    ...dataset,
    setting: { ...DUMMY_SETTING },
    aiCalls: 0,
    session: null,
  }
}

function load(): MockDb {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as MockDb
  } catch {
    // sessionStorage tidak tersedia: pakai data awal
  }
  return seed()
}

export const db: MockDb = typeof window === 'undefined' ? seed() : load()

export function persist() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch {
    // kuota penuh atau mode privat: data tetap ada di memori
  }
}

export function resetMockDb() {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // abaikan
  }
  Object.assign(db, seed())
}

/** Simulasi kegagalan untuk memeriksa state gagal: buka URL dengan ?mock=gagal, kembalikan dengan ?mock=normal */
export function initMockFailureFlag() {
  try {
    const mode = new URLSearchParams(window.location.search).get('mock')
    if (mode === 'gagal') sessionStorage.setItem(FAIL_KEY, '1')
    if (mode === 'normal') sessionStorage.removeItem(FAIL_KEY)
  } catch {
    // abaikan
  }
}

function shouldFail() {
  try {
    return sessionStorage.getItem(FAIL_KEY) === '1'
  } catch {
    return false
  }
}

/** Membungkus setiap pemanggilan API tiruan dengan jeda jaringan dan simulasi gagal */
export async function mockRequest<T>(handler: () => T, delay: [number, number] = [350, 800]): Promise<T> {
  const [min, max] = delay
  await sleep(min + Math.random() * (max - min))
  if (shouldFail()) throw new ApiError('NETWORK_ERROR')
  const result = handler()
  persist()
  return structuredClone(result)
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
}
