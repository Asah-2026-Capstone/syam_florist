import { describe, expect, it } from 'vitest'
import { TIME_SLOTS, addDays, pickupDateBounds, timeSlotsFor, todayWib } from './dates'
import { formatPhone, formatRupiah } from './format'
import { ORDER_CODE_PATTERN, generateOrderCode, orderCodePrefix } from './order-code'
import { checkOrderTransition, checkPaymentTransition, countsAsRevenue, dpAmount, hasPendingProof } from './order-rules'
import { isValidWhatsapp, normalizeWhatsapp } from './phone'
import { imageSrcSet, imageUrl } from './images'
import { buildReportCsv, computeReport } from './reports'
import type { Order } from './types'
import { checkOrderSchema, makeOrderSchema, manualTransactionSchema, productFormSchema, reportRangeSchema } from './validation'

// 1 Nov 2026, 23.30 WIB (= 16.30 UTC) untuk menguji pergantian hari WIB
const NOW = new Date('2026-11-01T16:30:00Z')

describe('tanggal & slot jam', () => {
  it('memakai zona WIB', () => {
    expect(todayWib(new Date('2026-11-01T17:30:00Z'))).toBe('2026-11-02')
    expect(todayWib(NOW)).toBe('2026-11-01')
  })
  it('H+1 produk, H+2 custom, maksimal 60 hari', () => {
    expect(pickupDateBounds('PRODUK', NOW)).toEqual({ min: '2026-11-02', max: '2026-12-31' })
    expect(pickupDateBounds('CUSTOM', NOW).min).toBe('2026-11-03')
  })
  it('slot 08.00–20.00 setiap 30 menit', () => {
    expect(TIME_SLOTS[0]).toBe('08.00')
    expect(TIME_SLOTS.at(-1)).toBe('20.00')
    expect(TIME_SLOTS).toHaveLength(25)
    expect(TIME_SLOTS).toContain('10.30')
  })
  it('Minggu hanya 09.00–17.00, hari lain 08.00–20.00', () => {
    // 2026-12-20 = Minggu, 2026-12-19 = Sabtu
    const sunday = timeSlotsFor('2026-12-20')
    expect(sunday[0]).toBe('09.00')
    expect(sunday.at(-1)).toBe('17.00')
    expect(sunday).toHaveLength(17)
    expect(timeSlotsFor('2026-12-19')).toEqual(TIME_SLOTS)
    expect(timeSlotsFor('')).toEqual(TIME_SLOTS)
  })
})

describe('nomor WhatsApp', () => {
  it('menerima 08/62 dengan 10–14 digit', () => {
    expect(isValidWhatsapp('0812-3456-7890')).toBe(true)
    expect(isValidWhatsapp('6281234567890')).toBe(true)
    expect(isValidWhatsapp('+62 812 3456 7890')).toBe(true)
    expect(isValidWhatsapp('081234567')).toBe(false)
    expect(isValidWhatsapp('0812345678901234')).toBe(false)
    expect(isValidWhatsapp('0712345678')).toBe(false)
  })
  it('menormalkan ke 62xxx', () => {
    expect(normalizeWhatsapp('0812-3456-7890')).toBe('6281234567890')
    expect(normalizeWhatsapp('6281234567890')).toBe('6281234567890')
    expect(formatPhone('6281234567890')).toBe('0812 3456 7890')
  })
})

