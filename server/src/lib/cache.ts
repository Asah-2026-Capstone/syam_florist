// Cache memori sederhana untuk data katalog publik (PRD: 60 detik, dihapus saat admin mengubah produk).
import { env } from '../config/env'

const store = new Map<string, { value: unknown; expires: number }>()

export async function cached<T>(key: string, load: () => Promise<T>, ttlSeconds = env.CACHE_TTL_SECONDS): Promise<T> {
  const hit = store.get(key)
  if (hit && hit.expires > Date.now()) return hit.value as T
  const value = await load()
  store.set(key, { value, expires: Date.now() + ttlSeconds * 1000 })
  return value
}

export function invalidateCatalog() {
  for (const key of store.keys()) if (key.startsWith('catalog:')) store.delete(key)
}
