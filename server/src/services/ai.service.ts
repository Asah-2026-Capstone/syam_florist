// Rekomendasi bunga: sistem hibrida milik tim Gen AI (folder Gen-AI-main/model, layanan FastAPI).
// 1. POST /predict-need (model klasifikasi): acara, confidence, anggaran, dan keputusan fallback.
//    Pertanyaan di luar konteks berhenti di sini.
// 2. Express (file ini): memetakan label ke acara katalog, lalu mengambil maksimal
//    AI_MAX_RECOMMENDATIONS produk yang terpublikasi, tersedia, dan harganya <= anggaran.
// 3. POST /generate-reply (Gemini): menulis kalimat pembuka serta makna bunga & alasan cocok
//    untuk produk yang SUDAH dipilih. Gemini tidak memilih produk.
//    Gemini gagal/lambat/kuota habis → layanan AI membalas teks cadangan; layanan mati → deskripsi database.
// 4. Bila pertanyaan menyebut nama bunga ("yang ada lily-nya"), bunga itu dicocokkan dengan stok bunga
//    satuan pesanan custom (ai-custom.ts) dan disarankan sebagai buket custom. Saran ini tetap muncul walau
//    acaranya tidak terbaca atau layanan model sedang mati.
// Setiap permintaan dicatat beserta hasilnya di AiQueryLog (IP di-hash).
import crypto from 'node:crypto'
import { z } from 'zod'
import type { Prisma } from '@prisma/client'
import type { AiCustomSuggestion, AiRecommendationResult, AiRecommendedProduct, Occasion, Product } from '@shared/types'
import { formatRupiah } from '@shared/format'
import { CATEGORY_LABEL } from '@shared/labels'
import { env } from '../config/env'
import { AppError } from '../lib/errors'
import { prisma } from '../lib/prisma'
import { toProduct } from '../lib/serialize'
import { matchCustomFlowers } from './ai-custom'

const NOTE = 'Rekomendasi ini bersifat saran. Ketersediaan bunga akan kami konfirmasi saat pemesanan.'
const FALLBACK_MESSAGE =
  'Maaf kak, boleh diceritakan bunganya untuk acara apa? Misalnya wisuda, ulang tahun, atau pernikahan.'

/**
 * Label model → acara di katalog. Label model harus sama dengan GET /labels di layanan AI.
 * "Romantis" memakai acara Anniversary (buket romantis ikut ditandai Anniversary),
 * "Penyemangat" (teman sakit, butuh semangat) memakai produk acara Umum.
 */
export const EVENT_TO_OCCASION: Record<string, Occasion> = {
  Wisuda: 'WISUDA',
  Sidang: 'SIDANG',
  'Ulang Tahun': 'ULANG_TAHUN',
  Romantis: 'ANNIVERSARY',
  Pernikahan: 'PERNIKAHAN',
  Peresmian: 'GRAND_OPENING',
  Dukacita: 'DUKA',
  Penyemangat: 'UMUM',
}

const predictOutput = z.object({
  predicted_event: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  fallback_used: z.boolean(),
  max_budget: z.number().int().nonnegative().nullable(),
  message: z.string().max(500).optional(),
})

const replyOutput = z.object({
  pembuka: z.string().max(600),
  produk: z
    .array(
      z.object({
        id: z.string(),
        makna_bunga: z.string().max(600).nullable(),
        alasan_cocok: z.string().max(800).nullable(),
        deskripsi: z.string().max(1500),
        source: z.string(),
      }),
    )
    .max(10),
  /** gemini | cache | cadangan */
  source: z.string(),
  error_code: z.string().nullable().optional(),
})

type Reply = z.infer<typeof replyOutput>
type Prediction = z.infer<typeof predictOutput>

/** Data riwayat yang dikumpulkan selama proses, lalu disimpan sekali di akhir */
interface LogData {
  success: boolean
  eventLabel?: string
  confidence?: number
  maxBudget?: number | null
  productIds?: string[]
  intro?: string
  descriptions?: Prisma.InputJsonValue
  textSource?: string
  errorCode?: string
}

function hashIp(ip: string) {
  return crypto.createHash('sha256').update(`${ip}:${env.JWT_SECRET}`).digest('hex').slice(0, 32)
}

