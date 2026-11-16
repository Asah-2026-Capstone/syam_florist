// Pengujian API end-to-end (PRD Task 2.13): skenario berhasil & gagal untuk setiap endpoint.
import request from 'supertest'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { addDays, pickupDateBounds, todayWib } from '@shared/dates'
import { createApp } from '../src/app'
import { env } from '../src/config/env'
import { prisma } from '../src/lib/prisma'
import { flushWhatsapp } from '../src/services/whatsapp.service'
import { TEST_ADMIN } from './test-env'

const app = createApp()
// PNG 1x1 yang valid
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
const FAKE_JPG = Buffer.from('<?php echo "bukan gambar"; ?>')

const minDate = (type: 'PRODUK' | 'CUSTOM') => pickupDateBounds(type).min
const validOrder = (extra: Record<string, unknown> = {}) => ({
  type: 'PRODUK',
  items: [{ productId: 'prd_mawar_merah_wisuda', quantity: 1 }],
  customerName: 'Nadia Putri',
  customerPhone: '0812-3456-7890',
  pickupDate: minDate('PRODUK'),
  pickupTime: '10.30',
  method: 'AMBIL_TOKO',
  cardMessage: 'Selamat wisuda, Sarjana Hebat!',
  ...extra,
})

async function adminAgent() {
  const agent = request.agent(app)
  const res = await agent.post('/api/admin/auth/login').send({ email: TEST_ADMIN.email, password: TEST_ADMIN.password })
  expect(res.status).toBe(200)
  return agent
}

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
    expect(res.body.data.map((p: { slug: string }) => p.slug)).toEqual(['buket-pastel-sidang-mungil'])
    const search = await request(app).get('/api/products').query({ q: 'CASABLANCA' })
    expect(search.body.data.length).toBeGreaterThanOrEqual(2)
  })
  it('filter tidak valid → VALIDATION_ERROR', async () => {
    const res = await request(app).get('/api/products').query({ category: 'BUKET_PALSU' })
    expect(res.status).toBe(400)
  })
  it('detail produk & 404', async () => {
    expect((await request(app).get('/api/products/buket-mawar-merah-wisuda-elegan')).body.data.price).toBe(350000)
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
    const custom = { type: 'CUSTOM', productId: undefined, customBaseCategory: 'BUKET_MAWAR', customFlowerType: 'Mawar putih', customColor: 'Putih' }
    const tooSoon = await request(app).post('/api/orders').send(validOrder({ ...custom, pickupDate: minDate('PRODUK') }))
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
  it('berhasil: kode SF-YYMMDD-XXXX, harga dari database, WA dinormalkan', async () => {
    const res = await request(app).post('/api/orders').send(validOrder({ items: [{ productId: 'prd_mawar_merah_wisuda', quantity: 2, unitPrice: 1000 }], totalPrice: 2000 }))
    expect(res.status).toBe(201)
    code = res.body.data.code
    expect(code).toMatch(/^SF-\d{6}-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}$/)
    const order = await prisma.order.findUnique({ where: { code } })
    expect(order).toMatchObject({ unitPrice: 350000, totalPrice: 700000, customerPhone: '6281234567890', paymentStatus: 'MENUNGGU_PEMBAYARAN', orderStatus: 'MENUNGGU_KONFIRMASI' })
  })
  it('pesanan custom dibuat dengan harga Rp 0 (Menunggu Estimasi)', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send(validOrder({ type: 'CUSTOM', productId: undefined, customBaseCategory: 'BUKET_LILI', customFlowerType: 'Lili putih', customColor: 'Putih', pickupDate: minDate('CUSTOM') }))
    expect(res.status).toBe(201)
    const summary = await request(app).get(`/api/orders/${res.body.data.code}`)
    expect(summary.body.data.order.totalPrice).toBe(0)
    expect(summary.body.data.awaitingEstimate).toBe(true)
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

describe('rekomendasi AI', () => {
  const geminiReply = (payload: unknown) =>
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 }),
    )

  it('berhasil, maksimal 3 bunga, productId palsu & produk Habis dibuang', async () => {
    geminiReply({
      relevant: true,
      intro: 'Selamat untuk wisudanya!',
      items: [
        { flowerName: 'Mawar Merah', definition: 'd', reason: 'r', productId: 'prd_mawar_merah_wisuda', productReason: 'cocok' },
        { flowerName: 'Bunga Matahari', definition: 'd', reason: 'r', productId: 'id-karangan-ai', productReason: 'x' },
        { flowerName: 'Mawar Putih', definition: 'd', reason: 'r', productId: 'prd_buket_uang_nikah', productReason: 'x' },
        { flowerName: 'Lili', definition: 'd', reason: 'r', productId: 'prd_casablanca_sidang', productReason: 'x' },
      ],
    })
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'Rekomendasi bunga untuk wisuda' })
    expect(res.status).toBe(200)
    expect(res.body.data.items).toHaveLength(3)
    expect(res.body.data.items[0].product.id).toBe('prd_mawar_merah_wisuda')
    expect(res.body.data.items[1].product).toBeNull()
    expect(res.body.data.items[2].product).toBeNull()
    expect(res.body.data.note).toMatch(/bersifat saran/)
    // Katalog yang dikirim ke AI hanya produk tersedia & terpublikasi
    const sentBody = String((vi.mocked(fetch).mock.calls[0][1] as RequestInit).body)
    expect(sentBody).not.toContain('prd_buket_uang_nikah')
    expect(sentBody).not.toContain('prd_mawar_oranye')
  })
  it('pertanyaan di luar topik ditolak ramah', async () => {
    geminiReply({ relevant: false, intro: '', items: [] })
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'resep nasi goreng enak' })
    expect(res.status).toBe(400)
    expect(res.body.error.message).toMatch(/seputar bunga/)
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
  it('kuota habis (HTTP 429 dari Gemini) → AI_UNAVAILABLE; pertanyaan terlalu pendek → 400', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('quota', { status: 429 }))
    const res = await request(app).post('/api/ai/recommendations').send({ question: 'Bunga untuk ulang tahun ibu' })
    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('AI_UNAVAILABLE')
    expect((await request(app).post('/api/ai/recommendations').send({ question: 'abc' })).status).toBe(400)
    expect(await prisma.aiQueryLog.count()).toBeGreaterThanOrEqual(4)
  })
  it('rate limit 10 permintaan per 15 menit per IP', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('quota', { status: 429 }))
    let last = 0
    for (let i = 0; i < 8; i++) last = (await request(app).post('/api/ai/recommendations').send({ question: 'Bunga untuk wisuda' })).status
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

  it('harga final custom & catatan admin', async () => {
    const custom = await prisma.order.findFirstOrThrow({ where: { type: 'CUSTOM' } })
    expect((await agent.patch(`/api/admin/orders/${custom.id}/payment-status`).send({ to: 'DP', amountPaid: 10000 })).status).toBe(409)
    expect((await agent.patch(`/api/admin/orders/${custom.id}/custom-price`).send({ price: 450500 })).status).toBe(400)
    const price = await agent.patch(`/api/admin/orders/${custom.id}/custom-price`).send({ price: 450000 })
    expect(price.body.data).toMatchObject({ totalPrice: 450000, awaitingEstimate: false })
    const note = await agent.patch(`/api/admin/orders/${custom.id}/note`).send({ note: 'Sudah dikonfirmasi lewat WhatsApp.' })
    expect(note.body.data.adminNote).toBe('Sudah dikonfirmasi lewat WhatsApp.')
    const notCustom = await agent.patch(`/api/admin/orders/${orderId}/custom-price`).send({ price: 100000 })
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
    const withOrders = await agent.delete('/api/admin/products/prd_mawar_merah_wisuda')
    expect(withOrders.status).toBe(403)
    expect((await agent.patch('/api/admin/products/prd_mawar_merah_wisuda/publish').send({ isPublished: false })).status).toBe(200)
    expect((await request(app).get('/api/products/buket-mawar-merah-wisuda-elegan')).status).toBe(404)
    await agent.patch('/api/admin/products/prd_mawar_merah_wisuda/publish').send({ isPublished: true })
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
  const backdate = (code: string, minutes: number) =>
    prisma.order.update({ where: { code }, data: { createdAt: new Date(Date.now() - minutes * 60_000) } })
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
    const custom = await newOrder({ type: 'CUSTOM', customBaseCategory: 'BUKET_LILI', customFlowerType: 'Lili', customColor: 'Putih', pickupDate: minDate('CUSTOM') })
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
