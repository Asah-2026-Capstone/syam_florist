// Notifikasi WhatsApp lewat gateway (rujukan: Fonnte). Setiap pengiriman dicatat di WhatsappLog.
// Pengiriman otomatis berjalan di latar belakang sehingga kegagalan gateway tidak menghambat pesanan.
import { env } from '../config/env'
import { prisma } from '../lib/prisma'

export interface WaMessage {
  orderId: string | null
  target: string
  message: string
}

export type WaResult = { ok: true; attempt: number } | { ok: false; attempt: number; reason: string }

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function sendOnce(target: string, message: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  if (!env.WA_GATEWAY_TOKEN) return { ok: false, reason: 'WA_GATEWAY_TOKEN belum diisi di server.' }
  try {
    const res = await fetch(env.WA_GATEWAY_BASE_URL, {
      method: 'POST',
      headers: { Authorization: env.WA_GATEWAY_TOKEN },
      body: new URLSearchParams({ target, message, countryCode: '62' }),
      signal: AbortSignal.timeout(15_000),
    })
    const body = (await res.json().catch(() => null)) as { status?: boolean; reason?: string } | null
    if (res.ok && body?.status === true) return { ok: true }
    return { ok: false, reason: body?.reason ?? `Gateway membalas HTTP ${res.status}.` }
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'Gateway tidak dapat dihubungi.' }
  }
}

/** Kirim satu pesan dengan percobaan ulang, lalu catat hasil akhirnya di WhatsappLog */
export async function deliverWhatsapp(msg: WaMessage, maxAttempts = 1 + env.WA_RETRY_MAX): Promise<WaResult> {
  let attempt = 0
  let result: Awaited<ReturnType<typeof sendOnce>>
  for (;;) {
    attempt++
    result = await sendOnce(msg.target, msg.message)
    // Tanpa token, mencoba ulang tidak akan mengubah hasil
    if (result.ok || !env.WA_GATEWAY_TOKEN || attempt >= maxAttempts) break
    await sleep(env.WA_RETRY_DELAY_MS)
  }
  await prisma.whatsappLog.create({
    data: { orderId: msg.orderId, target: msg.target, message: msg.message, status: result.ok ? 'TERKIRIM' : 'GAGAL', attempt },
  })
  if (!result.ok) {
    console.warn(`[wa] gagal ke ${msg.target} setelah ${attempt} percobaan: ${result.reason}`)
    return { ok: false, attempt, reason: result.reason }
  }
  return { ok: true, attempt }
}

const pending = new Set<Promise<unknown>>()

/** Antrekan pesan tanpa menunggu hasilnya (tidak memblokir respons API) */
export function queueWhatsapp(messages: (WaMessage | null)[]) {
  for (const msg of messages) {
    if (!msg?.target) continue
    const job: Promise<unknown> = deliverWhatsapp(msg)
      .catch((err) => console.error('[wa] gagal mencatat notifikasi:', err))
      .finally(() => pending.delete(job))
    pending.add(job)
  }
}

/** Tunggu seluruh antrean selesai (dipakai pengujian dan saat server dimatikan) */
export async function flushWhatsapp() {
  while (pending.size > 0) await Promise.all([...pending])
}
