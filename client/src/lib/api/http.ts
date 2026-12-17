// Klien HTTP (Axios) ke backend Express. Respons mengikuti format PRD: { success, data } atau { success:false, error }.
import axios, { type AxiosResponse } from 'axios'
import type { ApiFailure, ApiSuccess } from '@shared/api-types'
import { trackSlow } from './connection'
import { ApiError, ERROR_MESSAGE, type ApiErrorCode } from './errors'

const http = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, ''),
  // Cookie sesi admin ikut dikirim
  withCredentials: true,
  // Status gagal diproses sendiri di request() karena body-nya berisi kode & pesan error
  validateStatus: () => true,
})

/** Dipancarkan saat sesi admin berakhir (401) agar layout admin mengarahkan ke halaman login */
export const UNAUTHORIZED_EVENT = 'sf:unauthorized'

type Query = Record<string, string | number | boolean | undefined | null>

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Query
  json?: unknown
  form?: FormData
  signal?: AbortSignal
  /** Kembalikan teks mentah (misalnya CSV) alih-alih JSON */
  raw?: boolean
}

/** Buang parameter kosong agar tidak ikut terkirim */
function cleanQuery(query: Query = {}) {
  return Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== ''))
}

/** Body JSON dari server, atau null bila bukan JSON (misalnya server mati di balik proxy) */
function parseBody<T>(data: unknown): ApiSuccess<T> | ApiFailure | null {
  try {
    const body: unknown = typeof data === 'string' ? JSON.parse(data) : data
    return body && typeof body === 'object' ? (body as ApiSuccess<T> | ApiFailure) : null
  } catch {
    return null
  }
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res: AxiosResponse<unknown>
  try {
    res = await trackSlow(
      http.request({
        url: path,
        method: opts.method ?? (opts.json !== undefined || opts.form ? 'POST' : 'GET'),
        params: cleanQuery(opts.query),
        // Axios mengatur Content-Type sendiri: JSON untuk objek, multipart untuk FormData
        data: opts.form ?? opts.json,
        responseType: opts.raw ? 'text' : 'json',
        signal: opts.signal,
      }),
    )
  } catch (err) {
    // Pembatalan lewat AbortSignal diteruskan sebagai AbortError
    if (axios.isCancel(err)) throw new DOMException('Permintaan dibatalkan', 'AbortError')
    throw new ApiError('NETWORK_ERROR')
  }

  const succeeded = res.status >= 200 && res.status < 300
  if (opts.raw && succeeded) return res.data as T

  const body = parseBody<T>(res.data)

  if (!succeeded || !body || body.success === false) {
    const failure = body && body.success === false ? body.error : null
    const code = (failure?.code as ApiErrorCode | undefined) ?? (res.status >= 500 || !body ? 'NETWORK_ERROR' : 'INTERNAL_ERROR')
    const error = new ApiError(code in ERROR_MESSAGE ? code : 'INTERNAL_ERROR', failure?.message, failure?.fields)
    if (res.status === 401 && path.startsWith('/admin/') && path !== '/admin/auth/login') {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    throw error
  }
  return body.data
}
