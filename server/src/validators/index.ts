// Skema Zod sisi server untuk setiap body, query, dan parameter (PRD Bab 6 & 8).
// Aturan tanggal, slot, WhatsApp, dan kode pesanan memakai fungsi yang sama dengan frontend (/shared).
import { z } from 'zod'
import { MAX_DAYS_AHEAD, TIME_SLOTS, diffDays, pickupDateBounds, todayWib } from '@shared/dates'
import { formatDate } from '@shared/format'
import { ORDER_CODE_PATTERN } from '@shared/order-code'
import { MAX_ORDER_ITEMS } from '@shared/order-rules'
import { isValidWhatsapp } from '@shared/phone'
import {
  CATEGORIES,
  FULFILLMENT_METHODS,
  OCCASIONS,
  ORDER_SOURCES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '@shared/types'

const trimmed = (max: number, message: string) => z.string().trim().max(max, message)
const optionalText = (max: number, message: string) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), trimmed(max, message).optional())
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD.')
const whatsapp = z
  .string({ required_error: 'Nomor WhatsApp wajib diisi.' })
  .trim()
  .min(1, 'Nomor WhatsApp wajib diisi.')
  .refine(isValidWhatsapp, 'Nomor WhatsApp harus diawali 08 atau 62 dan berisi 10–14 digit.')
const boolish = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean())

// ===== Publik: katalog =====
export const productQuerySchema = z.object({
  category: z.enum(CATEGORIES).optional(),
  occasion: z.enum(OCCASIONS).optional(),
  q: optionalText(80, 'Kata pencarian maksimal 80 karakter.'),
})

// ===== Publik: pemesanan (Bab 6 C) =====
export function makeCreateOrderSchema(now: Date = new Date()) {
  return z
    .object({
      type: z.enum(['PRODUK', 'CUSTOM'], { errorMap: () => ({ message: 'Pilih jenis pesanan.' }) }),
      items: z
        .array(
          z.object({
            productId: z.string({ required_error: 'Pilih produk.' }).trim().min(1, 'Pilih produk.').max(40, 'Produk tidak valid.'),
            quantity: z.coerce.number().int('Jumlah harus bilangan bulat.').min(1, 'Jumlah minimal 1.').max(99, 'Jumlah maksimal 99 per produk.'),
          }),
        )
        .max(MAX_ORDER_ITEMS, `Maksimal ${MAX_ORDER_ITEMS} produk berbeda dalam satu pesanan.`)
        .default([]),
      customBaseCategory: z.enum(CATEGORIES).optional(),
      customFlowerType: optionalText(100, 'Maksimal 100 karakter.'),
      customColor: optionalText(100, 'Maksimal 100 karakter.'),
      customShape: optionalText(100, 'Maksimal 100 karakter.'),
      customNotes: optionalText(1000, 'Catatan desain maksimal 1000 karakter.'),
      customerName: z.string({ required_error: 'Nama wajib diisi.' }).trim().min(3, 'Nama minimal 3 karakter.').max(80, 'Nama maksimal 80 karakter.'),
      customerPhone: whatsapp,
      pickupDate: dateString,
      pickupTime: z.string().refine((v) => TIME_SLOTS.includes(v), 'Pilih jam antara 08.00 dan 20.00 dengan interval 30 menit.'),
      method: z.enum(FULFILLMENT_METHODS, { errorMap: () => ({ message: 'Pilih metode penerimaan.' }) }),
      deliveryAddress: optionalText(300, 'Alamat maksimal 300 karakter.'),
      cardMessage: optionalText(200, 'Ucapan kartu maksimal 200 karakter.'),
      referenceText: optionalText(1000, 'Deskripsi referensi maksimal 1000 karakter.'),
      referenceImageUrls: z.array(z.string().max(500)).max(3, 'Maksimal 3 gambar referensi.').default([]),
    })
    .superRefine((d, ctx) => {
      if (d.type === 'PRODUK') {
        if (d.items.length === 0) ctx.addIssue({ code: 'custom', path: ['items'], message: 'Pilih produk yang ingin dipesan.' })
        const ids = d.items.map((i) => i.productId)
        if (new Set(ids).size !== ids.length) {
          ctx.addIssue({ code: 'custom', path: ['items'], message: 'Produk yang sama cukup dipilih sekali. Atur jumlahnya saja.' })
        }
      }
      if (d.type === 'CUSTOM') {
        if (!d.customBaseCategory) ctx.addIssue({ code: 'custom', path: ['customBaseCategory'], message: 'Pilih kategori dasar.' })
        if (!d.customFlowerType) ctx.addIssue({ code: 'custom', path: ['customFlowerType'], message: 'Tulis jenis bunga yang diinginkan.' })
        if (!d.customColor) ctx.addIssue({ code: 'custom', path: ['customColor'], message: 'Tulis warna yang diinginkan.' })
      }
      if (d.method === 'DIANTAR' && (!d.deliveryAddress || d.deliveryAddress.length < 10)) {
        ctx.addIssue({ code: 'custom', path: ['deliveryAddress'], message: 'Alamat pengiriman wajib diisi lengkap (minimal 10 karakter).' })
      }
      const { min, max } = pickupDateBounds(d.type, now)
      if (d.pickupDate < min) {
        ctx.addIssue({
          code: 'custom',
          path: ['pickupDate'],
          message: `Tanggal paling cepat ${formatDate(min)} (${d.type === 'CUSTOM' ? 'H+2 untuk pesanan custom' : 'H+1'}).`,
        })
      } else if (d.pickupDate > max) {
        ctx.addIssue({ code: 'custom', path: ['pickupDate'], message: `Tanggal paling lambat ${formatDate(max)} (${MAX_DAYS_AHEAD} hari ke depan).` })
      }
    })
}

