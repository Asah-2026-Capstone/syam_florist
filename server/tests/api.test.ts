// Pengujian API end-to-end (PRD Task 2.13): skenario berhasil & gagal untuk setiap endpoint.
import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { addDays, pickupDateBounds, todayWib } from '@shared/dates'
import { createApp } from '../src/app'
import { env } from '../src/config/env'
import { prisma } from '../src/lib/prisma'
import { flushWhatsapp } from '../src/services/whatsapp.service'
import { TEST_ADMIN, TEST_SUPERADMIN } from './test-env'

const app = createApp()
// PNG 1x1 yang valid
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
const FAKE_JPG = Buffer.from('<?php echo "bukan gambar"; ?>')

const minDate = (type: 'PRODUK' | 'CUSTOM') => pickupDateBounds(type).min
const validOrder = (extra: Record<string, unknown> = {}) => ({
  type: 'PRODUK',
  items: [{ productId: 'prd_uji_harga_pasti', quantity: 1 }],
  customerName: 'Nadia Putri',
  customerPhone: '0812-3456-7890',
  pickupDate: minDate('PRODUK'),
  pickupTime: '10.30',
  method: 'AMBIL_TOKO',
  cardMessage: 'Selamat wisuda, Sarjana Hebat!',
  ...extra,
})

const CUSTOM_ITEM = {
  kind: 'BUKET',
  size: 'SEDANG',
  occasion: 'WISUDA',
  // "Bunga lain" diisi → harga belum pasti, pesanan menunggu harga dari admin
  stems: [
    { flowerId: 'flw_mawar', colorId: 'clr_putih', quantity: 5 },
    { flowerId: 'flw_aster', colorId: 'clr_merah_muda', quantity: 3 },
  ],
  otherFlowers: 'eucalyptus',
  wrapping: 'KERTAS_KREM',
  cardMessage: 'Selamat wisuda!',
}

const customOrder = (item: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) =>
  validOrder({
    type: 'CUSTOM',
    items: undefined,
    cardMessage: undefined,
    pickupDate: minDate('CUSTOM'),
    customItems: [{ ...CUSTOM_ITEM, ...item }],
    ...extra,
  })

async function adminAgent() {
  const agent = request.agent(app)
  const res = await agent.post('/api/admin/auth/login').send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
  expect(res.status).toBe(200)
  return agent
}

// Produk khusus pengujian, terpisah dari katalog asli toko: ada yang tersembunyi, habis, dan harga tetap
const TEST_PRODUCTS = [
  // Harga 350.000 tetap untuk skenario pengujian (harga katalog asli bisa berubah)
  { id: 'prd_uji_harga_pasti', name: 'Buket Mawar Merah Uji Harga Pasti', slug: 'buket-mawar-merah-uji-harga-pasti', category: 'BUKET_MAWAR', occasions: ['WISUDA'], price: 350000 },
  { id: 'prd_pastel_sidang', name: 'Buket Pastel Sidang Mungil', slug: 'buket-pastel-sidang-mungil', category: 'BUKET_MAWAR', occasions: ['SIDANG'], price: 175000 },
  { id: 'prd_mawar_oranye', name: 'Buket Mawar Oranye Sidang Ceria', slug: 'buket-mawar-oranye-sidang-ceria', category: 'BUKET_MAWAR', occasions: ['SIDANG'], price: 200000, isPublished: false },
  { id: 'prd_mawar_pink_ultah', name: 'Buket Mawar Pink Ulang Tahun', slug: 'buket-mawar-pink-ulang-tahun', category: 'BUKET_MAWAR', occasions: ['ULANG_TAHUN'], price: 225000 },
  { id: 'prd_buket_uang_nikah', name: 'Buket Uang Pernikahan', slug: 'buket-uang-pernikahan', category: 'BUKET_UANG', occasions: ['PERNIKAHAN'], price: 500000, isAvailable: false },
  { id: 'prd_lili_campur', name: 'Buket Lili Campur', slug: 'buket-lili-campur', category: 'BUKET_LILI', occasions: ['UMUM'], price: 250000, description: 'Lili casablanca dan lili oriental.' },
  { id: 'prd_casablanca_sidang', name: 'Buket Casablanca Sidang', slug: 'buket-casablanca-sidang', category: 'BUKET_LILI', occasions: ['SIDANG'], price: 300000 },
] as const

beforeAll(async () => {
  for (const p of TEST_PRODUCTS) {
    const data = {
      description: 'Produk khusus pengujian otomatis.',
      imageUrls: ['/images/products/buket-lily-pink-mewah.jpg'],
      isAvailable: true,
      isPublished: true,
      soldCount: 0,
      ...p,
      occasions: [...p.occasions],
    }
    await prisma.product.upsert({ where: { id: p.id }, update: data, create: data })
  }
})

afterEach(() => vi.restoreAllMocks())
afterAll(() => prisma.$disconnect())

describe('kesehatan & format error', () => {
  it('health check terhubung ke database', async () => {
    const res = await request(app).get('/api/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ success: true, data: { status: 'ok' } })
  })
  it('endpoint tidak dikenal → NOT_FOUND berformat PRD', async () => {
    const res = await request(app).get('/api/tidak-ada')
    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('NOT_FOUND')
    expect(typeof res.body.error.message).toBe('string')
  })
  it('JSON rusak → VALIDATION_ERROR', async () => {
    const res = await request(app).post('/api/orders').set('Content-Type', 'application/json').send('{rusak')
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })
  it('header keamanan Helmet terpasang', async () => {
    const res = await request(app).get('/api/products')
    expect(res.headers['x-content-type-options']).toBe('nosniff')
    expect(res.headers['x-powered-by']).toBeUndefined()
  })
})

describe('katalog publik', () => {
  it('hanya produk terpublikasi, tersedia lebih dulu', async () => {
    const res = await request(app).get('/api/products')
    expect(res.status).toBe(200)
    const items = res.body.data as { slug: string; isPublished: boolean; isAvailable: boolean }[]
    expect(items.length).toBeGreaterThan(5)
    expect(items.every((p) => p.isPublished)).toBe(true)
    expect(items.some((p) => p.slug === 'buket-mawar-oranye-sidang-ceria')).toBe(false)
    const firstSoldOut = items.findIndex((p) => !p.isAvailable)
    expect(items.slice(firstSoldOut).every((p) => !p.isAvailable)).toBe(true)
  })
  it('filter kategori + acara digabung, pencarian tidak peka huruf besar', async () => {
    const res = await request(app).get('/api/products').query({ category: 'BUKET_MAWAR', occasion: 'SIDANG' })
    const found = res.body.data as { slug: string; category: string; occasions: string[] }[]
    expect(found.every((p) => p.category === 'BUKET_MAWAR' && p.occasions.includes('SIDANG'))).toBe(true)
    expect(found.map((p) => p.slug)).toContain('buket-pastel-sidang-mungil')
    expect(found.map((p) => p.slug)).not.toContain('buket-mawar-oranye-sidang-ceria')
    const search = await request(app).get('/api/products').query({ q: 'CASABLANCA' })
    expect(search.body.data.length).toBeGreaterThanOrEqual(2)
  })
  it('filter tidak valid → VALIDATION_ERROR', async () => {
    const res = await request(app).get('/api/products').query({ category: 'BUKET_PALSU' })
    expect(res.status).toBe(400)
  })
  it('detail produk & 404', async () => {
    expect((await request(app).get('/api/products/buket-mawar-merah-uji-harga-pasti')).body.data.price).toBe(350000)
    // Katalog asli memakai daftar harga tim data: nama & harga baru, foto tetap
    expect((await request(app).get('/api/products/buket-mawar-merah-wisuda-elegan')).body.data).toMatchObject({
      name: 'Buket Bunga Wisuda – Mawar Merah Elegan',
      price: 50000,
      imageUrls: ['/images/products/buket-mawar-merah-wisuda-elegan.jpg'],
    })
    const hidden = await request(app).get('/api/products/buket-mawar-oranye-sidang-ceria')
    expect(hidden.status).toBe(404)
    expect(hidden.body.error.code).toBe('NOT_FOUND')
  })
  it('pengaturan toko publik tanpa data rekening', async () => {
    const res = await request(app).get('/api/settings')
    expect(res.body.data).toMatchObject({ dpPercent: 50 })
    expect(res.body.data.accountNo).toBeUndefined()
  })
})

describe('pemesanan', () => {
  it('validasi: tanggal hari ini, slot di luar jam, nomor WA salah, alamat kosong', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send(validOrder({ pickupDate: todayWib(), pickupTime: '07.30', customerPhone: '0712', method: 'DIANTAR' }))
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
    expect(Object.keys(res.body.error.fields)).toEqual(expect.arrayContaining(['pickupDate', 'pickupTime', 'customerPhone', 'deliveryAddress']))
  })
  it('custom minimal H+2 dan maksimal 60 hari', async () => {
    const tooSoon = await request(app).post('/api/orders').send(customOrder({}, { pickupDate: minDate('PRODUK') }))
    expect(tooSoon.body.error.fields.pickupDate).toMatch(/H\+2/)
    const tooLate = await request(app).post('/api/orders').send(validOrder({ pickupDate: addDays(todayWib(), 61) }))
    expect(tooLate.body.error.fields.pickupDate).toMatch(/60 hari/)
  })
  it('produk Habis ditolak dengan PRODUCT_UNAVAILABLE', async () => {
    const res = await request(app).post('/api/orders').send(validOrder({ items: [{ productId: 'prd_mawar_pink_ultah', quantity: 1 }, { productId: 'prd_buket_uang_nikah', quantity: 1 }] }))
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('PRODUCT_UNAVAILABLE')
    expect(res.body.error.fields).toHaveProperty(['items.1.productId'])
  })
  it('referensi gambar dari luar penyimpanan toko ditolak', async () => {
    const res = await request(app).post('/api/orders').send(validOrder({ referenceImageUrls: ['https://contoh.com/a.jpg'] }))
    expect(res.status).toBe(400)
  })

  let code = ''
  it('berhasil: kode JENIS-YYMMDD-XXXX, harga dari database, WA dinormalkan', async () => {
    const res = await request(app).post('/api/orders').send(validOrder({ items: [{ productId: 'prd_uji_harga_pasti', quantity: 2, unitPrice: 1000 }], totalPrice: 2000 }))
    expect(res.status).toBe(201)
    code = res.body.data.code
    expect(code).toMatch(/^BKT-\d{6}-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}$/)
    const order = await prisma.order.findUnique({ where: { code } })
    expect(order).toMatchObject({ unitPrice: 350000, totalPrice: 700000, customerPhone: '6281234567890', paymentStatus: 'MENUNGGU_PEMBAYARAN', orderStatus: 'MENUNGGU_KONFIRMASI' })
  })
  it('produk dari daftar harga tim data langsung Menunggu Pembayaran dengan harga yang tertera', async () => {
    const res = await request(app).post('/api/orders').send(validOrder({ items: [{ productId: 'prd_mawar_merah_wisuda', quantity: 2 }] }))
    expect(res.status).toBe(201)
    const order = await prisma.order.findUniqueOrThrow({ where: { code: res.body.data.code }, include: { items: true } })
    expect(order).toMatchObject({ paymentStatus: 'MENUNGGU_PEMBAYARAN', totalPrice: 100000 })
    expect(order.paymentDeadline).not.toBeNull()
    expect(order.items[0]).toMatchObject({ unitPrice: 50000 })
  })
  it('awalan kode mengikuti isi pesanan: papan, custom, campuran', async () => {
    const prefixOf = async (body: Record<string, unknown>) => {
      const res = await request(app).post('/api/orders').send(body)
      expect(res.status).toBe(201)
      return String(res.body.data.code).slice(0, 4)
    }
    expect(await prefixOf(validOrder({ items: [{ productId: 'prd_papan_grand_opening', quantity: 1 }] }))).toBe('PPN-')
    expect(await prefixOf(customOrder())).toBe('CST-')
    expect(await prefixOf(customOrder({}, { items: [{ productId: 'prd_lili_campur', quantity: 1 }] }))).toBe('CMP-')
    expect(
      await prefixOf(validOrder({ items: [{ productId: 'prd_lili_campur', quantity: 1 }, { productId: 'prd_papan_grand_opening', quantity: 1 }] })),
    ).toBe('CMP-')
    // Kode pesanan lama (SF-) tetap bisa dibuka
    expect((await request(app).get('/api/orders/SF-260612-K7P2')).status).toBe(200)
  })
  it('katalog: batas bayar tersimpan 15 menit sejak pesanan dibuat', async () => {
    const order = await prisma.order.findUniqueOrThrow({ where: { code } })
    expect(order.paymentDeadline!.getTime() - order.createdAt.getTime()).toBe(15 * 60_000)
  })
  it('ringkasan pesanan berisi rekening dan DP 50%', async () => {
    const res = await request(app).get(`/api/orders/${code.toLowerCase()}`)
    expect(res.status).toBe(200)
    expect(res.body.data.dpAmount).toBe(350000)
    expect(res.body.data.setting.accountNo).toBeTruthy()
    expect((await request(app).get('/api/orders/SF-000000-ZZZZ')).status).toBe(404)
    expect((await request(app).get('/api/orders/bukan-kode')).status).toBe(400)
  })
  it('cek status: nomor salah ditolak, nomor benar berhasil', async () => {
    const wrong = await request(app).post(`/api/orders/${code}/check`).send({ phone: '081299999999' })
    expect(wrong.status).toBe(404)
    const right = await request(app).post(`/api/orders/${code}/check`).send({ phone: '6281234567890' })
    expect(right.status).toBe(200)
    expect(right.body.data.timeline[0].label).toBe('Pesanan dibuat')
  })
  it('bukti transfer: file palsu ditolak, gambar asli diterima → menunggu verifikasi', async () => {
    const fake = await request(app)
      .post(`/api/orders/${code}/proofs`)
      .field('amount', '350000')
      .field('transferAt', todayWib())
      .attach('file', FAKE_JPG, { filename: 'bukti.jpg', contentType: 'image/jpeg' })
    expect(fake.status).toBe(400)
    expect(fake.body.error.code).toBe('UPLOAD_FAILED')
    const future = await request(app)
      .post(`/api/orders/${code}/proofs`)
      .field('amount', '350000')
      .field('transferAt', addDays(todayWib(), 1))
      .attach('file', PNG, { filename: 'bukti.png', contentType: 'image/png' })
    expect(future.status).toBe(400)
    const ok = await request(app)
      .post(`/api/orders/${code}/proofs`)
      .field('amount', '350000')
      .field('transferAt', todayWib())
      .attach('file', PNG, { filename: 'bukti.png', contentType: 'image/png' })
    expect(ok.status).toBe(201)
    const summary = await request(app).get(`/api/orders/${code}`)
    expect(summary.body.data.awaitingVerification).toBe(true)
    expect(summary.body.data.order.paymentStatus).toBe('MENUNGGU_PEMBAYARAN')
  })
  it('unggah referensi: maksimal 3 file', async () => {
    const ok = await request(app).post('/api/uploads/references').attach('files', PNG, { filename: 'a.png', contentType: 'image/png' })
    expect(ok.status).toBe(201)
    expect(ok.body.data.urls[0]).toMatch(/^\/api\/files\/references\//)
    let tooMany = request(app).post('/api/uploads/references')
    for (let i = 0; i < 4; i++) tooMany = tooMany.attach('files', PNG, { filename: `${i}.png`, contentType: 'image/png' })
    expect((await tooMany).status).toBe(400)
    const withRef = await request(app).post('/api/orders').send(validOrder({ referenceImageUrls: ok.body.data.urls }))
    expect(withRef.status).toBe(201)
  })
})