describe('kode pesanan', () => {
  it('format JENIS-YYMMDD-XXXX tanpa karakter membingungkan', () => {
    for (let i = 0; i < 200; i++) {
      const code = generateOrderCode('BKT', NOW)
      expect(code).toMatch(ORDER_CODE_PATTERN)
      expect(code.startsWith('BKT-261101-')).toBe(true)
      expect(code.slice(-4)).not.toMatch(/[01OIL]/)
    }
  })
  it('awalan dari isi pesanan', () => {
    expect(orderCodePrefix(['BUKET_WISUDA'])).toBe('BKT')
    expect(orderCodePrefix(['BUKET_MAWAR', 'BUKET_UANG'])).toBe('BKT')
    expect(orderCodePrefix(['KARANGAN_PAPAN'])).toBe('PPN')
    expect(orderCodePrefix(['STANDING_FLOWER'])).toBe('STF')
    expect(orderCodePrefix(['BUNGA_MEJA'])).toBe('BMJ')
    expect(orderCodePrefix(['DEKORASI_ACARA'])).toBe('DKR')
    expect(orderCodePrefix(['BUKET_LILI', 'KARANGAN_PAPAN'])).toBe('CMP')
    expect(orderCodePrefix([], true)).toBe('CST')
    expect(orderCodePrefix(['BUKET_LILI'], true)).toBe('CMP')
    expect(orderCodePrefix([])).toBe('SF')
  })
  it('kode lama SF tetap valid; awalan asing ditolak', () => {
    expect(ORDER_CODE_PATTERN.test('SF-260612-K7P2')).toBe(true)
    expect(ORDER_CODE_PATTERN.test('BKT-261128-K7P2')).toBe(true)
    expect(ORDER_CODE_PATTERN.test('CMP-261128-M3QA')).toBe(true)
    expect(ORDER_CODE_PATTERN.test('XYZ-261128-K7P2')).toBe(false)
    expect(ORDER_CODE_PATTERN.test('BKT-WIS-001')).toBe(false)
  })
})

describe('format', () => {
  it('Rupiah dengan titik ribuan', () => {
    expect(formatRupiah(350000)).toBe('Rp 350.000')
    expect(formatRupiah(1200000)).toBe('Rp 1.200.000')
  })
  it('DP 50% dibulatkan ke ribuan', () => {
    expect(dpAmount(350000, 50)).toBe(175000)
    expect(dpAmount(225000, 50)).toBe(113000)
  })
})

describe('transisi status pembayaran', () => {
  const base = { orderStatus: 'MENUNGGU_KONFIRMASI' as const, type: 'PRODUK' as const, totalPrice: 350000 }
  it('maju tanpa alasan', () => {
    expect(checkPaymentTransition({ ...base, paymentStatus: 'MENUNGGU_PEMBAYARAN' }, 'DP')).toEqual({ allowed: true, needsReason: false })
    expect(checkPaymentTransition({ ...base, paymentStatus: 'MENUNGGU_PEMBAYARAN' }, 'LUNAS')).toEqual({ allowed: true, needsReason: false })
    expect(checkPaymentTransition({ ...base, paymentStatus: 'DP' }, 'LUNAS')).toEqual({ allowed: true, needsReason: false })
  })
  it('mundur wajib alasan', () => {
    expect(checkPaymentTransition({ ...base, paymentStatus: 'LUNAS' }, 'DP')).toEqual({ allowed: true, needsReason: true })
    expect(checkPaymentTransition({ ...base, paymentStatus: 'DP' }, 'MENUNGGU_PEMBAYARAN')).toEqual({ allowed: true, needsReason: true })
  })
  it('custom tanpa harga dan pesanan batal ditolak', () => {
    expect(checkPaymentTransition({ ...base, type: 'CUSTOM', totalPrice: 0, paymentStatus: 'MENUNGGU_PEMBAYARAN' }, 'DP').allowed).toBe(false)
    expect(checkPaymentTransition({ ...base, orderStatus: 'DIBATALKAN', paymentStatus: 'MENUNGGU_PEMBAYARAN' }, 'DP').allowed).toBe(false)
  })
})

describe('transisi status pesanan', () => {
  it('Selesai butuh Lunas atau pelunasan di tempat', () => {
    expect(checkOrderTransition({ paymentStatus: 'DP', orderStatus: 'DIPROSES' }, 'SELESAI').allowed).toBe(false)
    expect(checkOrderTransition({ paymentStatus: 'DP', orderStatus: 'DIPROSES' }, 'SELESAI', { paidOnSite: true }).allowed).toBe(true)
    expect(checkOrderTransition({ paymentStatus: 'LUNAS', orderStatus: 'DIPROSES' }, 'SELESAI')).toEqual({ allowed: true, needsReason: false })
  })
  it('batal dan buka kembali wajib alasan', () => {
    expect(checkOrderTransition({ paymentStatus: 'DP', orderStatus: 'DIPROSES' }, 'DIBATALKAN')).toEqual({ allowed: true, needsReason: true })
    expect(checkOrderTransition({ paymentStatus: 'DP', orderStatus: 'DIBATALKAN' }, 'MENUNGGU_KONFIRMASI')).toEqual({ allowed: true, needsReason: true })
  })
})