export const orderCodeParam = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .refine((v) => ORDER_CODE_PATTERN.test(v), 'Format kode pesanan: SF-YYMMDD-XXXX.')

export const checkOrderSchema = z.object({ phone: whatsapp })

export const reviewSchema = z.object({
  phone: whatsapp,
  rating: z.coerce
    .number({ invalid_type_error: 'Pilih jumlah bintang.' })
    .int('Pilih jumlah bintang.')
    .min(1, 'Pilih minimal 1 bintang.')
    .max(5, 'Maksimal 5 bintang.'),
  comment: z
    .string({ required_error: 'Tulis ulasan Anda.' })
    .trim()
    .min(10, 'Tulis ulasan minimal 10 karakter.')
    .max(500, 'Ulasan maksimal 500 karakter.'),
})

export const reviewPublishSchema = z.object({ isPublished: z.boolean({ required_error: 'Status tampil wajib diisi.' }) })

export function makeProofSchema(now: Date = new Date()) {
  return z.object({
    amount: z.coerce.number({ invalid_type_error: 'Nominal harus berupa angka.' }).int('Nominal harus bilangan bulat.').min(1000, 'Nominal minimal Rp 1.000.'),
    transferAt: dateString.refine((d) => d <= todayWib(now), 'Tanggal transfer tidak boleh melebihi hari ini.'),
  })
}

// ===== Rekomendasi AI (Bab 6 B) =====
export const aiQuestionSchema = z.object({
  question: z
    .string({ required_error: 'Tulis pertanyaan Anda.' })
    .trim()
    .min(5, 'Tulis pertanyaan minimal 5 karakter.')
    .max(300, 'Pertanyaan maksimal 300 karakter.'),
})

// ===== Admin: autentikasi =====
export const loginSchema = z.object({
  email: z.string({ required_error: 'Email wajib diisi.' }).trim().toLowerCase().email('Format email belum benar.'),
  password: z.string({ required_error: 'Password wajib diisi.' }).min(1, 'Password wajib diisi.').max(200),
})

// ===== Admin: produk (Bab 6 E) =====
export const productDataSchema = z
  .object({
    name: z.string().trim().min(3, 'Nama produk minimal 3 karakter.').max(80, 'Nama produk maksimal 80 karakter.'),
    category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Pilih kategori produk.' }) }),
    occasions: z.array(z.enum(OCCASIONS)).min(1, 'Pilih minimal satu acara.'),
    price: z.coerce
      .number({ invalid_type_error: 'Harga harus berupa angka.' })
      .int('Harga harus bilangan bulat.')
      .min(10000, 'Harga minimal Rp 10.000.')
      .refine((v) => v % 1000 === 0, 'Harga harus kelipatan Rp 1.000.'),
    description: z
      .string()
      .trim()
      // Deskripsi berupa teks biasa: buang tag HTML untuk mencegah XSS
      .transform((v) => v.replace(/<[^>]*>/g, ''))
      .pipe(z.string().min(20, 'Deskripsi minimal 20 karakter.').max(2000, 'Deskripsi maksimal 2000 karakter.')),
    imageUrls: z.array(z.string().max(500)).max(6).default([]),
    isAvailable: z.boolean().default(true),
    isPublished: z.boolean().default(true),
  })
  .strict()

export const availabilitySchema = z.object({ isAvailable: z.boolean({ required_error: 'Status stok wajib diisi.' }) })
export const publishSchema = z.object({ isPublished: z.boolean({ required_error: 'Status tampil wajib diisi.' }) })
export const adminProductQuerySchema = z.object({
  category: z.enum(CATEGORIES).optional(),
  q: optionalText(80, 'Kata pencarian maksimal 80 karakter.'),
})