describe('rekomendasi AI (layanan model + Gemini)', () => {
  // Layanan AI FastAPI dipalsukan per endpoint; kontrak mengikuti Gen-AI-main/model/README.md Bab 7
  // dan Fitur-Balasan-Gemini/README.md. /generate-reply default: gagal (produk tetap tampil, teks dari database).
  type ReplyFn = (body: { message: string; predicted_event: string; products: { id: string; nama: string }[] }) => Response
  const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status })
  const modelReply = (payload: Record<string, unknown>, status = 200, reply: ReplyFn = () => json({ detail: 'mati' }, 503)) =>
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
      const body = JSON.parse(String((init as RequestInit).body))
      if (String(url).endsWith('/generate-reply')) return reply(body)
      return json({ status: 'ok', ...payload }, status)
    })
  const productsOf = (data: { items: { product: { id: string; price: number; occasions: string[]; isAvailable: boolean } }[] }) =>
    data.items.map((i) => i.product)
  const prediction = (event: string | null, budget: number | null, confidence = 0.82) => ({
    predicted_event: event,
    confidence,
    fallback_used: event === null,
    max_budget: budget,
    message: event ? `Rekomendasi terbaik untuk momen ${event}.` : 'Maaf kak, boleh diceritakan bunganya untuk acara apa?',
  })

  it('berhasil: produk sesuai acara, tersedia, terpublikasi, dan di bawah anggaran (maks. 3)', async () => {
    modelReply(prediction('Sidang', 180_000))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'buat temen sidang skripsi budget 180rb' })
    expect(res.status).toBe(200)
    const data = res.body.data
    expect(data).toMatchObject({ eventLabel: 'Sidang', occasion: 'SIDANG', maxBudget: 180_000, overBudget: false, confidence: 0.82 })
    expect(data.intro).toMatch(/Sidang.*Rp\s?180\.000/)
    expect(data.note).toMatch(/bersifat saran/)
    const products = productsOf(data)
    expect(products.length).toBeGreaterThan(0)
    expect(products.length).toBeLessThanOrEqual(3)
    for (const p of products) {
      expect(p.occasions).toContain('SIDANG')
      expect(p.price).toBeLessThanOrEqual(180_000)
      expect(p.isAvailable).toBe(true)
    }
    expect(products.map((p) => p.id)).not.toContain('prd_mawar_oranye') // tersembunyi
    // Layanan teks mati: produk tetap tampil dengan deskripsi database
    expect(data.generated).toBe(false)
    expect(data.items.every((i: { source: string; meaning: unknown }) => i.source === 'database' && i.meaning === null)).toBe(true)
    // Pertanyaan diteruskan apa adanya ke endpoint /predict-need
    const [url, init] = vi.mocked(fetch).mock.calls[0]
    expect(String(url)).toMatch(/\/predict-need$/)
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({ message: 'buat temen sidang skripsi budget 180rb' })
  })
  it('label model dipetakan ke acara katalog; tanpa anggaran tidak memfilter harga', async () => {
    modelReply(prediction('Penyemangat', null))
    const umum = await request(app).post('/api/ai/recommendations').send({ question: 'sahabat lagi dirawat di rumah sakit' })
    expect(umum.status).toBe(200)
    expect(umum.body.data).toMatchObject({ occasion: 'UMUM', maxBudget: null, overBudget: false })
    expect(productsOf(umum.body.data).every((p) => p.occasions.includes('UMUM'))).toBe(true)

    vi.restoreAllMocks()
    modelReply(prediction('Romantis', null))
    const romantis = await request(app).post('/api/ai/recommendations').send({ question: 'mau kasih bunga buat pacar' })
    expect(romantis.body.data.occasion).toBe('ANNIVERSARY')
  })
  it('tidak ada produk di bawah anggaran → tampilkan termurah untuk acara itu dengan keterangan', async () => {
    modelReply(prediction('Pernikahan', 10_000))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'teman akad minggu depan budget 10rb' })
    expect(res.status).toBe(200)
    const data = res.body.data
    expect(data.overBudget).toBe(true)
    expect(data.intro).toMatch(/di bawah Rp\s?10\.000/)
    const prices = productsOf(data).map((p) => p.price)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
    expect(productsOf(data).map((p) => p.id)).not.toContain('prd_buket_uang_nikah') // habis
  })
  it('Gemini menulis pembuka, makna, dan alasan untuk produk terpilih; urutan & id dari database', async () => {
    const sent: Parameters<ReplyFn>[0][] = []
    modelReply(prediction('Sidang', null), 200, (body) => {
      sent.push(body)
      const [first, ...rest] = body.products
      return json({
        status: 'ok',
        pembuka: 'Selamat buat temannya yang sidang kak, ini pilihannya.',
        // Urutan dibalik, ada id asing, dan produk pertama memakai teks cadangan
        produk: [
          ...rest.map((p) => ({ id: p.id, nama: p.nama, makna_bunga: `Makna ${p.id}`, alasan_cocok: `Alasan ${p.id}`, deskripsi: `Makna ${p.id} Alasan ${p.id}`, source: 'gemini' })),
          { id: 'prd_karangan_ai', nama: 'x', makna_bunga: 'x', alasan_cocok: 'x', deskripsi: 'x', source: 'gemini' },
          { id: first.id, nama: first.nama, makna_bunga: null, alasan_cocok: null, deskripsi: 'Deskripsi database tanpa harga.', source: 'database' },
        ],
        source: 'gemini',
        fallback_used: false,
        error_code: null,
        waktu_detik: 1.2,
      })
    })
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'teman baru selesai sidang skripsi' })
    expect(res.status).toBe(200)
    const data = res.body.data
    // Gemini hanya menerima produk pilihan backend, tanpa harga
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({ message: 'teman baru selesai sidang skripsi', predicted_event: 'Sidang' })
    expect(sent[0].products.map((p) => p.id)).toEqual(productsOf(data).map((p) => p.id))
    expect(JSON.stringify(sent[0])).not.toMatch(/price|harga/)

    expect(data.generated).toBe(true)
    expect(data.intro).toBe('Selamat buat temannya yang sidang kak, ini pilihannya.')
    expect(data.items).toHaveLength(productsOf(data).length)
    const [first, ...rest] = data.items
    expect(first).toMatchObject({ meaning: null, reason: null, description: 'Deskripsi database tanpa harga.', source: 'database' })
    for (const it of rest) {
      expect(it).toMatchObject({ meaning: `Makna ${it.product.id}`, reason: `Alasan ${it.product.id}`, source: 'gemini' })
    }
    expect(JSON.stringify(data)).not.toContain('prd_karangan_ai')

    // Riwayat hasil tersimpan di database
    const log = await prisma.aiQueryLog.findFirstOrThrow({ where: { question: 'teman baru selesai sidang skripsi' }, orderBy: { createdAt: 'desc' } })
    expect(log).toMatchObject({ success: true, eventLabel: 'Sidang', confidence: 0.82, textSource: 'gemini', errorCode: null, intro: data.intro })
    expect(log.productIds).toEqual(productsOf(data).map((p) => p.id))
    expect(log.descriptions).toEqual(
      data.items.map((i: { product: { id: string }; meaning: string | null; reason: string | null; description: string; source: string }) => ({
        productId: i.product.id, makna: i.meaning, alasan: i.reason, deskripsi: i.description, source: i.source,
      })),
    )
  })
  it('Gemini gagal (kuota habis) → teks cadangan, alasannya tercatat; respons teks rusak → deskripsi database', async () => {
    modelReply(prediction('Wisuda', null), 200, (body) =>
      json({
        status: 'ok',
        pembuka: 'Ini rekomendasi bunga yang cocok untuk kakak:',
        produk: body.products.map((p) => ({ id: p.id, nama: p.nama, makna_bunga: null, alasan_cocok: null, deskripsi: 'Teks cadangan.', source: 'database' })),
        source: 'cadangan',
        fallback_used: true,
        error_code: 'GEMINI_QUOTA_EXCEEDED',
        waktu_detik: 0,
      }),
    )
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'buket wisuda adik cadangan' })
    expect(res.status).toBe(200)
    expect(res.body.data.generated).toBe(false)
    expect(res.body.data.intro).toMatch(/^Rekomendasi terbaik untuk momen Wisuda/)
    expect(res.body.data.items.every((i: { description: string }) => i.description === 'Teks cadangan.')).toBe(true)
    const log = await prisma.aiQueryLog.findFirstOrThrow({ where: { question: 'buket wisuda adik cadangan' } })
    expect(log).toMatchObject({ success: true, textSource: 'cadangan', errorCode: 'GEMINI_QUOTA_EXCEEDED' })

    vi.restoreAllMocks()
    modelReply(prediction('Wisuda', null), 200, () => json({ rusak: true }))
    const broken = await request(app).post('/api/ai/recommendations').send({ question: 'buket wisuda adik rusak' })
    expect(broken.status).toBe(200)
    for (const it of broken.body.data.items) expect(it.description).toBe(it.product.description)
    expect(await prisma.aiQueryLog.findFirstOrThrow({ where: { question: 'buket wisuda adik rusak' } })).toMatchObject({
      textSource: 'tidak_tersedia',
      errorCode: 'REPLY_UNAVAILABLE',
    })
  })
  it('confidence di bawah ambang (fallback) → 400 dengan pesan dari model', async () => {
    modelReply(prediction(null, null, 0.19))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'resep nasi goreng enak' })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
    expect(res.body.error.message).toMatch(/acara apa/)
    expect(await prisma.aiQueryLog.findFirstOrThrow({ where: { question: 'resep nasi goreng enak' }, orderBy: { createdAt: 'desc' } })).toMatchObject({
      success: false,
      eventLabel: null,
      confidence: 0.19,
      errorCode: 'LOW_CONFIDENCE',
      productIds: [],
    })
  })
  it('menyebut bunga tanpa acara jelas → saran buket custom dari stok bunga satuan (bukan 400)', async () => {
    modelReply(prediction(null, null, 0.31))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'saya mau bunga yang ada lily nya' })
    expect(res.status).toBe(200)
    const data = res.body.data
    expect(data).toMatchObject({ eventLabel: null, occasion: null, confidence: 0.31, items: [], generated: false })
    expect(data.custom.flowers).toEqual([
      { id: 'flw_lili', name: 'Lily', meaning: 'Ketulusan', illustrationKey: 'lili', pricePerStem: 150_000, color: { id: 'clr_putih', name: 'Putih', hex: '#FFFDF8' } },
    ])
    expect(data.custom.unavailable).toEqual([])
    expect(data.custom.message).toMatch(/Lily \(Rp\s?150\.000\/tangkai\)/)
    expect(data.intro).toMatch(/Lily/)
    expect(await prisma.aiQueryLog.findFirstOrThrow({ where: { question: 'saya mau bunga yang ada lily nya' }, orderBy: { createdAt: 'desc' } })).toMatchObject({
      success: true,
      textSource: 'custom',
      errorCode: 'LOW_CONFIDENCE',
      descriptions: { custom: [{ flowerId: 'flw_lili', colorId: 'clr_putih' }], unavailable: [] },
    })
  })
  it('acara jelas + bunga disebut → produk katalog tetap tampil, ditambah saran custom dengan warna yang disebut', async () => {
    modelReply(prediction('Wisuda', null))
    const res = await request(app)
      .post('/api/ai/recommendations')
      .send({ question: 'buket wisuda pakai mawar merah muda dan baby breath, ada anggrek juga?' })
    expect(res.status).toBe(200)
    const data = res.body.data
    expect(data.occasion).toBe('WISUDA')
    expect(data.items.length).toBeGreaterThan(0)
    // "merah muda" tidak terbaca sebagai "merah"; Pikok tidak punya warna merah muda → warna pertamanya
    expect(data.custom.flowers.map((f: { id: string; color: { id: string } }) => [f.id, f.color.id])).toEqual([
      ['flw_mawar', 'clr_merah_muda'],
      ['flw_pikok', 'clr_putih'],
    ])
    expect(data.custom.unavailable).toEqual(['Anggrek'])
    expect(data.custom.message).toMatch(/Anggrek belum tersedia/)
  })
  it('hanya bunga yang belum tersedia → saran berisi daftar bunga yang ada; tanpa nama bunga tetap 400', async () => {
    modelReply(prediction(null, null, 0.2))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'ada bunga anggrek ungu kak?' })
    expect(res.status).toBe(200)
    expect(res.body.data.custom).toMatchObject({ flowers: [], unavailable: ['Anggrek'] })
    expect(res.body.data.custom.message).toMatch(/tersedia untuk pesanan custom: Mawar, Lily/)
    // "sunflower" dikenali sebagai Matahari
    vi.restoreAllMocks()
    modelReply(prediction(null, null, 0.2))
    const alias = await request(app).post('/api/ai/recommendations').send({ question: 'mau sunflower aja' })
    expect(alias.body.data.custom.flowers.map((f: { id: string }) => f.id)).toEqual(['flw_matahari'])
  })
  it('layanan model mati tetapi bunga disebut → saran custom tetap tampil', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'pesan buket tulip kuning' })
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ confidence: null, eventLabel: null, items: [] })
    expect(res.body.data.custom.flowers).toMatchObject([{ id: 'flw_tulip', color: { id: 'clr_kuning' } }])
    expect(await prisma.aiQueryLog.findFirstOrThrow({ where: { question: 'pesan buket tulip kuning' }, orderBy: { createdAt: 'desc' } })).toMatchObject({
      success: true,
      errorCode: 'AI_UNAVAILABLE',
      textSource: 'custom',
    })
  })
  it('teks hanya simbol (400 dari model) → pesan ramah; respons di luar kontrak → AI_UNAVAILABLE', async () => {
    modelReply({ detail: { code: 'INVALID_INPUT', message: 'x' } }, 400)
    const symbols = await request(app).post('/api/ai/recommendations').send({ question: '🌸🌸🌸🌸🌸' })
    expect(symbols.status).toBe(400)
    expect(symbols.body.error.message).toMatch(/dengan kata-kata/)

    vi.restoreAllMocks()
    modelReply(prediction('Acara Baru', null))
    const unknown = await request(app).post('/api/ai/recommendations').send({ question: 'bunga untuk acara baru' })
    expect(unknown.status).toBe(503)

    vi.restoreAllMocks()
    modelReply({ hasil: 'bukan kontrak' })
    const broken = await request(app).post('/api/ai/recommendations').send({ question: 'bunga untuk wisuda adik' })
    expect(broken.status).toBe(503)
    expect(broken.body.error.code).toBe('AI_UNAVAILABLE')
  })
  it('timeout → AI_TIMEOUT dengan pesan ramah', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })))
        }),
    )
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'Bunga untuk sidang skripsi' })
    expect(res.status).toBe(504)
    expect(res.body.error.code).toBe('AI_TIMEOUT')
    expect(res.body.error.message).toMatch(/asisten rekomendasi sedang sibuk/)
  })
  it('model belum siap (HTTP 503) atau mati → AI_UNAVAILABLE; pertanyaan terlalu pendek → 400', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{"detail":{"code":"AI_UNAVAILABLE"}}', { status: 503 }))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'Bunga untuk ulang tahun ibu' })
    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('AI_UNAVAILABLE')
    vi.mocked(fetch).mockRejectedValue(new TypeError('fetch failed'))
    const down = await request(app).post('/api/ai/recommendations').send({ question: 'Bunga untuk ulang tahun ibu' })
    expect(down.status).toBe(503)
  })
  it('pertanyaan terlalu pendek → 400; setiap pemanggilan tercatat', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('down', { status: 502 }))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'Bunga untuk ulang tahun ibu' })
    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('AI_UNAVAILABLE')
    expect((await request(app).post('/api/ai/recommendations').send({ question: 'abc' })).status).toBe(400)
    expect(await prisma.aiQueryLog.count()).toBeGreaterThanOrEqual(4)
  })
  it('rate limit per 15 menit per IP (RATE_LIMIT_AI_MAX)', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('down', { status: 502 }))
    let last = 0
    for (let i = 0; i < 10; i++) last = (await request(app).post('/api/ai/recommendations').send({ question: 'Bunga untuk wisuda' })).status
    expect(last).toBe(429)
  })
})

