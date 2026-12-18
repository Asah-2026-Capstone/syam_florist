// Skema Zod sisi server untuk setiap body, query, dan parameter (PRD Bab 6 & 8).
// Aturan tanggal, slot, WhatsApp, dan kode pesanan memakai fungsi yang sama dengan frontend (/shared).
import { z } from 'zod'
import { MAX_DAYS_AHEAD, TIME_SLOTS, diffDays, openHoursFor, pickupDateBounds, timeSlotsFor, todayWib } from '@shared/dates'
import { formatDate } from '@shared/format'
import { ORDER_CODE_PATTERN } from '@shared/order-code'
import { MAX_ORDER_ITEMS } from '@shared/order-rules'
import { MAX_STEMS_PER_FLOWER } from '@shared/custom-estimate'
import { isValidWhatsapp } from '@shared/phone'
import {
  CANCEL_REASONS,
  CATEGORIES,
  CUSTOM_KINDS,
  CUSTOM_SIZES,
  FULFILLMENT_METHODS,
  MAX_CUSTOM_ITEMS,
  WRAPPINGS,
  MAX_MONEY_SHEETS,
  MIN_MONEY_SHEETS,
  MONEY_DENOMINATIONS,
  MONEY_SOURCES,
  needsFlowerStep,
  OCCASIONS,
  ORDER_SOURCES,
  ORDER_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  ROLES,
  SETTABLE_PAYMENT_STATUSES,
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

// ===== Publik: pesanan custom (docs/SPEK-CUSTOM.md) =====
const optionId = z.string().trim().min(1).max(40)

export const customItemSchema = z
  .object({
    kind: z.enum(CUSTOM_KINDS, {
      errorMap: () => ({ message: 'Pilih jenis rangkaian.' }),
    }),
    // Buket bunga tidak memilih ukuran: ukurannya ditentukan server dari total tangkai (dicek di superRefine)
    size: z
      .enum(CUSTOM_SIZES, {
        errorMap: () => ({ message: 'Pilih ukuran rangkaian.' }),
      })
      .optional(),
    occasion: z.enum(OCCASIONS).optional(),
    // Khusus buket bunga: setiap baris = satu bunga, satu warna, dan jumlah tangkainya
    stems: z
      .array(
        z.object({
          flowerId: optionId,
          colorId: optionId,
          quantity: z.coerce
            .number()
            .int('Jumlah tangkai harus bilangan bulat.')
            .min(1, 'Minimal 1 tangkai.')
            .max(MAX_STEMS_PER_FLOWER, `Maksimal ${MAX_STEMS_PER_FLOWER} tangkai per bunga.`),
        }),
      )
      .max(30, 'Terlalu banyak bunga dipilih.')
      .refine(
        (lines) => new Set(lines.map((l) => `${l.flowerId}:${l.colorId}`)).size === lines.length,
        'Bunga dengan warna yang sama cukup dipilih sekali.',
      )
      .default([]),
    otherFlowers: optionalText(100, 'Bunga lain maksimal 100 karakter.'),
    wrapping: z.enum(WRAPPINGS).optional(),
    ribbonColorId: optionId.optional(),
    moneyDenomination: z.coerce
      .number()
      .refine((v) => (MONEY_DENOMINATIONS as readonly number[]).includes(v), 'Pilih pecahan uang.')
      .optional(),
    moneySheets: z.coerce
      .number()
      .int('Jumlah lembar harus bilangan bulat.')
      .min(MIN_MONEY_SHEETS, `Minimal ${MIN_MONEY_SHEETS} lembar.`)
      .max(MAX_MONEY_SHEETS, `Maksimal ${MAX_MONEY_SHEETS} lembar.`)
      .optional(),
    moneySource: z.enum(MONEY_SOURCES).optional(),
    moneyWithFlowers: z.boolean().optional(),
    cardMessage: optionalText(150, 'Kartu ucapan maksimal 150 karakter.'),
    floristNote: optionalText(500, 'Catatan untuk florist maksimal 500 karakter.'),
    photoUrls: z.array(z.string().max(500)).max(3, 'Maksimal 3 foto referensi.').default([]),
  })
  .superRefine((d, ctx) => {
    const need = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message })
    if (needsFlowerStep(d.kind)) {
      if (d.stems.length === 0) need('stems', 'Pilih minimal satu bunga.')
    } else if (!d.size) {
      need('size', 'Pilih ukuran rangkaian.')
    }
    if (d.kind === 'BUKET_UANG') {
      if (d.moneyDenomination === undefined) need('moneyDenomination', 'Pilih pecahan uang.')
      if (d.moneySheets === undefined) need('moneySheets', 'Isi jumlah lembar uang.')
      if (!d.moneySource) need('moneySource', 'Pilih asal uangnya.')
    }
  })