// ===== Admin: pesanan (Bab 6 D) =====
export const adminOrderQuerySchema = z.object({
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  orderStatus: z.enum(ORDER_STATUSES).optional(),
  source: z.enum(ORDER_SOURCES).optional(),
  awaitingVerification: boolish.optional(),
  dateField: z.enum(['createdAt', 'pickupDate']).default('createdAt'),
  from: dateString.optional(),
  to: dateString.optional(),
  q: optionalText(80, 'Kata pencarian maksimal 80 karakter.'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
})

const reason = optionalText(500, 'Alasan maksimal 500 karakter.')

export const paymentStatusSchema = z.object({
  to: z.enum(PAYMENT_STATUSES, { errorMap: () => ({ message: 'Status pembayaran tidak valid.' }) }),
  amountPaid: z.coerce.number().int().optional(),
  reason,
})

export const orderStatusSchema = z.object({
  to: z.enum(ORDER_STATUSES, { errorMap: () => ({ message: 'Status pesanan tidak valid.' }) }),
  reason,
  paidOnSite: z.boolean().optional(),
})

export const customPriceSchema = z.object({
  price: z.coerce
    .number({ invalid_type_error: 'Harga harus berupa angka.' })
    .int()
    .min(10000, 'Harga minimal Rp 10.000.')
    .refine((v) => v % 1000 === 0, 'Harga harus kelipatan Rp 1.000.'),
})

export const adminNoteSchema = z.object({ note: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter.') })

// ===== Admin: transaksi manual (Bab 6 F) =====
export const manualTransactionSchema = z
  .object({
    productId: optionalText(40, 'Produk tidak valid.'),
    customProductName: optionalText(80, 'Nama produk maksimal 80 karakter.'),
    quantity: z.coerce.number().int('Jumlah harus bilangan bulat.').min(1, 'Jumlah minimal 1.').max(999, 'Jumlah maksimal 999.'),
    unitPrice: z.coerce.number().int().min(1000, 'Harga satuan minimal Rp 1.000.'),
    paymentMethod: z.enum(PAYMENT_METHODS),
    paymentStatus: z.enum(PAYMENT_STATUSES),
    amountPaid: z.coerce.number().int().min(0).optional(),
    customerName: optionalText(80, 'Nama maksimal 80 karakter.'),
    customerPhone: optionalText(20, 'Nomor WhatsApp tidak valid.'),
    notes: optionalText(1000, 'Catatan maksimal 1000 karakter.'),
    sendSummary: z.boolean().default(false),
  })
  .superRefine((d, ctx) => {
    if (!d.productId && (!d.customProductName || d.customProductName.length < 3)) {
      ctx.addIssue({ code: 'custom', path: ['customProductName'], message: 'Pilih produk dari daftar atau tulis nama produk (minimal 3 karakter).' })
    }
    if (d.paymentStatus === 'DP') {
      if (!d.customerName || d.customerName.length < 3) {
        ctx.addIssue({ code: 'custom', path: ['customerName'], message: 'Nama pelanggan wajib diisi untuk pembayaran DP.' })
      }
      const total = d.quantity * d.unitPrice
      if (!d.amountPaid || d.amountPaid < 1000 || d.amountPaid >= total) {
        ctx.addIssue({ code: 'custom', path: ['amountPaid'], message: 'Nominal DP minimal Rp 1.000 dan harus lebih kecil dari total.' })
      }
    }
    if (d.customerPhone && !isValidWhatsapp(d.customerPhone)) {
      ctx.addIssue({ code: 'custom', path: ['customerPhone'], message: 'Nomor WhatsApp harus diawali 08 atau 62 dan berisi 10–14 digit.' })
    }
    if (d.sendSummary && !d.customerPhone) {
      ctx.addIssue({ code: 'custom', path: ['customerPhone'], message: 'Isi nomor WhatsApp untuk mengirim ringkasan.' })
    }
  })

// ===== Admin: laporan (Bab 6 G) =====
export const MAX_REPORT_DAYS = 366
export const reportQuerySchema = z
  .object({ from: dateString, to: dateString, granularity: z.enum(['day', 'month']).optional() })
  .superRefine((r, ctx) => {
    if (r.from > r.to) ctx.addIssue({ code: 'custom', path: ['to'], message: 'Tanggal akhir harus setelah tanggal awal.' })
    else if (diffDays(r.from, r.to) + 1 > MAX_REPORT_DAYS) {
      ctx.addIssue({ code: 'custom', path: ['to'], message: `Rentang maksimal ${MAX_REPORT_DAYS} hari.` })
    }
  })