describe('admin: autentikasi', () => {
  it('endpoint admin tanpa sesi → 401', async () => {
    for (const path of ['/api/admin/dashboard', '/api/admin/orders', '/api/admin/products', '/api/admin/auth/me']) {
      const res = await request(app).get(path)
      expect(res.status).toBe(401)
      expect(res.body.error.code).toBe('UNAUTHORIZED')
    }
  })
  it('login berhasil memasang cookie httpOnly; logout menghapusnya', async () => {
    const res = await request(app).post('/api/admin/auth/login').send({ email: TEST_ADMIN.email.toUpperCase(), password: TEST_ADMIN.password })
    expect(res.status).toBe(200)
    const cookie = String(res.headers['set-cookie'])
    expect(cookie).toMatch(/sf_session=/)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
    const agent = await adminAgent()
    expect((await agent.get('/api/admin/auth/me')).body.data.email).toBe(TEST_ADMIN.email)
    await agent.post('/api/admin/auth/logout')
    expect((await agent.get('/api/admin/auth/me')).status).toBe(401)
  })
  it('token palsu ditolak', async () => {
    const res = await request(app).get('/api/admin/auth/me').set('Cookie', 'sf_session=token.palsu.sekali')
    expect(res.status).toBe(401)
  })
})

describe('admin: pesanan & status', () => {
  let agent: request.Agent
  let orderId = ''
  beforeAll(async () => {
    agent = await adminAgent()
    const res = await request(app).post('/api/orders').send(validOrder({ customerName: 'Pengujian Status', items: [{ productId: 'prd_pastel_sidang', quantity: 1 }] }))
    orderId = (await prisma.order.findUniqueOrThrow({ where: { code: res.body.data.code } })).id
  })

  it('dashboard & daftar pesanan dengan filter + pencarian', async () => {
    const dash = await agent.get('/api/admin/dashboard')
    expect(dash.status).toBe(200)
    expect(dash.body.data.ordersToday).toBeGreaterThanOrEqual(1)
    expect(dash.body.data.awaitingVerification).toBeGreaterThanOrEqual(1)
    const list = await agent.get('/api/admin/orders').query({ q: 'pengujian status', paymentStatus: 'MENUNGGU_PEMBAYARAN' })
    expect(list.body.data.total).toBe(1)
    const verif = await agent.get('/api/admin/orders').query({ awaitingVerification: 'true' })
    expect(verif.body.data.items.every((o: { awaitingVerification: boolean }) => o.awaitingVerification)).toBe(true)
    const byDate = await agent.get('/api/admin/orders').query({ dateField: 'pickupDate', from: '2026-06-01', to: '2026-06-30' })
    expect(byDate.body.data.items.map((o: { code: string }) => o.code)).toEqual(expect.arrayContaining(['SF-260612-K7P2', 'SF-260613-M3QA']))
    expect((await agent.get('/api/admin/orders/tidak-ada')).status).toBe(404)
  })

  it('DP: nominal tidak valid ditolak; DP valid tercatat & soldCount bertambah', async () => {
    const before = (await prisma.product.findUniqueOrThrow({ where: { id: 'prd_pastel_sidang' } })).soldCount
    const bad = await agent.patch(`/api/admin/orders/${orderId}/payment-status`).send({ to: 'DP', amountPaid: 175000 })
    expect(bad.status).toBe(400)
    const res = await agent.patch(`/api/admin/orders/${orderId}/payment-status`).send({ to: 'DP', amountPaid: 88000 })
    expect(res.status).toBe(200)
    expect(res.body.data).toMatchObject({ paymentStatus: 'DP', amountPaid: 88000 })
    expect(res.body.data.statusLogs[0]).toMatchObject({ fromValue: 'MENUNGGU_PEMBAYARAN', toValue: 'DP', actor: TEST_ADMIN.name })
    expect((await prisma.product.findUniqueOrThrow({ where: { id: 'prd_pastel_sidang' } })).soldCount).toBe(before + 1)
  })

  it('Selesai tanpa Lunas ditolak, kecuali pelunasan di tempat', async () => {
    const res = await agent.patch(`/api/admin/orders/${orderId}/order-status`).send({ to: 'SELESAI' })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('INVALID_STATUS_TRANSITION')
    const onSite = await agent.patch(`/api/admin/orders/${orderId}/order-status`).send({ to: 'SELESAI', paidOnSite: true })
    expect(onSite.status).toBe(200)
    expect(onSite.body.data).toMatchObject({ orderStatus: 'SELESAI', paymentStatus: 'LUNAS', amountPaid: 175000 })
  })

  it('perubahan mundur wajib alasan', async () => {
    const noReason = await agent.patch(`/api/admin/orders/${orderId}/payment-status`).send({ to: 'DP', amountPaid: 50000 })
    expect(noReason.status).toBe(400)
    const withReason = await agent
      .patch(`/api/admin/orders/${orderId}/payment-status`)
      .send({ to: 'DP', amountPaid: 50000, reason: 'Transfer pelunasan ternyata belum masuk.' })
    expect(withReason.status).toBe(200)
  })

  it('batal wajib alasan; pesanan batal tidak bisa diubah pembayarannya', async () => {
    expect((await agent.patch(`/api/admin/orders/${orderId}/order-status`).send({ to: 'DIBATALKAN' })).status).toBe(400)
    const cancel = await agent.patch(`/api/admin/orders/${orderId}/order-status`).send({ to: 'DIBATALKAN', reason: 'Pelanggan membatalkan acara.' })
    expect(cancel.status).toBe(200)
    const pay = await agent.patch(`/api/admin/orders/${orderId}/payment-status`).send({ to: 'LUNAS' })
    expect(pay.status).toBe(409)
  })

  it('catatan admin & harga final hanya untuk pesanan custom', async () => {
    const note = await agent.patch(`/api/admin/orders/${orderId}/note`).send({ note: 'Sudah dikonfirmasi lewat WhatsApp.' })
    expect(note.body.data.adminNote).toBe('Sudah dikonfirmasi lewat WhatsApp.')
    const notCustom = await agent.patch(`/api/admin/orders/${orderId}/custom-price`).send({ items: [{ id: 'x', finalPrice: 100000 }] })
    expect(notCustom.status).toBe(403)
  })

  it('transaksi manual: DP tanpa nama ditolak, Lunas langsung Selesai dengan sumber MANUAL', async () => {
    const bad = await agent.post('/api/admin/transactions').send({ productId: 'prd_lili_campur', quantity: 1, unitPrice: 250000, paymentMethod: 'TUNAI', paymentStatus: 'DP', amountPaid: 100000 })
    expect(bad.status).toBe(400)
    expect(bad.body.error.fields.customerName).toBeTruthy()
    expect((await agent.post('/api/admin/transactions').send({ customProductName: 'Buket', quantity: 1000, unitPrice: 500, paymentMethod: 'TUNAI', paymentStatus: 'LUNAS' })).status).toBe(400)
    const ok = await agent.post('/api/admin/transactions').send({
      customProductName: 'Buket Bunga Matahari 3 Tangkai',
      quantity: 2,
      unitPrice: 150000,
      paymentMethod: 'QRIS',
      paymentStatus: 'LUNAS',
      notes: 'bunga matahari 3 tangkai, kertas kraft',
    })
    expect(ok.status).toBe(201)
    const order = await prisma.order.findUniqueOrThrow({ where: { id: ok.body.data.id } })
    expect(order).toMatchObject({ source: 'MANUAL', totalPrice: 300000, amountPaid: 300000, orderStatus: 'SELESAI', productId: null })
    // Nama produk bebas (tanpa katalog) → SF; produk katalog → awalan jenisnya
    expect(order.code).toMatch(/^SF-/)
    const fromCatalog = await agent
      .post('/api/admin/transactions')
      .send({ productId: 'prd_lili_campur', quantity: 1, unitPrice: 250000, paymentMethod: 'TUNAI', paymentStatus: 'LUNAS' })
    expect(fromCatalog.body.data.code).toMatch(/^BKT-/)
    // Bersihkan agar tidak ikut terhitung di pengujian laporan & produk terlaris
    await prisma.order.delete({ where: { id: fromCatalog.body.data.id } })
    await prisma.product.update({ where: { id: 'prd_lili_campur' }, data: { soldCount: { decrement: 1 } } })
  })
})