// ===== Publik: pemesanan (Bab 6 C) =====
export function makeCreateOrderSchema(now: Date = new Date()) {
  return z
    .object({
      // Jenis pesanan ditentukan server: ada item custom → CUSTOM. Nilai dari browser hanya untuk kompatibilitas.
      type: z.enum(['PRODUK', 'CUSTOM']).optional(),
      items: z
        .array(
          z.object({
            productId: z.string({ required_error: 'Pilih produk.' }).trim().min(1, 'Pilih produk.').max(40, 'Produk tidak valid.'),
            quantity: z.coerce.number().int('Jumlah harus bilangan bulat.').min(1, 'Jumlah minimal 1.').max(99, 'Jumlah maksimal 99 per produk.'),
          }),
        )
        .max(MAX_ORDER_ITEMS, `Maksimal ${MAX_ORDER_ITEMS} produk berbeda dalam satu pesanan.`)
        .default([]),
      customItems: z.array(customItemSchema).max(MAX_CUSTOM_ITEMS, `Maksimal ${MAX_CUSTOM_ITEMS} rangkaian custom dalam satu pesanan.`).default([]),
      customerName: z.string({ required_error: 'Nama wajib diisi.' }).trim().min(3, 'Nama minimal 3 karakter.').max(80, 'Nama maksimal 80 karakter.'),
      customerPhone: whatsapp,
      pickupDate: dateString,
      pickupTime: z.string().refine((v) => TIME_SLOTS.includes(v), 'Pilih jam antara 08.00 dan 20.00 dengan interval 30 menit.'),
      method: z.enum(FULFILLMENT_METHODS, {
        errorMap: () => ({ message: 'Pilih metode penerimaan.' }),
      }),
      deliveryAddress: optionalText(300, 'Alamat maksimal 300 karakter.'),
      cardMessage: optionalText(200, 'Ucapan kartu maksimal 200 karakter.'),
      referenceText: optionalText(1000, 'Deskripsi referensi maksimal 1000 karakter.'),
      referenceImageUrls: z.array(z.string().max(500)).max(3, 'Maksimal 3 gambar referensi.').default([]),
    })
    .superRefine((input, ctx) => {
      const d = { ...input, type: orderType(input) }
      if (d.items.length === 0 && d.customItems.length === 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['items'],
          message: 'Pilih produk atau rangkaian custom yang ingin dipesan.',
        })
      }
      const ids = d.items.map((i) => i.productId)
      if (new Set(ids).size !== ids.length) {
        ctx.addIssue({
          code: 'custom',
          path: ['items'],
          message: 'Produk yang sama cukup dipilih sekali. Atur jumlahnya saja.',
        })
      }
      if (d.method === 'DIANTAR' && (!d.deliveryAddress || d.deliveryAddress.length < 10)) {
        ctx.addIssue({
          code: 'custom',
          path: ['deliveryAddress'],
          message: 'Alamat pengiriman wajib diisi lengkap (minimal 10 karakter).',
        })
      }
      const { min, max } = pickupDateBounds(d.type, now)
      if (d.pickupDate < min) {
        ctx.addIssue({
          code: 'custom',
          path: ['pickupDate'],
          message: `Tanggal paling cepat ${formatDate(min)} (${d.type === 'CUSTOM' ? 'H+2 untuk pesanan custom' : 'H+1'}).`,
        })
      } else if (d.pickupDate > max) {
        ctx.addIssue({
          code: 'custom',
          path: ['pickupDate'],
          message: `Tanggal paling lambat ${formatDate(max)} (${MAX_DAYS_AHEAD} hari ke depan).`,
        })
      }
      if (TIME_SLOTS.includes(d.pickupTime) && !timeSlotsFor(d.pickupDate).includes(d.pickupTime)) {
        const { open, close } = openHoursFor(d.pickupDate)
        ctx.addIssue({ code: 'custom', path: ['pickupTime'], message: `Hari Minggu toko buka ${open}–${close} WIB. Pilih jam lain.` })
      }
    })
    .transform((d) => ({ ...d, type: orderType(d) }))
}

