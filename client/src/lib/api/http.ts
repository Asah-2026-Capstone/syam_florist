// Klien HTTP ke backend Express. Respons mengikuti format PRD: { success, data } atau { success:false, error }.
import type { ApiFailure, ApiSuccess } from '@shared/api-types'
import { trackSlow } from './connection'
import { ApiError, ERROR_MESSAGE, type ApiErrorCode } from './errors'

const BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')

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

function buildUrl(path: string, query?: Query) {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  }
  const qs = params.toString()
  return `${BASE}${path}${qs ? `?${qs}` : ''}`
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  let res: Response
  try {
    res = await trackSlow(
      fetch(buildUrl(path, opts.query), {
        method: opts.method ?? (opts.json !== undefined || opts.form ? 'POST' : 'GET'),
        credentials: 'include',
        headers: opts.json !== undefined ? { 'Content-Type': 'application/json' } : undefined,
        body: opts.form ?? (opts.json !== undefined ? JSON.stringify(opts.json) : undefined),
        signal: opts.signal,
      }),
    )
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err
    throw new ApiError('NETWORK_ERROR')
  }

  if (opts.raw && res.ok) return (await res.text()) as T

  let body: ApiSuccess<T> | ApiFailure | null = null
  try {
    body = await res.json()
  } catch {
    // respons bukan JSON (misalnya server mati di balik proxy)
  }

  if (!res.ok || !body || body.success === false) {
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