describe('admin: produk', () => {
  let agent: request.Agent
  beforeAll(async () => {
    agent = await adminAgent()
  })
  const data = (extra: Record<string, unknown> = {}) =>
    JSON.stringify({
      name: 'Buket Tulip Pengujian',
      category: 'BUKET_LILI',
      occasions: ['UMUM'],
      price: 210000,
      description: 'Buket tulip <script>alert(1)</script>segar untuk pengujian otomatis.',
      imageUrls: [],
      isAvailable: true,
      isPublished: true,
      ...extra,
    })

  let productId = ''
  it('validasi: harga bukan kelipatan 1.000 & produk terpublikasi tanpa gambar', async () => {
    const price = await agent.post('/api/admin/products').field('data', data({ price: 210500 })).attach('images', PNG, { filename: 'a.png', contentType: 'image/png' })
    expect(price.status).toBe(400)
    expect(price.body.error.fields.price).toMatch(/kelipatan/)
    const noImage = await agent.post('/api/admin/products').field('data', data())
    expect(noImage.status).toBe(400)
  })
  it('tambah produk: slug unik otomatis, deskripsi dibersihkan dari HTML', async () => {
    const a = await agent.post('/api/admin/products').field('data', data()).attach('images', PNG, { filename: 'a.png', contentType: 'image/png' })
    expect(a.status).toBe(201)
    productId = a.body.data.id
    expect(a.body.data.slug).toBe('buket-tulip-pengujian')
    expect(a.body.data.description).not.toContain('<script>')
    const b = await agent.post('/api/admin/products').field('data', data()).attach('images', PNG, { filename: 'b.png', contentType: 'image/png' })
    expect(b.body.data.slug).toBe('buket-tulip-pengujian-2')
    await agent.delete(`/api/admin/products/${b.body.data.id}`)
  })
  it('tandai Habis langsung terlihat di katalog publik (cache dihapus)', async () => {
    await request(app).get('/api/products/buket-tulip-pengujian')
    await agent.patch(`/api/admin/products/${productId}/availability`).send({ isAvailable: false })
    const pub = await request(app).get('/api/products/buket-tulip-pengujian')
    expect(pub.body.data.isAvailable).toBe(false)
  })
  it('ubah produk mempertahankan gambar lama; gambar asing ditolak', async () => {
    const current = (await agent.get(`/api/admin/products/${productId}`)).body.data
    const bad = await agent.put(`/api/admin/products/${productId}`).field('data', data({ imageUrls: ['https://contoh.com/x.jpg'] }))
    expect(bad.status).toBe(400)
    const ok = await agent.put(`/api/admin/products/${productId}`).field('data', data({ name: 'Buket Tulip Pengujian Baru', imageUrls: current.imageUrls }))
    expect(ok.status).toBe(200)
    expect(ok.body.data.slug).toBe('buket-tulip-pengujian-baru')
    expect(ok.body.data.imageUrls).toEqual(current.imageUrls)
  })
  it('produk dengan pesanan tidak bisa dihapus; tanpa pesanan bisa', async () => {
    const withOrders = await agent.delete('/api/admin/products/prd_uji_harga_pasti')
    expect(withOrders.status).toBe(403)
    expect((await agent.patch('/api/admin/products/prd_uji_harga_pasti/publish').send({ isPublished: false })).status).toBe(200)
    expect((await request(app).get('/api/products/buket-mawar-merah-uji-harga-pasti')).status).toBe(404)
    await agent.patch('/api/admin/products/prd_uji_harga_pasti/publish').send({ isPublished: true })
    expect((await agent.delete(`/api/admin/products/${productId}`)).status).toBe(200)
    expect((await agent.get(`/api/admin/products/${productId}`)).status).toBe(404)
  })
})

describe('admin: laporan', () => {
  let agent: request.Agent
  beforeAll(async () => {
    agent = await adminAgent()
  })
  it('pendapatan dari amountPaid DP/Lunas + manual, pesanan Dibatalkan diabaikan', async () => {
    const res = await agent.get('/api/admin/reports/summary').query({ from: '2026-06-01', to: '2026-06-30' })
    expect(res.status).toBe(200)
    // Seed Juni 2026: Nadia DP 175.000 + transaksi manual 250.000; pesanan Rizky belum bayar
    expect(res.body.data).toMatchObject({ totalRevenue: 425000, transactionCount: 2, granularity: 'day' })
    expect(res.body.data.series).toHaveLength(30)
    const today = todayWib()
    const now = await agent.get('/api/admin/reports/summary').query({ from: today, to: today })
    // Hari ini: transaksi manual 300.000 (pesanan pengujian yang dibatalkan tidak dihitung)
    expect(now.body.data.totalRevenue).toBe(300000)
    expect(now.body.data.bestSellers[0]).toMatchObject({ name: 'Buket Bunga Matahari 3 Tangkai', quantity: 2 })
  })
  it('rentang lebih dari 366 hari ditolak', async () => {
    const res = await agent.get('/api/admin/reports/summary').query({ from: '2025-01-01', to: '2026-06-30' })
    expect(res.status).toBe(400)
  })
  it('ekspor CSV berisi kolom PRD', async () => {
    const res = await agent.get('/api/admin/reports/export').query({ from: '2026-06-01', to: '2026-06-30' })
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toMatch(/text\/csv/)
    const [header, ...rows] = res.text.replace(/^﻿/, '').split('\n')
    expect(header).toBe('Kode Pesanan,Tanggal,Nama Pelanggan,Produk,Jumlah,Total,Dibayar,Status Pembayaran,Status Pesanan,Sumber')
    expect(rows).toHaveLength(3)
  })
})