describe('bukti transfer menunggu verifikasi', () => {
  it('bukti setelah perubahan terakhir dianggap belum diverifikasi', () => {
    const proofs = [{ createdAt: '2026-11-01T05:00:00Z' }]
    expect(hasPendingProof(proofs, [])).toBe(true)
    expect(hasPendingProof(proofs, [{ fromValue: 'MENUNGGU_PEMBAYARAN', toValue: 'DP', createdAt: '2026-11-01T06:00:00Z' }])).toBe(false)
    expect(hasPendingProof(proofs, [{ fromValue: 'MENUNGGU_KONFIRMASI', toValue: 'DIPROSES', createdAt: '2026-11-01T06:00:00Z' }])).toBe(true)
  })
})

function order(partial: Partial<Order>): Order {
  return {
    id: Math.random().toString(36),
    code: 'SF-261101-ABCD',
    type: 'PRODUK',
    source: 'ONLINE',
    productId: 'p1',
    productNameSnapshot: 'Buket Mawar',
    quantity: 1,
    unitPrice: 100000,
    totalPrice: 100000,
    amountPaid: 0,
    customBaseCategory: null,
    customFlowerType: null,
    customColor: null,
    customShape: null,
    customNotes: null,
    referenceText: null,
    referenceImageUrls: [],
    customerName: 'Nadia, "Putri"',
    customerPhone: '6281234567890',
    pickupDate: '2026-11-03',
    pickupTime: '10.00',
    method: 'AMBIL_TOKO',
    deliveryAddress: null,
    cardMessage: null,
    paymentMethod: 'TRANSFER',
    paymentStatus: 'MENUNGGU_PEMBAYARAN',
    orderStatus: 'MENUNGGU_KONFIRMASI',
    adminNote: null,
    shippingFee: 0,
    priceSentAt: null,
    paymentDeadline: null,
    cancelReason: null,
    createdAt: '2026-11-01T03:00:00Z',
    updatedAt: '2026-11-01T03:00:00Z',
    items: [],
    customItems: [],
    ...partial,
  }
}

describe('laporan pendapatan', () => {
  const orders = [
    order({ paymentStatus: 'LUNAS', amountPaid: 100000, quantity: 2 }),
    order({ paymentStatus: 'DP', amountPaid: 50000 }),
    order({ paymentStatus: 'MENUNGGU_PEMBAYARAN', amountPaid: 0 }),
    order({ paymentStatus: 'DP', amountPaid: 70000, orderStatus: 'DIBATALKAN' }),
    order({ source: 'MANUAL', productId: null, productNameSnapshot: 'Buket Lili Campur', paymentStatus: 'LUNAS', amountPaid: 250000 }),
    order({ paymentStatus: 'LUNAS', amountPaid: 999000, createdAt: '2026-10-15T03:00:00Z' }),
  ]
  it('menjumlahkan amountPaid DP/Lunas + manual, mengabaikan Dibatalkan', () => {
    expect(countsAsRevenue(orders[3])).toBe(false)
    const r = computeReport(orders, '2026-11-01', '2026-11-01')
    expect(r.totalRevenue).toBe(400000)
    expect(r.transactionCount).toBe(3)
    expect(r.averageValue).toBe(133333)
    expect(r.series).toHaveLength(1)
    expect(r.bestSellers[0]).toMatchObject({ name: 'Buket Mawar', quantity: 3 })
  })
  it('granularitas bulanan untuk rentang panjang', () => {
    const r = computeReport(orders, '2026-08-01', '2026-11-30')
    expect(r.granularity).toBe('month')
    expect(r.series.map((s) => s.key)).toEqual(['2026-08', '2026-09', '2026-10', '2026-11'])
    expect(r.series[2].revenue).toBe(999000)
  })
  it('pesanan multi-produk: terlaris per produk, pembayaran dibagi sesuai subtotal', () => {
    const multi = order({
      paymentStatus: 'LUNAS',
      amountPaid: 400000,
      totalPrice: 400000,
      items: [
        { id: 'i1', productId: 'p2', productNameSnapshot: 'Buket Lili', quantity: 2, unitPrice: 150000 },
        { id: 'i2', productId: 'p3', productNameSnapshot: 'Buket Tulip', quantity: 1, unitPrice: 100000 },
      ],
    })
    const r = computeReport([multi], '2026-11-01', '2026-11-01')
    expect(r.bestSellers).toEqual([
      { name: 'Buket Lili', quantity: 2, revenue: 300000 },
      { name: 'Buket Tulip', quantity: 1, revenue: 100000 },
    ])
    expect(buildReportCsv([multi], '2026-11-01', '2026-11-01')).toContain('Buket Lili × 2; Buket Tulip × 1')
  })
  it('CSV berisi kolom PRD dan meng-escape koma/kutip', () => {
    const csv = buildReportCsv(orders, '2026-11-01', '2026-11-01')
    const [header, first] = csv.split('\n')
    expect(header).toBe('Kode Pesanan,Tanggal,Nama Pelanggan,Produk,Jumlah,Total,Dibayar,Status Pembayaran,Status Pesanan,Sumber')
    expect(first).toContain('"Nadia, ""Putri"""')
  })
  it('URL Cloudinary diberi transformasi ukuran & format otomatis', () => {
    const url = 'https://res.cloudinary.com/syam/image/upload/v1712/syam-florist/products/abc.webp'
    expect(imageUrl(url, 320)).toBe('https://res.cloudinary.com/syam/image/upload/c_fill,g_auto,w_320,h_400,f_auto,q_auto/v1712/syam-florist/products/abc.webp')
    expect(imageUrl(url, 1200, false)).toContain('/upload/c_limit,w_1200,f_auto,q_auto/v1712/')
    expect(imageSrcSet(url, [320, 480])?.split(', ')).toHaveLength(2)
    expect(imageUrl('/uploads/products/lokal.webp', 320)).toBe('/uploads/products/lokal.webp')
  })
  it('CSV menetralkan teks yang bisa dibaca Excel sebagai rumus', () => {
    const evil = order({ customerName: '=HYPERLINK("http://x","klik")', productNameSnapshot: '@SUM(A1)' })
    const [, row] = buildReportCsv([evil], '2026-11-01', '2026-11-01').split('\n')
    expect(row).toContain(`"'=HYPERLINK(""http://x"",""klik"")"`)
    expect(row).toContain("'@SUM(A1)")
  })
})

