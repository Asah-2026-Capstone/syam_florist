// Rekomendasi bunga dengan Google Gemini (PRD Bab 6 B).
// - AI hanya menerima daftar produk yang tersedia & terpublikasi, dan setiap productId divalidasi ulang di server.
// - Batas waktu AI_TIMEOUT_MS; gagal/lambat/kuota habis → pesan ramah.
// - Hasil tidak disimpan; hanya jumlah pemanggilan (AiQueryLog, IP di-hash).
import crypto from 'node:crypto'
import { z } from 'zod'
import type { AiRecommendationResult, Product } from '@shared/types'
import { CATEGORY_LABEL, OCCASION_LABEL } from '@shared/labels'
import { env } from '../config/env'
import { AppError } from '../lib/errors'
import { prisma } from '../lib/prisma'
import { toProduct } from '../lib/serialize'

const NOTE = 'Rekomendasi ini bersifat saran. Ketersediaan bunga akan kami konfirmasi saat pemesanan.'
const OFF_TOPIC =
  'Maaf, kami hanya bisa membantu pertanyaan seputar bunga, acara, dan pesanan di Syam Florist. Coba tanyakan, misalnya, "bunga untuk wisuda".'

const SYSTEM_INSTRUCTION = `Anda adalah asisten toko bunga "Syam Florist" di Depok. Jawab dalam Bahasa Indonesia yang hangat, sopan, dan singkat, memakai sapaan "Anda".
Tugas: dari pertanyaan pelanggan, sarankan MAKSIMAL 3 jenis bunga yang cocok untuk acara/kebutuhannya.
Untuk setiap jenis bunga isi:
- flowerName: nama jenis bunga (contoh "Mawar Merah", "Lili Casablanca").
- definition: satu kalimat singkat tentang bunga itu.
- reason: satu-dua kalimat makna atau alasan cocok untuk acara tersebut.
- productId: ID SATU produk dari KATALOG yang paling relevan dengan bunga itu. WAJIB persis salah satu ID di katalog. Kosongkan ("") bila tidak ada yang cocok. Jangan mengarang ID.
- productReason: satu kalimat alasan produk itu cocok, kosongkan bila productId kosong.
intro: satu kalimat pembuka ramah khas toko.
relevant: false bila pertanyaan TIDAK berkaitan dengan bunga, hadiah, acara, ucapan, atau toko bunga; selain itu true.
Jangan menyebut harga, jangan menjanjikan stok, jangan memakai produk di luar katalog.`

const responseSchema = {
  type: 'OBJECT',
  properties: {
    relevant: { type: 'BOOLEAN' },
    intro: { type: 'STRING' },
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          flowerName: { type: 'STRING' },
          definition: { type: 'STRING' },
          reason: { type: 'STRING' },
          productId: { type: 'STRING' },
          productReason: { type: 'STRING' },
        },
        required: ['flowerName', 'definition', 'reason', 'productId'],
      },
    },
  },
  required: ['relevant', 'intro', 'items'],
}

const aiOutput = z.object({
  relevant: z.boolean(),
  intro: z.string().max(600).default(''),
  items: z
    .array(
      z.object({
        flowerName: z.string().min(1).max(80),
        definition: z.string().max(400).default(''),
        reason: z.string().max(600).default(''),
        productId: z.string().max(60).optional().default(''),
        productReason: z.string().max(400).optional().default(''),
      }),
    )
    .default([]),
})

function hashIp(ip: string) {
  return crypto.createHash('sha256').update(`${ip}:${env.JWT_SECRET}`).digest('hex').slice(0, 32)
}

async function callGemini(question: string, catalog: Product[]) {
  if (!env.GEMINI_API_KEY) throw new AppError('AI_UNAVAILABLE')
  const catalogText = catalog
    .map((p) =>
      JSON.stringify({
        id: p.id,
        nama: p.name,
        kategori: CATEGORY_LABEL[p.category],
        acara: p.occasions.map((o) => OCCASION_LABEL[o]),
        deskripsi: p.description.slice(0, 160),
      }),
    )
    .join('\n')

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS)
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: `KATALOG (satu produk per baris):\n${catalogText}\n\nPERTANYAAN PELANGGAN:\n${question}` }] }],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 1500,
          responseMimeType: 'application/json',
          responseSchema,
          // Model 2.5 Flash: matikan "thinking" agar respons cepat dan hemat kuota
          ...(env.GEMINI_MODEL.includes('2.5-flash') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      }),
    })
    if (!res.ok) {
      console.warn(`[ai] Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`)
      throw new AppError('AI_UNAVAILABLE')
    }
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
    const parsed = aiOutput.safeParse(JSON.parse(text))
    if (!parsed.success) throw new AppError('AI_UNAVAILABLE')
    return parsed.data
  } catch (err) {
    if (err instanceof AppError) throw err
    if (err instanceof Error && err.name === 'AbortError') throw new AppError('AI_TIMEOUT')
    console.warn('[ai] gagal memanggil Gemini:', err instanceof Error ? err.message : err)
    throw new AppError('AI_UNAVAILABLE')
  } finally {
    clearTimeout(timer)
  }
}

export async function recommend(question: string, ip: string): Promise<AiRecommendationResult> {
  const started = Date.now()
  let success = false
  try {
    const catalog = (await prisma.product.findMany({ where: { isPublished: true, isAvailable: true }, orderBy: { soldCount: 'desc' } })).map(toProduct)
    const output = await callGemini(question, catalog)
    if (!output.relevant) throw new AppError('VALIDATION_ERROR', OFF_TOPIC)

    // Validasi productId terhadap database: ID di luar katalog yang tersedia dibuang
    const byId = new Map(catalog.map((p) => [p.id, p]))
    const items = output.items.slice(0, env.AI_MAX_RECOMMENDATIONS).map((item) => {
      const product = byId.get(item.productId) ?? null
      return {
        flowerName: item.flowerName,
        definition: item.definition,
        reason: item.reason,
        product,
        productReason: product ? item.productReason || null : null,
      }
    })
    if (items.length === 0) throw new AppError('AI_UNAVAILABLE')
    success = true
    return { intro: output.intro, items, note: NOTE }
  } finally {
    await prisma.aiQueryLog
      .create({ data: { ipHash: hashIp(ip), question: question.slice(0, 300), success, durationMs: Date.now() - started } })
      .catch((e: unknown) => console.warn('[ai] log gagal disimpan', e))
  }
}