describe('pesanan multi-produk', () => {
  it('produk kosong, duplikat, dan lebih dari 10 produk ditolak', async () => {
    const empty = await request(app).post('/api/orders').send(validOrder({ items: [] }))
    expect(empty.body.error.fields.items).toMatch(/Pilih produk/)
    const dup = await request(app)
      .post('/api/orders')
      .send(validOrder({ items: [{ productId: 'prd_lili_campur', quantity: 1 }, { productId: 'prd_lili_campur', quantity: 2 }] }))
    expect(dup.body.error.fields.items).toMatch(/sekali/)
    const many = await request(app)
      .post('/api/orders')
      .send(validOrder({ items: Array.from({ length: 11 }, (_, i) => ({ productId: `prd_${i}`, quantity: 1 })) }))
    expect(many.body.error.fields.items).toMatch(/Maksimal 10/)
  })

  it('total dari harga database, rincian tampil, soldCount & produk terlaris per produk', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send(validOrder({ customerName: 'Pengujian Multi', items: [{ productId: 'prd_lili_campur', quantity: 2 }, { productId: 'prd_mawar_pink_ultah', quantity: 1 }] }))
    expect(res.status).toBe(201)
    const summary = (await request(app).get(`/api/orders/${res.body.data.code}`)).body.data
    // 2 × 250.000 + 1 × 225.000
    expect(summary.order).toMatchObject({ totalPrice: 725000, quantity: 3, productNameSnapshot: 'Buket Lili Campur + 1 produk lain' })
    expect(summary.order.items.map((i: { productId: string; quantity: number; unitPrice: number }) => [i.productId, i.quantity, i.unitPrice])).toEqual([
      ['prd_lili_campur', 2, 250000],
      ['prd_mawar_pink_ultah', 1, 225000],
    ])
    expect(summary.dpAmount).toBe(363000)

    const agent = await adminAgent()
    const id = summary.order.id
    const sold = async () =>
      (await prisma.product.findMany({ where: { id: { in: ['prd_lili_campur', 'prd_mawar_pink_ultah'] } }, orderBy: { id: 'asc' } })).map((p) => p.soldCount)
    const [lili, pink] = await sold()
    expect((await agent.patch(`/api/admin/orders/${id}/payment-status`).send({ to: 'LUNAS' })).status).toBe(200)
    expect(await sold()).toEqual([lili + 2, pink + 1])

    const today = todayWib()
    const report = (await agent.get('/api/admin/reports/summary').query({ from: today, to: today })).body.data
    expect(report.bestSellers).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Buket Lili Campur', quantity: 2, revenue: 500000 }),
        expect.objectContaining({ name: 'Buket Mawar Pink Ulang Tahun', quantity: 1, revenue: 225000 }),
      ]),
    )
    const csv = (await agent.get('/api/admin/reports/export').query({ from: today, to: today })).text
    expect(csv).toContain('Buket Lili Campur × 2; Buket Mawar Pink Ulang Tahun × 1')

    // Kembali ke Menunggu Pembayaran mengurangi soldCount kedua produk
    await agent.patch(`/api/admin/orders/${id}/payment-status`).send({ to: 'MENUNGGU_PEMBAYARAN', reason: 'Salah tandai lunas.' })
    expect(await sold()).toEqual([lili, pink])
    // Produk yang ada di pesanan multi-produk tidak boleh dihapus permanen
    expect((await agent.delete('/api/admin/products/prd_mawar_pink_ultah')).status).toBe(403)
  })
})

describe('notifikasi WhatsApp', () => {
  const ADMIN_WA = '6281200000000'
  const CUSTOMER_WA = '6281234567890'
  let sent: { target: string; message: string }[] = []
  // Gateway palsu: target di daftar "failing" selalu gagal
  function fakeGateway(failing: string[] = []) {
    sent = []
    env.WA_GATEWAY_TOKEN = 'token-pengujian'
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      const body = new URLSearchParams(String(init?.body))
      const target = body.get('target')!
      sent.push({ target, message: body.get('message')! })
      const ok = !failing.includes(target)
      return new Response(JSON.stringify(ok ? { status: true } : { status: false, reason: 'device offline' }), { status: 200 })
    })
  }
  const logsOf = (orderId: string) => prisma.whatsappLog.findMany({ where: { orderId }, orderBy: { createdAt: 'asc' } })

  afterEach(async () => {
    await flushWhatsapp()
    env.WA_GATEWAY_TOKEN = undefined
  })

  it('pesanan baru & bukti transfer tidak mengirim WhatsApp; konfirmasi admin dikirim ke pelanggan, gagal dicoba ulang lalu bisa dikirim ulang', async () => {
    await flushWhatsapp()
    fakeGateway([CUSTOMER_WA])
    const res = await request(app).post('/api/orders').send(validOrder())
    expect(res.status).toBe(201)
    const order = await prisma.order.findUniqueOrThrow({ where: { code: res.body.data.code } })
    const proof = await request(app)
      .post(`/api/orders/${order.code}/proofs`)
      .field('amount', '175000')
      .field('transferAt', todayWib())
      .attach('file', PNG, 'bukti.png')
    expect(proof.status).toBe(201)
    await flushWhatsapp()
    expect(sent).toHaveLength(0)
    expect(await logsOf(order.id)).toHaveLength(0)

    const agent = await adminAgent()
    await agent.patch(`/api/admin/orders/${order.id}/payment-status`).send({ to: 'LUNAS' })
    await flushWhatsapp()
    const [paid] = await logsOf(order.id)
    // 1 percobaan + WA_RETRY_MAX (2) percobaan ulang
    expect(paid).toMatchObject({ target: CUSTOMER_WA, status: 'GAGAL', attempt: 3 })
    expect(paid.message).toContain('LUNAS')
    expect(sent).toHaveLength(3)

    fakeGateway()
    const resend = await agent.post(`/api/admin/orders/${order.id}/resend-wa`)
    expect(resend.body.data).toEqual({ sent: 1, failed: 0 })
    expect(sent).toEqual([{ target: CUSTOMER_WA, message: paid.message }])

    await agent.patch(`/api/admin/orders/${order.id}/order-status`).send({ to: 'DIBATALKAN', reason: 'Pelanggan membatalkan.' })
    await flushWhatsapp()
    expect(sent[1].message).toContain('dibatalkan')
    expect(sent[1].message).toContain('Pelanggan membatalkan.')
    expect(sent.some((s) => s.target === ADMIN_WA)).toBe(false)

    fakeGateway([CUSTOMER_WA])
    const failed = await agent.post(`/api/admin/orders/${order.id}/resend-wa`)
    expect(failed.status).toBe(200)
    expect(failed.body.data).toMatchObject({ sent: 0, failed: 1, reason: 'device offline' })
  })

  it('tanpa token gateway status tetap tersimpan dan notifikasi tercatat gagal', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const res = await request(app).post('/api/orders').send(validOrder())
    const order = await prisma.order.findUniqueOrThrow({ where: { code: res.body.data.code } })
    const agent = await adminAgent()
    const paid = await agent.patch(`/api/admin/orders/${order.id}/payment-status`).send({ to: 'LUNAS' })
    expect(paid.status).toBe(200)
    await flushWhatsapp()
    expect((await logsOf(order.id)).map((l) => [l.status, l.attempt])).toEqual([['GAGAL', 1]])
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('belum ada pesan untuk pesanan online: kirim ulang ditolak dengan pesan jelas', async () => {
    const res = await request(app).post('/api/orders').send(validOrder())
    const order = await prisma.order.findUniqueOrThrow({ where: { code: res.body.data.code } })
    const agent = await adminAgent()
    const resend = await agent.post(`/api/admin/orders/${order.id}/resend-wa`)
    expect(resend.status).toBe(400)
  })
})

describe('pembatalan otomatis pesanan tanpa bukti transfer', () => {
  // Geser waktu pesanan ke belakang; batas bayar (bila ada) ikut bergeser sejauh yang sama
  const backdate = async (code: string, minutes: number) => {
    const order = await prisma.order.findUniqueOrThrow({ where: { code } })
    const shift = Date.now() - minutes * 60_000 - order.createdAt.getTime()
    await prisma.order.update({
      where: { code },
      data: {
        createdAt: new Date(order.createdAt.getTime() + shift),
        paymentDeadline: order.paymentDeadline ? new Date(order.paymentDeadline.getTime() + shift) : null,
      },
    })
  }
  const newOrder = async (extra: Record<string, unknown> = {}) => (await request(app).post('/api/orders').send(validOrder(extra))).body.data.code as string

  it('pesanan baru punya batas 15 menit; lewat batas dibatalkan "Sistem" dan bukti ditolak', async () => {
    const code = await newOrder()
    const fresh = (await request(app).get(`/api/orders/${code}`)).body.data
    const created = (await prisma.order.findUniqueOrThrow({ where: { code } })).createdAt.getTime()
    expect(Date.parse(fresh.proofDeadline) - created).toBe(15 * 60_000)

    await backdate(code, 14)
    expect((await request(app).get(`/api/orders/${code}`)).body.data.order.orderStatus).toBe('MENUNGGU_KONFIRMASI')

    await backdate(code, 16)
    const expired = (await request(app).get(`/api/orders/${code}`)).body.data
    expect(expired.order.orderStatus).toBe('DIBATALKAN')
    expect(expired.proofDeadline).toBeNull()
    const order = await prisma.order.findUniqueOrThrow({ where: { code }, include: { statusLogs: true } })
    expect(order.statusLogs).toMatchObject([{ fromValue: 'MENUNGGU_KONFIRMASI', toValue: 'DIBATALKAN', actor: 'Sistem' }])
    expect(order.cancelReason).toBe('WAKTU_HABIS')

    const proof = await request(app)
      .post(`/api/orders/${code}/proofs`)
      .field('amount', '175000')
      .field('transferAt', todayWib())
      .attach('file', PNG, 'bukti.png')
    expect(proof.status).toBe(403)
    expect(proof.body.error.message).toMatch(/dibatalkan otomatis.*15 menit/)
  })

  it('tidak membatalkan pesanan yang sudah mengunggah bukti, pesanan custom, atau yang dibuka kembali admin', async () => {
    const withProof = await newOrder()
    await request(app).post(`/api/orders/${withProof}/proofs`).field('amount', '175000').field('transferAt', todayWib()).attach('file', PNG, 'bukti.png')
    const custom = (await request(app).post('/api/orders').send(customOrder())).body.data.code as string
    const reopened = await newOrder()
    await backdate(reopened, 16)
    await request(app).get(`/api/orders/${reopened}`)
    const agent = await adminAgent()
    const { id } = await prisma.order.findUniqueOrThrow({ where: { code: reopened } })
    expect((await agent.patch(`/api/admin/orders/${id}/order-status`).send({ to: 'MENUNGGU_KONFIRMASI', reason: 'Pelanggan sudah transfer.' })).status).toBe(200)

    for (const code of [withProof, custom, reopened]) await backdate(code, 60)
    await agent.get('/api/admin/orders')
    const statuses = await prisma.order.findMany({ where: { code: { in: [withProof, custom, reopened] } }, select: { orderStatus: true } })
    expect(statuses.every((o) => o.orderStatus === 'MENUNGGU_KONFIRMASI')).toBe(true)
  })
})