/** Ada item custom → seluruh pesanan mengikuti alur custom */
function orderType(d: { customItems: unknown[] }): 'PRODUK' | 'CUSTOM' {
  return d.customItems.length > 0 ? 'CUSTOM' : 'PRODUK'
}

export const orderCodeParam = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .refine((v) => ORDER_CODE_PATTERN.test(v), 'Format kode pesanan: JENIS-YYMMDD-XXXX, contoh BKT-261128-K7P2.')

export const checkOrderSchema = z.object({ phone: whatsapp })

export const reviewSchema = z.object({
  phone: whatsapp,
  rating: z.coerce
    .number({ invalid_type_error: 'Pilih jumlah bintang.' })
    .int('Pilih jumlah bintang.')
    .min(1, 'Pilih minimal 1 bintang.')
    .max(5, 'Maksimal 5 bintang.'),
  comment: z.string({ required_error: 'Tulis ulasan Anda.' }).trim().min(10, 'Tulis ulasan minimal 10 karakter.').max(500, 'Ulasan maksimal 500 karakter.'),
})

export const reviewPublishSchema = z.object({
  isPublished: z.boolean({ required_error: 'Status tampil wajib diisi.' }),
})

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

// ===== Superadmin: kelola akun staf =====
const staffName = z.string({ required_error: 'Nama wajib diisi.' }).trim().min(2, 'Nama minimal 2 karakter.').max(60, 'Nama maksimal 60 karakter.')
const staffPassword = z
  .string({ required_error: 'Password wajib diisi.' })
  .min(8, 'Password minimal 8 karakter.')
  .max(72, 'Password maksimal 72 karakter.')
const staffRole = z.enum(ROLES, { errorMap: () => ({ message: 'Peran tidak valid.' }) })

export const createStaffSchema = z.object({
  name: staffName,
  email: loginSchema.shape.email,
  password: staffPassword,
  role: staffRole.default('ADMIN'),
})

export const updateStaffSchema = z
  .object({ name: staffName.optional(), role: staffRole.optional(), isActive: z.boolean().optional() })
  .strict()
  .refine((v) => Object.values(v).some((x) => x !== undefined), { message: 'Tidak ada perubahan yang dikirim.' })

export const resetStaffPasswordSchema = z.object({ password: staffPassword })

// ===== Admin: produk (Bab 6 E) =====
export const productDataSchema = z
  .object({
    name: z.string().trim().min(3, 'Nama produk minimal 3 karakter.').max(80, 'Nama produk maksimal 80 karakter.'),
    category: z.enum(CATEGORIES, {
      errorMap: () => ({ message: 'Pilih kategori produk.' }),
    }),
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

export const availabilitySchema = z.object({
  isAvailable: z.boolean({ required_error: 'Status stok wajib diisi.' }),
})
export const publishSchema = z.object({
  isPublished: z.boolean({ required_error: 'Status tampil wajib diisi.' }),
})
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
  to: z.enum(SETTABLE_PAYMENT_STATUSES, {
    errorMap: () => ({ message: 'Status pembayaran tidak valid.' }),
  }),
  amountPaid: z.coerce.number().int().optional(),
  reason,
})

export const orderStatusSchema = z.object({
  to: z.enum(ORDER_STATUSES, {
    errorMap: () => ({ message: 'Status pesanan tidak valid.' }),
  }),
  reason,
  paidOnSite: z.boolean().optional(),
  // Waktu habis hanya diisi sistem
  cancelReason: z
    .enum(CANCEL_REASONS)
    .refine((v) => v !== 'WAKTU_HABIS', 'Alasan batal tidak valid.')
    .optional(),
})

const rupiah = (min: number, minMessage: string) =>
  z.coerce
    .number({
      required_error: 'Wajib diisi.',
      invalid_type_error: 'Harus berupa angka.',
    })
    .int('Harus bilangan bulat.')
    .min(min, minMessage)
    .refine((v) => v % 1000 === 0, 'Harus kelipatan Rp 1.000.')