/** POST JSON ke layanan AI dengan batas waktu. Melempar error mentah (AbortError, TypeError, dll.). */
async function postJson(path: string, body: unknown, timeoutMs: number) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(`${env.AI_SERVICE_URL}${path}`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } finally {
    clearTimeout(timer)
  }
}

async function predictNeed(message: string) {
  try {
    const res = await postJson('/predict-need', { message }, env.AI_TIMEOUT_MS)
    // 400/422 dari model: teks hanya berisi simbol/emoji
    if (res.status === 400 || res.status === 422) {
      throw new AppError('VALIDATION_ERROR', 'Tulis kebutuhan Anda dengan kata-kata, misalnya "buket untuk wisuda teman".')
    }
    if (!res.ok) {
      console.warn(`[ai] /predict-need HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`)
      throw new AppError('AI_UNAVAILABLE')
    }
    const parsed = predictOutput.safeParse(await res.json())
    if (!parsed.success) {
      console.warn('[ai] respons /predict-need tidak sesuai kontrak')
      throw new AppError('AI_UNAVAILABLE')
    }
    return parsed.data
  } catch (err) {
    if (err instanceof AppError) throw err
    if (err instanceof Error && err.name === 'AbortError') throw new AppError('AI_TIMEOUT')
    console.warn('[ai] gagal menghubungi layanan AI:', err instanceof Error ? err.message : err)
    throw new AppError('AI_UNAVAILABLE')
  }
}

/** Teks Gemini untuk produk terpilih. null bila layanan teks tidak bisa dipakai (produk tetap tampil). */
async function generateReply(message: string, eventLabel: string, products: Product[]): Promise<Reply | null> {
  try {
    const res = await postJson(
      '/generate-reply',
      {
        message,
        predicted_event: eventLabel,
        products: products.map((p) => ({
          id: p.id,
          nama: p.name.slice(0, 120),
          kategori: CATEGORY_LABEL[p.category],
          deskripsi: p.description.slice(0, 1000),
        })),
      },
      env.AI_REPLY_TIMEOUT_MS,
    )
    if (!res.ok) {
      console.warn(`[ai] /generate-reply HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`)
      return null
    }
    const parsed = replyOutput.safeParse(await res.json())
    if (!parsed.success) {
      console.warn('[ai] respons /generate-reply tidak sesuai kontrak')
      return null
    }
    return parsed.data
  } catch (err) {
    console.warn('[ai] /generate-reply gagal:', err instanceof Error ? err.message : err)
    return null
  }
}

function databaseItem(product: Product): AiRecommendedProduct {
  return { product, meaning: null, reason: null, description: product.description, source: 'database' }
}

/** Gabungkan produk dari database dengan teks dari layanan AI, mengikuti id dan urutan produk */
function mergeTexts(products: Product[], reply: Reply | null): AiRecommendedProduct[] {
  const byId = new Map((reply?.produk ?? []).map((t) => [t.id, t]))
  return products.map((product) => {
    const text = byId.get(product.id)
    if (!text || !text.deskripsi.trim()) return databaseItem(product)
    const fromGemini = text.source === 'gemini'
    return {
      product,
      meaning: fromGemini ? text.makna_bunga : null,
      reason: fromGemini ? text.alasan_cocok : null,
      description: text.deskripsi,
      source: fromGemini ? 'gemini' : 'database',
    }
  })
}