describe('pesanan custom (docs/SPEK-CUSTOM.md)', () => {
  let agent: request.Agent
  beforeAll(async () => {
    agent = await adminAgent()
  })
  afterEach(async () => {
    await flushWhatsapp()
    env.WA_GATEWAY_TOKEN = undefined
  })
  const create = async (item: Record<string, unknown> = {}, extra: Record<string, unknown> = {}) => {
    const res = await request(app).post('/api/orders').send(customOrder(item, extra))
    expect(res.status).toBe(201)
    return prisma.order.findUniqueOrThrow({ where: { code: res.body.data.code }, include: { customItems: true } })
  }

  it('opsi: bunga & warna aktif berurutan, 12 tarif; bunga nonaktif disembunyikan', async () => {
    const res = await request(app).get('/api/custom/options')
    expect(res.status).toBe(200)
    expect(res.body.data.flowers.map((f: { name: string }) => f.name)).toEqual(['Mawar', 'Lily', 'Matahari', 'Tulip', 'Aster', 'Pikok', 'Calimero', 'Daun Ruskus', 'Daun Sridago'])
    expect(res.body.data.flowers[0]).toMatchObject({
      id: 'flw_mawar',
      meaning: 'Cinta & apresiasi',
      illustrationKey: 'mawar',
      pricePerStem: 20000,
      colorIds: ['clr_merah', 'clr_putih', 'clr_merah_muda', 'clr_magenta'],
    })
    expect(res.body.data.flowers[1]).toMatchObject({ id: 'flw_lili', name: 'Lily', pricePerStem: 150000 })
    expect(res.body.data.colors).toHaveLength(10)
    expect(res.body.data.rates).toHaveLength(15)
    expect(res.body.data.rates).toContainEqual({ kind: 'BUKET', size: 'SEDANG', basePrice: 20000, maxFactor: 1.35, hint: '±10–15 tangkai' })
  })

  it('validasi: tanpa bunga, 4 warna, warna dobel, Dekorasi bukan jenis custom', async () => {
    const noFlower = await request(app).post('/api/orders').send(customOrder({ stems: [] }))
    expect(noFlower.body.error.fields['customItems.0.stems']).toMatch(/minimal satu bunga/)
    // Warna harus tersedia untuk bunganya (tidak ada mawar kuning)
    const wrongColor = await request(app).post('/api/orders').send(customOrder({ stems: [{ flowerId: 'flw_mawar', colorId: 'clr_kuning', quantity: 3 }] }))
    expect(wrongColor.body.error.message).toMatch(/Warna yang dipilih untuk Mawar/)
    const dupColor = await request(app)
      .post('/api/orders')
      .send(customOrder({ stems: [{ flowerId: 'flw_mawar', colorId: 'clr_merah', quantity: 1 }, { flowerId: 'flw_mawar', colorId: 'clr_merah', quantity: 2 }] }))
    expect(dupColor.status).toBe(400)
    // Jumlah tangkai 1–100 per bunga
    const zeroStem = await request(app).post('/api/orders').send(customOrder({ stems: [{ flowerId: 'flw_mawar', colorId: 'clr_merah', quantity: 0 }] }))
    expect(zeroStem.body.error.fields['customItems.0.stems.0.quantity']).toMatch(/Minimal 1 tangkai/)
    const tooMany = await request(app).post('/api/orders').send(customOrder({ stems: [{ flowerId: 'flw_mawar', colorId: 'clr_merah', quantity: 101 }] }))
    expect(tooMany.body.error.fields['customItems.0.stems.0.quantity']).toMatch(/Maksimal 100 tangkai/)
    const decor = await request(app).post('/api/orders').send(customOrder({ kind: 'DEKORASI_ACARA' }))
    expect(decor.body.error.fields['customItems.0.kind']).toBeTruthy()
    const noItem = await request(app).post('/api/orders').send(customOrder({}, { customItems: [] }))
    expect(noItem.body.error.fields.items).toMatch(/produk atau rangkaian custom/)
    // Buket uang wajib pecahan, jumlah lembar, dan asal uang
    const money = await request(app).post('/api/orders').send(customOrder({ kind: 'BUKET_UANG', stems: [] }))
    expect(money.body.error.fields).toMatchObject({
      'customItems.0.moneyDenomination': expect.any(String),
      'customItems.0.moneySheets': expect.any(String),
      'customItems.0.moneySource': expect.any(String),
    })
  })

  it('papan tanpa pilih bunga/warna; buket uang menambah uang dari toko ke perkiraan', async () => {
    const papan = await create({ kind: 'PAPAN', size: 'KECIL', stems: [], wrapping: 'KERTAS_KREM', ribbonColorId: 'clr_merah' })
    // Papan tidak punya wrapping/pita
    expect(papan.customItems[0]).toMatchObject({ kind: 'PAPAN', estimateMin: 600000, estimateMax: 825000, wrapping: null, ribbonColor: null })

    const uang = await create({
      kind: 'BUKET_UANG',
      size: 'SEDANG',
      stems: [{ flowerId: 'flw_lili', colorId: 'clr_putih', quantity: 3 }],
      wrapping: 'SESUAI_REFERENSI',
      ribbonColorId: 'clr_krem',
      moneyDenomination: 10000,
      moneySheets: 50,
      moneySource: 'TOKO',
      moneyWithFlowers: true,
    })
    // (75.000 jasa + 50.000 bunga segar) → 125.000–168.750, ditambah uang 500.000; bunga pilihan diabaikan
    expect(uang.customItems[0]).toMatchObject({
      kind: 'BUKET_UANG',
      estimateMin: 625000,
      estimateMax: 675000,
      wrapping: 'SESUAI_REFERENSI',
      ribbonColor: 'Krem',
      moneyDenomination: 10000,
      moneySheets: 50,
      moneySource: 'TOKO',
      moneyWithFlowers: true,
    })
  })

  it('dibuat Menunggu Harga: perkiraan dihitung ulang di server, warna berurutan, tanpa hitung mundur', async () => {
    // Harga dari browser diabaikan
    const order = await create({ estimateMin: 1000, estimateMax: 2000 }, { totalPrice: 5000 })
    expect(order).toMatchObject({ type: 'CUSTOM', paymentStatus: 'MENUNGGU_HARGA', totalPrice: 0, paymentDeadline: null, cardMessage: null })
    // 8 tangkai (ukuran sedang, 1 lembar pembungkus): 5 mawar × 20.000 + 3 aster × 7.500 + 10.000 = 132.500 → 133.000
    expect(order.customItems[0]).toMatchObject({ kind: 'BUKET', size: 'SEDANG', occasion: 'WISUDA', estimateMin: 133000, estimateMax: 133000, cardMessage: 'Selamat wisuda!' })

    const summary = (await request(app).get(`/api/orders/${order.code}`)).body.data
    expect(summary).toMatchObject({ awaitingEstimate: true, proofDeadline: null, estimate: { min: 133000, max: 133000 } })
    expect(summary.order.customItems[0].colors).toEqual([
      { id: 'clr_putih', name: 'Putih', hex: '#FFFDF8', rank: 1 },
      { id: 'clr_merah_muda', name: 'Merah muda', hex: '#E58FA4', rank: 2 },
    ])
    // Warna per bunga; warna rangkaian diurutkan dari tangkai terbanyak
    expect(summary.order.customItems[0].flowers.map((f: { name: string; quantity: number; color: { name: string } }) => [f.name, f.color.name, f.quantity])).toEqual([
      ['Mawar', 'Putih', 5],
      ['Aster', 'Merah muda', 3],
    ])

    const proof = await request(app).post(`/api/orders/${order.code}/proofs`).field('amount', '200000').field('transferAt', todayWib()).attach('file', PNG, 'bukti.png')
    expect(proof.status).toBe(403)
    expect(proof.body.error.message).toMatch(/Harga final pesanan custom belum dikirim/)
  })

  it('bunga yang dinonaktifkan saat pelanggan memilih ditolak dengan namanya', async () => {
    await prisma.flower.update({ where: { id: 'flw_tulip' }, data: { isActive: false } })
    try {
      const res = await request(app)
        .post('/api/orders')
        .send(customOrder({ stems: [{ flowerId: 'flw_mawar', colorId: 'clr_merah', quantity: 3 }, { flowerId: 'flw_tulip', colorId: 'clr_merah', quantity: 3 }] }))
      expect(res.status).toBe(409)
      expect(res.body.error).toMatchObject({ code: 'PRODUCT_UNAVAILABLE', fields: { 'customItems.0.stems': expect.any(String) } })
      expect(res.body.error.message).toContain('Tulip')
    } finally {
      await prisma.flower.update({ where: { id: 'flw_tulip' }, data: { isActive: true } })
    }
  })

  it('Menunggu Harga hanya bisa dikirimi harga final atau dibatalkan', async () => {
    const order = await create()
    expect((await agent.patch(`/api/admin/orders/${order.id}/payment-status`).send({ to: 'DP', amountPaid: 10000 })).status).toBe(409)
    // Menunggu Harga tidak bisa dipilih manual (ditolak validator)
    expect((await agent.patch(`/api/admin/orders/${order.id}/payment-status`).send({ to: 'MENUNGGU_HARGA' })).status).toBe(400)
    expect((await agent.patch(`/api/admin/orders/${order.id}/order-status`).send({ to: 'DIPROSES' })).status).toBe(409)
    const cancel = await agent
      .patch(`/api/admin/orders/${order.id}/order-status`)
      .send({ to: 'DIBATALKAN', reason: 'Pelanggan tidak setuju dengan harga.', cancelReason: 'HARGA_DITOLAK' })
    expect(cancel.status).toBe(200)
    expect(cancel.body.data).toMatchObject({ orderStatus: 'DIBATALKAN', cancelReason: 'HARGA_DITOLAK', awaitingEstimate: false })
    expect((await agent.patch(`/api/admin/orders/${order.id}/order-status`).send({ to: 'DIBATALKAN', reason: 'x', cancelReason: 'WAKTU_HABIS' })).status).toBe(400)
  })

  it('dashboard: jumlah & daftar Menunggu Harga (terlama dulu); filter daftar pesanan', async () => {
    const dash = (await agent.get('/api/admin/dashboard')).body.data
    expect(dash.awaitingPrice).toBeGreaterThanOrEqual(1)
    expect(dash.awaitingPriceOrders.every((o: { paymentStatus: string }) => o.paymentStatus === 'MENUNGGU_HARGA')).toBe(true)
    const times = dash.awaitingPriceOrders.map((o: { createdAt: string }) => o.createdAt)
    expect(times).toEqual([...times].sort())
    // Filter daftar juga memuat pesanan yang dibatalkan sebelum diberi harga; dashboard hanya yang masih aktif
    const list = (await agent.get('/api/admin/orders').query({ paymentStatus: 'MENUNGGU_HARGA', pageSize: 50 })).body.data
    expect(list.items.every((o: { paymentStatus: string }) => o.paymentStatus === 'MENUNGGU_HARGA')).toBe(true)
    expect(list.items.filter((o: { orderStatus: string }) => o.orderStatus !== 'DIBATALKAN')).toHaveLength(dash.awaitingPrice)
  })

  it('kirim harga final: validasi, ongkir, hitung mundur 15 menit, WhatsApp, lalu terkunci', async () => {
    const order = await create({}, { method: 'DIANTAR', deliveryAddress: 'Jl. Margonda Raya No. 88, Beji, Depok' })
    const itemId = order.customItems[0].id
    const url = `/api/admin/orders/${order.id}/custom-price`

    expect((await agent.patch(url).send({ items: [{ id: 'lain', finalPrice: 450000 }], shippingFee: 25000 })).status).toBe(400)
    expect((await agent.patch(url).send({ items: [{ id: itemId, finalPrice: 450500 }], shippingFee: 25000 })).status).toBe(400)
    const noFee = await agent.patch(url).send({ items: [{ id: itemId, finalPrice: 450000 }] })
    expect(noFee.body.error.fields.shippingFee).toMatch(/Ongkir wajib/)
    // Di luar perkiraan 133.000 wajib disertai catatan
    const outside = await agent.patch(url).send({ items: [{ id: itemId, finalPrice: 600000 }], shippingFee: 25000 })
    expect(outside.body.error.fields['items.0.note']).toMatch(/di luar perkiraan/)

    env.WA_GATEWAY_TOKEN = 'token-pengujian'
    const sent: string[] = []
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      sent.push(new URLSearchParams(String(init?.body)).get('message')!)
      return new Response(JSON.stringify({ status: true }), { status: 200 })
    })
    const before = Date.now()
    const ok = await agent
      .patch(url)
      .send({ items: [{ id: itemId, finalPrice: 600000, note: 'Tulip diganti aster biru karena stok kosong.' }], shippingFee: 25000 })
    expect(ok.status).toBe(200)
    expect(ok.body.data).toMatchObject({ paymentStatus: 'MENUNGGU_PEMBAYARAN', totalPrice: 625000, unitPrice: 600000, shippingFee: 25000, awaitingEstimate: false })
    expect(ok.body.data.customItems[0]).toMatchObject({ finalPrice: 600000, adminNote: 'Tulip diganti aster biru karena stok kosong.' })
    const deadline = Date.parse(ok.body.data.paymentDeadline) - Date.parse(ok.body.data.priceSentAt)
    expect(deadline).toBe(15 * 60_000)
    expect(Date.parse(ok.body.data.priceSentAt)).toBeGreaterThanOrEqual(before - 1000)
    expect(ok.body.data.statusLogs[0]).toMatchObject({ fromValue: 'MENUNGGU_HARGA', toValue: 'MENUNGGU_PEMBAYARAN' })

    await flushWhatsapp()
    expect(sent).toHaveLength(1)
    // DP 50% dari harga barang (600.000), tanpa ongkir
    expect(sent[0]).toContain('Harga: Rp 600.000')
    expect(sent[0]).toContain('Ongkir: Rp 25.000')
    expect(sent[0]).toContain('Total: Rp 625.000')
    expect(sent[0]).toContain('DP 50%: Rp 300.000')
    expect(sent[0]).toContain('Tulip diganti aster biru')
    expect(sent[0]).toContain(`/pesan/sukses/${order.code}`)

    const summary = (await request(app).get(`/api/orders/${order.code}`)).body.data
    expect(summary).toMatchObject({ dpAmount: 300000, proofDeadline: ok.body.data.paymentDeadline })

    const again = await agent.patch(url).send({ items: [{ id: itemId, finalPrice: 500000 }], shippingFee: 0 })
    expect(again.status).toBe(409)
  })

  it('pesanan campuran: katalog + custom mengikuti alur custom; total = katalog + harga final', async () => {
    const second = { kind: 'PAPAN', size: 'KECIL', stems: [] }
    const res = await request(app)
      .post('/api/orders')
      .send(
        customOrder(
          {},
          {
            type: 'PRODUK', // diabaikan: ada item custom → CUSTOM
            items: [{ productId: 'prd_lili_campur', quantity: 1 }],
            customItems: [CUSTOM_ITEM, second],
            cardMessage: 'Untuk produk katalog',
          },
        ),
      )
    expect(res.status).toBe(201)
    const order = await prisma.order.findUniqueOrThrow({ where: { code: res.body.data.code }, include: { customItems: true, items: true } })
    expect(order).toMatchObject({ type: 'CUSTOM', paymentStatus: 'MENUNGGU_HARGA', totalPrice: 250000, quantity: 3, paymentDeadline: null, cardMessage: 'Untuk produk katalog' })
    expect(order.productNameSnapshot).toBe('Custom: Buket bunga sedang + 2 produk lain')
    expect(order.items).toHaveLength(1)
    expect(order.customItems).toHaveLength(2)

    // Perkiraan: 250.000 + buket 133.000 + papan kecil (600.000–825.000)
    const summary = (await request(app).get(`/api/orders/${order.code}`)).body.data
    expect(summary.estimate).toEqual({ min: 983000, max: 1208000 })

    // H+2 berlaku walau ada produk katalog
    const soon = await request(app).post('/api/orders').send(customOrder({}, { items: [{ productId: 'prd_lili_campur', quantity: 1 }], pickupDate: minDate('PRODUK') }))
    expect(soon.body.error.fields.pickupDate).toMatch(/H\+2/)

    const sent = await agent.patch(`/api/admin/orders/${order.id}/custom-price`).send({
      items: order.customItems.map((c, i) => ({ id: c.id, finalPrice: i === 0 ? 133000 : 700000 })),
    })
    expect(sent.status).toBe(200)
    expect(sent.body.data).toMatchObject({ totalPrice: 1083000, unitPrice: 0, paymentStatus: 'MENUNGGU_PEMBAYARAN' })
    expect((await request(app).get(`/api/orders/${order.code}`)).body.data.dpAmount).toBe(542000)
  })

  it('buket bunga berharga pasti langsung menunggu pembayaran, tanpa menunggu harga dari admin', async () => {
    const buket = { ...CUSTOM_ITEM, otherFlowers: undefined }
    const res = await request(app)
      .post('/api/orders')
      .send(customOrder({}, { items: [{ productId: 'prd_lili_campur', quantity: 1 }], customItems: [buket], cardMessage: 'Untuk produk katalog' }))
    expect(res.status).toBe(201)
    const order = await prisma.order.findUniqueOrThrow({ where: { code: res.body.data.code }, include: { customItems: true } })
    // Total = katalog 250.000 + buket 133.000; hitung mundur bayar langsung berjalan
    expect(order).toMatchObject({ type: 'CUSTOM', paymentStatus: 'MENUNGGU_PEMBAYARAN', totalPrice: 383000 })
    expect(order.paymentDeadline).not.toBeNull()
    expect(order.priceSentAt).not.toBeNull()
    expect(order.customItems[0]).toMatchObject({ estimateMin: 133000, estimateMax: 133000, finalPrice: 133000 })

    const summary = (await request(app).get(`/api/orders/${order.code}`)).body.data
    expect(summary).toMatchObject({ awaitingEstimate: false, dpAmount: 192000 })
    expect(summary.proofDeadline).toBeTruthy()

    // Ukuran buket dari total tangkai, bukan kiriman browser: 30 tangkai → besar, 3 lembar pembungkus
    const big = await request(app)
      .post('/api/orders')
      .send(customOrder({ size: 'KECIL', otherFlowers: undefined, stems: [{ flowerId: 'flw_mawar', colorId: 'clr_merah', quantity: 30 }] }))
    const bigOrder = await prisma.order.findUniqueOrThrow({ where: { code: big.body.data.code }, include: { customItems: true } })
    expect(bigOrder.customItems[0]).toMatchObject({ size: 'BESAR', estimateMin: 630000, finalPrice: 630000 })
    expect(bigOrder).toMatchObject({ unitPrice: 630000, totalPrice: 630000 })
  })

  it('harga final tanpa bukti bayar dalam 15 menit dibatalkan otomatis', async () => {
    const order = await create()
    await agent.patch(`/api/admin/orders/${order.id}/custom-price`).send({ items: [{ id: order.customItems[0].id, finalPrice: 133000 }] })
    await prisma.order.update({ where: { id: order.id }, data: { paymentDeadline: new Date(Date.now() - 1000) } })
    const summary = (await request(app).get(`/api/orders/${order.code}`)).body.data
    expect(summary.order).toMatchObject({ orderStatus: 'DIBATALKAN', cancelReason: 'WAKTU_HABIS' })
  })

  it('ongkir pesanan katalog: hanya diantar, total naik, DP tetap dari harga barang', async () => {
    const pickup = await request(app).post('/api/orders').send(validOrder())
    const pickupId = (await prisma.order.findUniqueOrThrow({ where: { code: pickup.body.data.code } })).id
    expect((await agent.patch(`/api/admin/orders/${pickupId}/shipping-fee`).send({ shippingFee: 20000 })).status).toBe(403)

    const res = await request(app).post('/api/orders').send(validOrder({ method: 'DIANTAR', deliveryAddress: 'Jl. Margonda Raya No. 88, Beji, Depok' }))
    const code = res.body.data.code
    const id = (await prisma.order.findUniqueOrThrow({ where: { code } })).id
    expect((await agent.patch(`/api/admin/orders/${id}/shipping-fee`).send({ shippingFee: -1000 })).status).toBe(400)
    const fee = await agent.patch(`/api/admin/orders/${id}/shipping-fee`).send({ shippingFee: 30000 })
    expect(fee.body.data).toMatchObject({ shippingFee: 30000, totalPrice: 380000 })
    const changed = await agent.patch(`/api/admin/orders/${id}/shipping-fee`).send({ shippingFee: 20000 })
    expect(changed.body.data).toMatchObject({ shippingFee: 20000, totalPrice: 370000 })
    expect((await request(app).get(`/api/orders/${code}`)).body.data.dpAmount).toBe(175000)

    await agent.patch(`/api/admin/orders/${id}/payment-status`).send({ to: 'LUNAS' })
    expect((await agent.patch(`/api/admin/orders/${id}/shipping-fee`).send({ shippingFee: 0 })).status).toBe(403)
  })
})