export const customPriceSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        finalPrice: rupiah(10_000, 'Harga minimal Rp 10.000.'),
        note: optionalText(500, 'Catatan maksimal 500 karakter.'),
      }),
    )
    .min(1, 'Isi harga final untuk setiap rangkaian.'),
  shippingFee: rupiah(0, 'Ongkir tidak boleh negatif.').optional(),
})

export const shippingFeeSchema = z.object({
  shippingFee: rupiah(0, 'Ongkir tidak boleh negatif.'),
})

export const adminNoteSchema = z.object({
  note: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter.'),
})

/** Hapus pesanan (khusus Superadmin): kode pesanan diketik ulang sebagai pengaman salah klik */
export const deleteOrderSchema = z.object({
  confirmCode: z
    .string({ required_error: 'Ketik kode pesanan untuk konfirmasi.' })
    .trim()
    .transform((v) => v.toUpperCase()),
})

// ===== Admin: transaksi manual (Bab 6 F) =====
export const manualTransactionSchema = z
  .object({
    productId: optionalText(40, 'Produk tidak valid.'),
    customProductName: optionalText(80, 'Nama produk maksimal 80 karakter.'),
    quantity: z.coerce.number().int('Jumlah harus bilangan bulat.').min(1, 'Jumlah minimal 1.').max(999, 'Jumlah maksimal 999.'),
    unitPrice: z.coerce.number().int().min(1000, 'Harga satuan minimal Rp 1.000.'),
    paymentMethod: z.enum(PAYMENT_METHODS),
    paymentStatus: z.enum(SETTABLE_PAYMENT_STATUSES),
    amountPaid: z.coerce.number().int().min(0).optional(),
    customerName: optionalText(80, 'Nama maksimal 80 karakter.'),
    customerPhone: optionalText(20, 'Nomor WhatsApp tidak valid.'),
    notes: optionalText(1000, 'Catatan maksimal 1000 karakter.'),
    sendSummary: z.boolean().default(false),
  })
  .superRefine((d, ctx) => {
    if (!d.productId && (!d.customProductName || d.customProductName.length < 3)) {
      ctx.addIssue({
        code: 'custom',
        path: ['customProductName'],
        message: 'Pilih produk dari daftar atau tulis nama produk (minimal 3 karakter).',
      })
    }
    if (d.paymentStatus === 'DP') {
      if (!d.customerName || d.customerName.length < 3) {
        ctx.addIssue({
          code: 'custom',
          path: ['customerName'],
          message: 'Nama pelanggan wajib diisi untuk pembayaran DP.',
        })
      }
      const total = d.quantity * d.unitPrice
      if (!d.amountPaid || d.amountPaid < 1000 || d.amountPaid >= total) {
        ctx.addIssue({
          code: 'custom',
          path: ['amountPaid'],
          message: 'Nominal DP minimal Rp 1.000 dan harus lebih kecil dari total.',
        })
      }
    }
    if (d.customerPhone && !isValidWhatsapp(d.customerPhone)) {
      ctx.addIssue({
        code: 'custom',
        path: ['customerPhone'],
        message: 'Nomor WhatsApp harus diawali 08 atau 62 dan berisi 10–14 digit.',
      })
    }
    if (d.sendSummary && !d.customerPhone) {
      ctx.addIssue({
        code: 'custom',
        path: ['customerPhone'],
        message: 'Isi nomor WhatsApp untuk mengirim ringkasan.',
      })
    }
  })

// ===== Admin: laporan (Bab 6 G) =====
export const MAX_REPORT_DAYS = 366
export const reportQuerySchema = z
  .object({
    from: dateString,
    to: dateString,
    granularity: z.enum(['day', 'month']).optional(),
  })
  .superRefine((r, ctx) => {
    if (r.from > r.to)
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: 'Tanggal akhir harus setelah tanggal awal.',
      })
    else if (diffDays(r.from, r.to) + 1 > MAX_REPORT_DAYS) {
      ctx.addIssue({
        code: 'custom',
        path: ['to'],
        message: `Rentang maksimal ${MAX_REPORT_DAYS} hari.`,
      })
    }
  })