/** Hasil yang hanya berisi saran custom: acara tidak terbaca, tetapi pertanyaan menyebut nama bunga */
function customOnly(custom: AiCustomSuggestion, prediction: Prediction | null, log: LogData): AiRecommendationResult {
  const names = custom.flowers.map((f) => f.name)
  const intro =
    names.length > 0
      ? `Ingin buket dengan ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} dan ${names[names.length - 1]}`}? Kami bisa merangkainya khusus untuk Anda.`
      : 'Maaf, bunga yang Anda cari belum tersedia saat ini.'
  log.intro = intro
  log.textSource = 'custom'
  log.descriptions = {
    custom: custom.flowers.map((f) => ({ flowerId: f.id, colorId: f.color.id })),
    unavailable: custom.unavailable,
  }
  log.success = true
  return {
    eventLabel: null,
    occasion: null,
    confidence: prediction?.confidence ?? null,
    maxBudget: prediction?.max_budget ?? null,
    overBudget: false,
    intro,
    items: [],
    generated: false,
    custom,
    note: NOTE,
  }
}

export async function recommend(question: string, ip: string): Promise<AiRecommendationResult> {
  const started = Date.now()
  const log: LogData = { success: false }
  try {
    const custom = await matchCustomFlowers(question)
    let prediction: Prediction | null
    try {
      prediction = await predictNeed(question)
    } catch (err) {
      // Layanan model mati/lambat, tetapi bunga disebut: saran custom tetap bisa diberikan
      if (!custom || !(err instanceof AppError) || (err.code !== 'AI_UNAVAILABLE' && err.code !== 'AI_TIMEOUT')) throw err
      log.errorCode = err.code
      return customOnly(custom, null, log)
    }
    log.confidence = prediction.confidence
    log.maxBudget = prediction.max_budget
    // Confidence di bawah ambang (kalimat tidak jelas atau di luar topik): sarankan custom bila bunga disebut,
    // selain itu minta pelanggan memperjelas
    if (prediction.fallback_used || !prediction.predicted_event) {
      log.errorCode = 'LOW_CONFIDENCE'
      if (custom) return customOnly(custom, prediction, log)
      throw new AppError('VALIDATION_ERROR', prediction.message || FALLBACK_MESSAGE)
    }
    const eventLabel = prediction.predicted_event
    log.eventLabel = eventLabel
    const occasion = EVENT_TO_OCCASION[eventLabel]
    if (!occasion) {
      console.warn(`[ai] label model "${eventLabel}" belum dipetakan ke acara katalog`)
      log.errorCode = 'UNKNOWN_LABEL'
      throw new AppError('AI_UNAVAILABLE')
    }

    const budget = prediction.max_budget
    const base = { isPublished: true, isAvailable: true, occasions: { has: occasion } }
    const take = env.AI_MAX_RECOMMENDATIONS
    let rows = await prisma.product.findMany({
      where: budget != null ? { ...base, price: { lte: budget } } : base,
      orderBy: [{ soldCount: 'desc' }, { price: 'asc' }],
      take,
    })
    // Tidak ada yang masuk anggaran: tampilkan yang termurah untuk acara itu, dengan keterangan
    let overBudget = false
    if (rows.length === 0 && budget != null) {
      rows = await prisma.product.findMany({ where: base, orderBy: { price: 'asc' }, take })
      overBudget = rows.length > 0
    }
    const products = rows.map(toProduct)
    log.productIds = products.map((p) => p.id)

    // Gemini hanya dipanggil bila ada produk; gagal pun produk tetap tampil
    const reply = products.length > 0 ? await generateReply(question, eventLabel, products) : null
    const items = mergeTexts(products, reply)
    const generated = items.some((i) => i.source === 'gemini')

    const budgetText = budget != null ? formatRupiah(budget) : null
    const intro =
      products.length === 0
        ? `Belum ada produk siap jadi untuk momen ${eventLabel}. Anda bisa memesan rangkaian custom sesuai keinginan.`
        : overBudget
          ? `Belum ada produk untuk momen ${eventLabel} di bawah ${budgetText}. Berikut pilihan dengan harga terdekat.`
          : generated && reply?.pembuka
            ? reply.pembuka
            : `Rekomendasi terbaik untuk momen ${eventLabel}${budgetText ? ` dengan anggaran hingga ${budgetText}` : ''}.`

    log.intro = intro
    log.textSource = products.length === 0 ? undefined : reply ? reply.source : 'tidak_tersedia'
    log.errorCode = reply?.error_code ?? (products.length > 0 && !reply ? 'REPLY_UNAVAILABLE' : undefined)
    log.descriptions = items.map((i) => ({
      productId: i.product.id,
      makna: i.meaning,
      alasan: i.reason,
      deskripsi: i.description.slice(0, 600),
      source: i.source,
    }))
    log.success = true

    return {
      eventLabel,
      occasion,
      confidence: prediction.confidence,
      maxBudget: budget,
      overBudget,
      intro,
      items,
      generated,
      custom,
      note: NOTE,
    }
  } catch (err) {
    if (err instanceof AppError && !log.errorCode) log.errorCode = err.code
    throw err
  } finally {
    await prisma.aiQueryLog
      .create({
        data: {
          ipHash: hashIp(ip),
          question: question.slice(0, 300),
          durationMs: Date.now() - started,
          ...log,
          maxBudget: log.maxBudget ?? undefined,
        },
      })
      .catch((e: unknown) => console.warn('[ai] log gagal disimpan', e))
  }
}