describe('ulasan pelanggan', () => {
  it('hanya pesanan Selesai, diverifikasi nomor WA, satu kali, tampil setelah disetujui admin', async () => {
    const res = await request(app).post('/api/orders').send(validOrder({ customerName: 'Laras Ayu Pertiwi' }))
    const code = res.body.data.code as string
    const review = (extra: Record<string, unknown> = {}) =>
      request(app).post(`/api/orders/${code}/review`).send({ phone: '081234567890', rating: 5, comment: 'Buketnya cantik dan segar sekali.', ...extra })

    expect((await review()).status).toBe(403)
    const agent = await adminAgent()
    const { id } = await prisma.order.findUniqueOrThrow({ where: { code } })
    await agent.patch(`/api/admin/orders/${id}/order-status`).send({ to: 'SELESAI', paidOnSite: true })
    const status = await request(app).post(`/api/orders/${code}/check`).send({ phone: '081234567890' })
    expect(status.body.data).toMatchObject({ canReview: true, reviewed: false })

    expect((await review({ phone: '081299999999' })).status).toBe(404)
    const short = await review({ comment: 'ok' })
    expect(short.status).toBe(400)
    expect(short.body.error.fields.comment).toBeTruthy()
    expect((await review({ rating: 6 })).status).toBe(400)
    expect((await review()).status).toBe(201)
    expect((await review()).status).toBe(403)

    const before = (await request(app).get('/api/reviews')).body.data
    expect(before.items.some((r: { comment: string }) => r.comment === 'Buketnya cantik dan segar sekali.')).toBe(false)

    const list = (await agent.get('/api/admin/reviews')).body.data
    const mine = list.find((r: { order: { code: string } | null }) => r.order?.code === code)
    expect(mine).toMatchObject({ customerName: 'Laras Ayu Pertiwi', rating: 5, isPublished: false })
    expect((await agent.patch(`/api/admin/reviews/${mine.id}/publish`).send({ isPublished: true })).status).toBe(200)

    const after = (await request(app).get('/api/reviews')).body.data
    expect(after.items[0]).toMatchObject({ name: 'Laras A.', rating: 5 })
    expect(after.items[0]).not.toHaveProperty('customerName')
    expect(after.count).toBeGreaterThan(0)
    expect((await request(app).post(`/api/orders/${code}/check`).send({ phone: '081234567890' })).body.data).toMatchObject({ canReview: false, reviewed: true })

    expect((await agent.delete(`/api/admin/reviews/${mine.id}`)).status).toBe(200)
    expect((await request(app).get('/api/reviews')).body.data.items.some((r: { id: string }) => r.id === mine.id)).toBe(false)
    expect((await request(app).get('/api/admin/reviews')).status).toBe(401)
  })
})