describe('validasi form', () => {
  const schema = makeOrderSchema(NOW)
  const valid = {
    type: 'PRODUK',
    items: [{ productId: 'p1', quantity: 1 }],
    customerName: 'Nadia Putri',
    customerPhone: '0812-3456-7890',
    pickupDate: '2026-11-02',
    pickupTime: '10.30',
    method: 'AMBIL_TOKO',
    cardMessage: 'Selamat wisuda, Sarjana Hebat!',
    referenceFiles: [],
  }
  it('pesanan valid lolos', () => {
    expect(schema.safeParse(valid).success).toBe(true)
    expect(schema.safeParse({ ...valid, items: [{ productId: 'p1', quantity: 2 }, { productId: 'p2', quantity: 1 }] }).success).toBe(true)
  })
  it('multi-produk: wajib pilih produk, tanpa duplikat, maksimal 10', () => {
    expect(schema.safeParse({ ...valid, items: [] }).success).toBe(false)
    expect(schema.safeParse({ ...valid, items: [{ productId: '', quantity: 1 }] }).success).toBe(false)
    expect(schema.safeParse({ ...valid, items: [{ productId: 'p1', quantity: 1 }, { productId: 'p1', quantity: 1 }] }).success).toBe(false)
    expect(schema.safeParse({ ...valid, items: Array.from({ length: 11 }, (_, i) => ({ productId: `p${i}`, quantity: 1 })) }).success).toBe(false)
    // Pesanan custom tidak memeriksa baris produk
    // (pilihan rangkaian custom ada di draf wizard, bukan di form ini)
    expect(schema.safeParse({ ...valid, type: 'CUSTOM', items: [{ productId: '', quantity: 1 }], pickupDate: '2026-11-03' }).success).toBe(true)
  })
  it('menolak tanggal hari ini, custom H+1, dan >60 hari', () => {
    expect(schema.safeParse({ ...valid, pickupDate: '2026-11-01' }).success).toBe(false)
    expect(schema.safeParse({ ...valid, type: 'CUSTOM', pickupDate: '2026-11-02' }).success).toBe(false)
    // 8 Nov 2026 = Minggu: 17.00 boleh, 17.30 dan 08.30 ditolak
    expect(schema.safeParse({ ...valid, pickupDate: '2026-11-08', pickupTime: '17.00' }).success).toBe(true)
    expect(schema.safeParse({ ...valid, pickupDate: '2026-11-08', pickupTime: '17.30' }).success).toBe(false)
    expect(schema.safeParse({ ...valid, pickupDate: '2026-11-08', pickupTime: '08.30' }).success).toBe(false)
    expect(schema.safeParse({ ...valid, pickupDate: addDays('2026-11-01', 61) }).success).toBe(false)
    expect(schema.safeParse({ ...valid, pickupDate: addDays('2026-11-01', 60) }).success).toBe(true)
  })
  it('menolak slot di luar jam, nama pendek, ucapan >200, alamat kosong saat diantar', () => {
    expect(schema.safeParse({ ...valid, pickupTime: '07.30' }).success).toBe(false)
    expect(schema.safeParse({ ...valid, pickupTime: '10.15' }).success).toBe(false)
    expect(schema.safeParse({ ...valid, customerName: 'Na' }).success).toBe(false)
    expect(schema.safeParse({ ...valid, cardMessage: 'a'.repeat(201) }).success).toBe(false)
    expect(schema.safeParse({ ...valid, method: 'DIANTAR' }).success).toBe(false)
    expect(schema.safeParse({ ...valid, method: 'DIANTAR', deliveryAddress: 'Jl. Margonda Raya, Depok' }).success).toBe(true)
  })
  it('menolak file referensi selain gambar / >5 MB / >3 file', () => {
    const img = { name: 'a.jpg', type: 'image/jpeg', size: 1000 }
    expect(schema.safeParse({ ...valid, referenceFiles: [{ ...img, type: 'application/pdf' }] }).success).toBe(false)
    expect(schema.safeParse({ ...valid, referenceFiles: [{ ...img, size: 6 * 1024 * 1024 }] }).success).toBe(false)
    expect(schema.safeParse({ ...valid, referenceFiles: [img, img, img, img] }).success).toBe(false)
    expect(schema.safeParse({ ...valid, referenceFiles: [img, img, img] }).success).toBe(true)
  })
  it('produk: harga ≥ 10.000 kelipatan 1.000, gambar wajib bila dipublikasikan', () => {
    const p = {
      name: 'Buket Mawar',
      category: 'BUKET_MAWAR',
      occasions: ['WISUDA'],
      price: 350000,
      description: 'Dua puluh tangkai mawar merah segar.',
      imageUrls: ['x'],
      newImages: [],
      isAvailable: true,
      isPublished: true,
    }
    expect(productFormSchema.safeParse(p).success).toBe(true)
    expect(productFormSchema.safeParse({ ...p, price: 9000 }).success).toBe(false)
    expect(productFormSchema.safeParse({ ...p, price: 350500 }).success).toBe(false)
    expect(productFormSchema.safeParse({ ...p, imageUrls: [] }).success).toBe(false)
    expect(productFormSchema.safeParse({ ...p, imageUrls: [], isPublished: false }).success).toBe(true)
  })
  it('transaksi manual: jumlah 1–999, harga ≥ 1.000, nama wajib bila DP', () => {
    const t = { productId: 'p1', quantity: 1, unitPrice: 250000, paymentMethod: 'TUNAI', paymentStatus: 'LUNAS', sendSummary: false }
    expect(manualTransactionSchema.safeParse(t).success).toBe(true)
    expect(manualTransactionSchema.safeParse({ ...t, quantity: 1000 }).success).toBe(false)
    expect(manualTransactionSchema.safeParse({ ...t, unitPrice: 500 }).success).toBe(false)
    expect(manualTransactionSchema.safeParse({ ...t, paymentStatus: 'DP', amountPaid: 100000 }).success).toBe(false)
    expect(manualTransactionSchema.safeParse({ ...t, paymentStatus: 'DP', amountPaid: 100000, customerName: 'Bu Rina' }).success).toBe(true)
  })
  it('cek pesanan & rentang laporan', () => {
    expect(checkOrderSchema.safeParse({ code: 'sf-260612-k7p2', phone: '081234567890' }).success).toBe(true)
    expect(checkOrderSchema.safeParse({ code: 'SF-260612-K7P0', phone: '081234567890' }).success).toBe(false)
    expect(reportRangeSchema.safeParse({ from: '2025-01-01', to: '2026-01-01' }).success).toBe(true)
    expect(reportRangeSchema.safeParse({ from: '2025-01-01', to: '2026-01-02' }).success).toBe(false)
  })
})