describe('keamanan', () => {
  it('CSRF: permintaan dari situs lain ditolak, dari frontend sendiri diterima', async () => {
    const evil = await request(app).post('/api/admin/auth/login').set('Origin', 'https://situs-jahat.example').send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
    expect(evil.status).toBe(403)
    expect(evil.body.error.code).toBe('FORBIDDEN')
    const viaReferer = await request(app).post('/api/orders').set('Referer', 'https://situs-jahat.example/halaman').send(validOrder())
    expect(viaReferer.status).toBe(403)
    const own = await request(app).post('/api/admin/auth/login').set('Origin', 'http://localhost:5173').send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
    expect(own.status).toBe(200)
    // GET tidak mengubah data sehingga tidak diperiksa
    expect((await request(app).get('/api/products').set('Origin', 'https://situs-jahat.example')).status).toBe(200)
  })

  it('sitemap berisi halaman publik dan produk terpublikasi', async () => {
    const res = await request(app).get('/api/sitemap.xml')
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('application/xml')
    expect(res.text).toContain('<loc>http://localhost:5173/katalog</loc>')
    expect(res.text).toContain('<loc>http://localhost:5173/produk/')
    expect(res.text).not.toContain('/admin')
    expect(res.text).not.toContain('/cek-pesanan')
  })

  it('cookie sesi httpOnly dengan sameSite', async () => {
    const res = await request(app).post('/api/admin/auth/login').send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
    const cookie = String(res.headers['set-cookie'])
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
  })
})

describe('superadmin: kelola akun staf', () => {
  // Percobaan login yang memang diharapkan gagal memakai IP lain agar kuota rate limit login tidak terpakai
  const OTHER_IP = '203.0.113.7'
  const STAFF = { name: 'Rina Kasir', email: 'rina.staf@syamflorist.id', password: 'password-rina-1' }

  async function login(email: string, password: string, ip?: string) {
    const agent = request.agent(app)
    const req = agent.post('/api/admin/auth/login').send({ email, password })
    const res = await (ip ? req.set('X-Forwarded-For', ip) : req)
    return { agent, res }
  }

  async function superAgent() {
    const { agent, res } = await login(TEST_SUPERADMIN.email, TEST_SUPERADMIN.password)
    expect(res.status).toBe(200)
    return agent
  }

  async function createStaff(owner: Awaited<ReturnType<typeof adminAgent>>, extra: Record<string, unknown> = {}) {
    const res = await owner.post('/api/admin/staff').send({ ...STAFF, ...extra })
    expect(res.status).toBe(201)
    return res.body.data as { id: string; email: string; role: string; isActive: boolean }
  }

  afterEach(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: '.staf@syamflorist.id' } } })
  })

  it('seed membuat Superadmin dan Admin terpisah; sesi memuat peran', async () => {
    const owner = await superAgent()
    expect((await owner.get('/api/admin/auth/me')).body.data).toMatchObject({ email: TEST_SUPERADMIN.email, role: 'SUPERADMIN' })
    const admin = await adminAgent()
    expect((await admin.get('/api/admin/auth/me')).body.data).toMatchObject({ email: TEST_ADMIN.email, role: 'ADMIN' })
    expect((await admin.get('/api/admin/staff')).status).toBe(403)
    const list = await owner.get('/api/admin/staff')
    expect(list.status).toBe(200)
    const roles = Object.fromEntries(list.body.data.map((u: { email: string; role: string }) => [u.email, u.role]))
    expect(roles).toMatchObject({ [TEST_SUPERADMIN.email]: 'SUPERADMIN', [TEST_ADMIN.email]: 'ADMIN' })
    expect(JSON.stringify(list.body.data)).not.toMatch(/passwordHash/)
  })

  it('tambah staf: validasi password & email ganda; Admin biasa tidak bisa membuka kelola staf', async () => {
    const owner = await superAgent()
    const short = await owner.post('/api/admin/staff').send({ ...STAFF, password: 'pendek' })
    expect(short.status).toBe(400)
    expect(short.body.error.fields.password).toBeTruthy()

    const staff = await createStaff(owner, { email: STAFF.email.toUpperCase() })
    expect(staff).toMatchObject({ email: STAFF.email, role: 'ADMIN', isActive: true })
    const dup = await owner.post('/api/admin/staff').send(STAFF)
    expect(dup.status).toBe(400)
    expect(dup.body.error.fields.email).toBeTruthy()

    const { agent, res } = await login(STAFF.email, STAFF.password)
    expect(res.status).toBe(200)
    expect(res.body.data.role).toBe('ADMIN')
    expect((await agent.get('/api/admin/dashboard')).status).toBe(200)
    for (const forbidden of [
      await agent.get('/api/admin/staff'),
      await agent.post('/api/admin/staff').send({ ...STAFF, email: 'lain.staf@syamflorist.id' }),
    ]) {
      expect(forbidden.status).toBe(403)
      expect(forbidden.body.error.code).toBe('FORBIDDEN')
    }
  })

  it('nonaktifkan staf: sesi yang berjalan langsung ditolak dan login diblokir; aktifkan kembali bisa', async () => {
    const owner = await superAgent()
    const staff = await createStaff(owner)
    const { agent } = await login(STAFF.email, STAFF.password)
    expect((await agent.get('/api/admin/auth/me')).status).toBe(200)

    expect((await owner.patch(`/api/admin/staff/${staff.id}`).send({ isActive: false })).body.data.isActive).toBe(false)
    const me = await agent.get('/api/admin/auth/me')
    expect(me.status).toBe(401)
    expect(me.body.error.message).toMatch(/dinonaktifkan/)
    const blocked = await login(STAFF.email, STAFF.password, OTHER_IP)
    expect(blocked.res.status).toBe(401)
    expect(blocked.res.body.error.message).toMatch(/dinonaktifkan/)

    await owner.patch(`/api/admin/staff/${staff.id}`).send({ isActive: true })
    expect((await login(STAFF.email, STAFF.password)).res.status).toBe(200)
  })

  it('ubah peran berlaku langsung tanpa login ulang', async () => {
    const owner = await superAgent()
    const staff = await createStaff(owner)
    const { agent } = await login(STAFF.email, STAFF.password)
    expect((await agent.get('/api/admin/staff')).status).toBe(403)
    await owner.patch(`/api/admin/staff/${staff.id}`).send({ role: 'SUPERADMIN', name: 'Rina Kepala Toko' })
    expect((await agent.get('/api/admin/staff')).status).toBe(200)
    expect((await agent.get('/api/admin/auth/me')).body.data).toMatchObject({ role: 'SUPERADMIN', name: 'Rina Kepala Toko' })
  })

  it('Superadmin tidak bisa menurunkan, menonaktifkan, atau menghapus akunnya sendiri', async () => {
    const owner = await superAgent()
    const id = (await owner.get('/api/admin/auth/me')).body.data.id
    for (const res of [
      await owner.patch(`/api/admin/staff/${id}`).send({ role: 'ADMIN' }),
      await owner.patch(`/api/admin/staff/${id}`).send({ isActive: false }),
      await owner.delete(`/api/admin/staff/${id}`),
    ]) {
      expect(res.status).toBe(403)
    }
    // Mengubah nama sendiri tetap boleh
    expect((await owner.patch(`/api/admin/staff/${id}`).send({ name: TEST_SUPERADMIN.name })).status).toBe(200)
    expect((await owner.patch(`/api/admin/staff/${id}`).send({})).status).toBe(400)
  })

  it('atur ulang password: password lama tidak berlaku, password baru bisa dipakai', async () => {
    const owner = await superAgent()
    const staff = await createStaff(owner)
    expect((await owner.patch(`/api/admin/staff/${staff.id}/password`).send({ password: 'pendek' })).status).toBe(400)
    expect((await owner.patch(`/api/admin/staff/${staff.id}/password`).send({ password: 'password-baru-99' })).status).toBe(200)
    expect((await login(STAFF.email, STAFF.password, OTHER_IP)).res.status).toBe(401)
    expect((await login(STAFF.email, 'password-baru-99')).res.status).toBe(200)
  })

  it('hapus staf: sesinya berakhir; akun yang tidak ada → 404', async () => {
    const owner = await superAgent()
    const staff = await createStaff(owner)
    const { agent } = await login(STAFF.email, STAFF.password)
    expect((await owner.delete(`/api/admin/staff/${staff.id}`)).status).toBe(200)
    expect((await agent.get('/api/admin/auth/me')).status).toBe(401)
    expect((await owner.delete(`/api/admin/staff/${staff.id}`)).status).toBe(404)
    expect((await owner.patch(`/api/admin/staff/${staff.id}`).send({ name: 'Siapa Saja' })).status).toBe(404)
  })

  it('hapus pesanan: khusus Superadmin, wajib ketik kode; jumlah terjual dikembalikan, bukti & ulasan ikut terhapus', async () => {
    const owner = await superAgent()
    const admin = await adminAgent()
    const created = await request(app)
      .post('/api/orders')
      .send(validOrder({ customerName: 'Pengujian Hapus', items: [{ productId: 'prd_pastel_sidang', quantity: 1 }] }))
    expect(created.status).toBe(201)
    const order = await prisma.order.findUniqueOrThrow({ where: { code: created.body.data.code } })
    const soldBefore = (await prisma.product.findUniqueOrThrow({ where: { id: 'prd_pastel_sidang' } })).soldCount
    // Sudah DP (menambah jumlah terjual), punya bukti transfer dan ulasan
    expect((await owner.patch(`/api/admin/orders/${order.id}/payment-status`).send({ to: 'DP', amountPaid: 88000 })).status).toBe(200)
    expect((await prisma.product.findUniqueOrThrow({ where: { id: 'prd_pastel_sidang' } })).soldCount).toBe(soldBefore + 1)
    await prisma.paymentProof.create({ data: { orderId: order.id, imageUrl: '/uploads/uji.png', amount: 88000, transferAt: new Date() } })
    await prisma.review.create({ data: { orderId: order.id, customerName: 'Pengujian H.', rating: 5, comment: 'Ulasan untuk pesanan yang dihapus.' } })

    const url = `/api/admin/orders/${order.id}`
    // Admin biasa tidak boleh menghapus
    expect((await admin.delete(url).send({ confirmCode: order.code })).status).toBe(403)
    // Kode konfirmasi salah atau kosong
    const wrong = await owner.delete(url).send({ confirmCode: 'SF-000000-ZZZZ' })
    expect(wrong.status).toBe(400)
    expect(wrong.body.error.fields.confirmCode).toContain(order.code)
    expect((await owner.delete(url).send({})).status).toBe(400)
    expect(await prisma.order.count({ where: { id: order.id } })).toBe(1)

    // Kode diketik huruf kecil tetap diterima
    const ok = await owner.delete(url).send({ confirmCode: order.code.toLowerCase() })
    expect(ok.status).toBe(200)
    expect(await prisma.order.count({ where: { id: order.id } })).toBe(0)
    expect(await prisma.paymentProof.count({ where: { orderId: order.id } })).toBe(0)
    expect(await prisma.orderItem.count({ where: { orderId: order.id } })).toBe(0)
    expect(await prisma.review.count({ where: { customerName: 'Pengujian H.' } })).toBe(0)
    expect((await prisma.product.findUniqueOrThrow({ where: { id: 'prd_pastel_sidang' } })).soldCount).toBe(soldBefore)
    expect((await owner.get(url)).status).toBe(404)
    expect((await owner.delete(url).send({ confirmCode: order.code })).status).toBe(404)
    expect((await request(app).get(`/api/orders/${order.code}`)).status).toBe(404)
  })
})

describe('rate limit login (dijalankan terakhir)', () => {
  it('5 percobaan gagal per 15 menit, berikutnya 429', async () => {
    const statuses: number[] = []
    for (let i = 0; i < 6; i++) {
      statuses.push((await request(app).post('/api/admin/auth/login').send({ email: TEST_ADMIN.email, password: 'salah' })).status)
    }
    expect(statuses.slice(0, 5)).toEqual([401, 401, 401, 401, 401])
    expect(statuses[5]).toBe(429)
  })
})
