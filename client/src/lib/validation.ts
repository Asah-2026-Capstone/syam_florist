// Skema Zod untuk seluruh form. Aturan mengikuti PRD Bab 6. Skema yang sama akan dipakai ulang di backend (Tahap 2).
import { z } from 'zod'
import { CATEGORIES, FULFILLMENT_METHODS, OCCASIONS, PAYMENT_METHODS, ROLES, SETTABLE_PAYMENT_STATUSES } from './types'
import { MAX_DAYS_AHEAD, TIME_SLOTS, diffDays, openHoursFor, pickupDateBounds, timeSlotsFor, todayWib } from './dates'
import { formatDate } from './format'
import { isValidWhatsapp } from './phone'
import { ORDER_CODE_PATTERN } from './order-code'
import { MAX_ORDER_ITEMS } from './order-rules'

export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_REFERENCE_FILES = 3

export function imageFileError(file: { type: string; size: number }) {
  if (!IMAGE_MIME_TYPES.includes(file.type as (typeof IMAGE_MIME_TYPES)[number])) {
    return 'Format gambar harus JPG, PNG, atau WebP.'
  }
  if (file.size > MAX_IMAGE_BYTES) return 'Ukuran gambar maksimal 5 MB.'
  return null
}

const imageFile = z.custom<File>((v) => typeof v === 'object' && v !== null && 'size' in v && 'type' in v, {
  message: 'Berkas tidak valid.',
})

const imageFiles = (max: number) =>
  z
    .array(imageFile)
    .max(max, `Maksimal ${max} gambar.`)
    .superRefine((files, ctx) => {
      files.forEach((file, i) => {
        const err = imageFileError(file)
        if (err) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${file.name}: ${err}`, path: [i] })
      })
    })

const whatsapp = z
  .string()
  .trim()
  .min(1, 'Nomor WhatsApp wajib diisi.')
  .refine(isValidWhatsapp, 'Nomor WhatsApp harus diawali 08 atau 62 dan berisi 10–14 digit.')

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pilih tanggal terlebih dahulu.')

// ===== Pemesanan (Bab 6 C) =====
export function makeOrderSchema(now: Date = new Date()) {
  return z
    .object({
      type: z.enum(['PRODUK', 'CUSTOM']),
      items: z
        .array(
          z.object({
            productId: z.string(),
            quantity: z.coerce
              .number({ invalid_type_error: 'Jumlah harus berupa angka.' })
              .int('Jumlah harus bilangan bulat.')
              .min(1, 'Jumlah minimal 1.')
              .max(99, 'Jumlah maksimal 99 per produk.'),
          }),
        )
        .max(MAX_ORDER_ITEMS, `Maksimal ${MAX_ORDER_ITEMS} produk berbeda dalam satu pesanan.`),
      // Pilihan rangkaian custom tidak ada di form ini: diambil dari draf wizard /pesan/custom
      customerName: z
        .string()
        .trim()
        .min(3, 'Nama minimal 3 karakter.')
        .max(80, 'Nama maksimal 80 karakter.'),
      customerPhone: whatsapp,
      pickupDate: dateString,
      pickupTime: z.string().refine((v) => TIME_SLOTS.includes(v), 'Pilih jam antara 08.00 dan 20.00.'),
      method: z.enum(FULFILLMENT_METHODS),
      deliveryAddress: z.string().trim().max(300, 'Alamat maksimal 300 karakter.').optional(),
      cardMessage: z.string().trim().max(200, 'Ucapan kartu maksimal 200 karakter.').optional(),
      referenceText: z.string().trim().max(1000, 'Deskripsi referensi maksimal 1000 karakter.').optional(),
      referenceFiles: imageFiles(MAX_REFERENCE_FILES),
    })
    .superRefine((data, ctx) => {
      if (data.type === 'PRODUK') {
        if (data.items.length === 0) {
          ctx.addIssue({ code: 'custom', path: ['items'], message: 'Pilih produk yang ingin dipesan.' })
        }
        const seen = new Set<string>()
        data.items.forEach((item, i) => {
          if (!item.productId) {
            ctx.addIssue({ code: 'custom', path: ['items', i, 'productId'], message: 'Pilih produk yang ingin dipesan.' })
          } else if (seen.has(item.productId)) {
            ctx.addIssue({ code: 'custom', path: ['items', i, 'productId'], message: 'Produk ini sudah dipilih. Atur jumlahnya saja.' })
          }
          seen.add(item.productId)
        })
      }
      if (data.method === 'DIANTAR' && (!data.deliveryAddress || data.deliveryAddress.length < 10)) {
        ctx.addIssue({
          code: 'custom',
          path: ['deliveryAddress'],
          message: 'Alamat pengiriman wajib diisi lengkap (minimal 10 karakter).',
        })
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(data.pickupDate)) {
        const { min, max } = pickupDateBounds(data.type, now)
        if (data.pickupDate < min) {
          const rule = data.type === 'CUSTOM' ? 'H+2 untuk pesanan custom' : 'H+1'
          ctx.addIssue({
            code: 'custom',
            path: ['pickupDate'],
            message: `Tanggal paling cepat ${formatDate(min)} (${rule}).`,
          })
        } else if (data.pickupDate > max) {
          ctx.addIssue({
            code: 'custom',
            path: ['pickupDate'],
            message: `Tanggal paling lambat ${formatDate(max)} (${MAX_DAYS_AHEAD} hari ke depan).`,
          })
        }
        if (TIME_SLOTS.includes(data.pickupTime) && !timeSlotsFor(data.pickupDate).includes(data.pickupTime)) {
          const { open, close } = openHoursFor(data.pickupDate)
          ctx.addIssue({ code: 'custom', path: ['pickupTime'], message: `Hari Minggu toko buka ${open}–${close} WIB. Pilih jam lain.` })
        }
      }
    })
}
export type OrderFormValues = z.infer<ReturnType<typeof makeOrderSchema>>

// ===== Bukti transfer (Bab 6 D) =====
export function makeProofSchema(now: Date = new Date()) {
  return z.object({
    file: z
      .custom<File | null>((v) => v === null || (typeof v === 'object' && 'size' in (v as object)), {
        message: 'Berkas tidak valid.',
      })
      .superRefine((f, ctx) => {
        if (!f) {
          ctx.addIssue({ code: 'custom', message: 'Pilih foto bukti transfer.' })
          return
        }
        const err = imageFileError(f)
        if (err) ctx.addIssue({ code: 'custom', message: err })
      }),
    amount: z.coerce
      .number({ invalid_type_error: 'Nominal harus berupa angka.' })
      .int()
      .min(1000, 'Nominal minimal Rp 1.000.'),
    transferAt: dateString.refine(
      (d) => d <= todayWib(now),
      'Tanggal transfer tidak boleh melebihi hari ini.',
    ),
  })
}
export type ProofFormValues = z.infer<ReturnType<typeof makeProofSchema>>

// ===== Cek status pesanan =====
export const checkOrderSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Kode pesanan wajib diisi.')
    .transform((v) => v.toUpperCase())
    .refine((v) => ORDER_CODE_PATTERN.test(v), 'Format kode pesanan: JENIS-YYMMDD-XXXX, contoh BKT-261128-K7P2.'),
  phone: whatsapp,
})
export type CheckOrderValues = z.infer<typeof checkOrderSchema>

// ===== Rekomendasi AI (Bab 6 B) =====
export const aiQuestionSchema = z.object({
  question: z
    .string()
    .trim()
    .min(5, 'Tulis pertanyaan minimal 5 karakter.')
    .max(300, 'Pertanyaan maksimal 300 karakter.'),
})
export type AiQuestionValues = z.infer<typeof aiQuestionSchema>

// ===== Login admin =====
export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email wajib diisi.').email('Format email belum benar.'),
  password: z.string().min(1, 'Password wajib diisi.'),
})
export type LoginValues = z.infer<typeof loginSchema>

// ===== Kelola staf (Superadmin) — sama dengan validator server =====
const staffName = z.string().trim().min(2, 'Nama minimal 2 karakter.').max(60, 'Nama maksimal 60 karakter.')
export const staffPassword = z.string().min(8, 'Password minimal 8 karakter.').max(72, 'Password maksimal 72 karakter.')
export const staffCreateSchema = z.object({
  name: staffName,
  email: loginSchema.shape.email,
  password: staffPassword,
  role: z.enum(ROLES),
})
export type StaffCreateValues = z.infer<typeof staffCreateSchema>
export const staffEditSchema = z.object({ name: staffName, role: z.enum(ROLES) })
export type StaffEditValues = z.infer<typeof staffEditSchema>
export const staffPasswordSchema = z.object({ password: staffPassword })

// ===== Produk (Bab 6 E) =====
export const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(3, 'Nama produk minimal 3 karakter.')
      .max(80, 'Nama produk maksimal 80 karakter.'),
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
      .min(20, 'Deskripsi minimal 20 karakter agar pelanggan paham isi produk.')
      .max(2000, 'Deskripsi maksimal 2000 karakter.'),
    imageUrls: z.array(z.string()),
    newImages: imageFiles(6),
    isAvailable: z.boolean(),
    isPublished: z.boolean(),
  })
  .superRefine((data, ctx) => {
    const total = data.imageUrls.length + data.newImages.length
    if (total > 6) ctx.addIssue({ code: 'custom', path: ['newImages'], message: 'Maksimal 6 gambar per produk.' })
    if (data.isPublished && total === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['newImages'],
        message: 'Produk yang dipublikasikan wajib memiliki minimal satu gambar.',
      })
    }
  })
export type ProductFormValues = z.infer<typeof productFormSchema>

// ===== Transaksi manual (Bab 6 F) =====
export const manualTransactionSchema = z
  .object({
    productId: z.string().optional(),
    customProductName: z.string().trim().max(80, 'Nama produk maksimal 80 karakter.').optional(),
    quantity: z.coerce
      .number({ invalid_type_error: 'Jumlah harus berupa angka.' })
      .int('Jumlah harus bilangan bulat.')
      .min(1, 'Jumlah minimal 1.')
      .max(999, 'Jumlah maksimal 999.'),
    unitPrice: z.coerce
      .number({ invalid_type_error: 'Harga harus berupa angka.' })
      .int()
      .min(1000, 'Harga satuan minimal Rp 1.000.'),
    paymentMethod: z.enum(PAYMENT_METHODS),
    paymentStatus: z.enum(SETTABLE_PAYMENT_STATUSES),
    amountPaid: z.coerce.number().int().min(0).optional(),
    customerName: z.string().trim().max(80, 'Nama maksimal 80 karakter.').optional(),
    customerPhone: z.string().trim().optional(),
    notes: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter.').optional(),
    sendSummary: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (!data.productId && (!data.customProductName || data.customProductName.length < 3)) {
      ctx.addIssue({
        code: 'custom',
        path: ['customProductName'],
        message: 'Pilih produk dari daftar atau tulis nama produk (minimal 3 karakter).',
      })
    }
    if (data.paymentStatus === 'DP') {
      if (!data.customerName || data.customerName.length < 3) {
        ctx.addIssue({
          code: 'custom',
          path: ['customerName'],
          message: 'Nama pelanggan wajib diisi untuk pembayaran DP.',
        })
      }
      const total = data.quantity * data.unitPrice
      if (!data.amountPaid || data.amountPaid < 1000 || data.amountPaid >= total) {
        ctx.addIssue({
          code: 'custom',
          path: ['amountPaid'],
          message: 'Nominal DP minimal Rp 1.000 dan harus lebih kecil dari total.',
        })
      }
    }
    if (data.customerPhone && !isValidWhatsapp(data.customerPhone)) {
      ctx.addIssue({
        code: 'custom',
        path: ['customerPhone'],
        message: 'Nomor WhatsApp harus diawali 08 atau 62 dan berisi 10–14 digit.',
      })
    }
    if (data.sendSummary && !data.customerPhone) {
      ctx.addIssue({
        code: 'custom',
        path: ['customerPhone'],
        message: 'Isi nomor WhatsApp untuk mengirim ringkasan.',
      })
    }
  })
export type ManualTransactionValues = z.infer<typeof manualTransactionSchema>

// ===== Admin: ubah status & harga =====
export const statusReasonSchema = z.object({
  reason: z.string().trim().min(5, 'Tulis alasan minimal 5 karakter.').max(500, 'Alasan maksimal 500 karakter.'),
})

/** Harga final satu rangkaian custom (sama dengan aturan server) */
export const finalPriceSchema = z.coerce
  .number({ invalid_type_error: 'Harga harus berupa angka.' })
  .int()
  .min(10000, 'Harga minimal Rp 10.000.')
  .refine((v) => v % 1000 === 0, 'Harga harus kelipatan Rp 1.000.')

export const shippingFeeSchema = z.coerce
  .number({ invalid_type_error: 'Ongkir harus berupa angka.' })
  .int()
  .min(0, 'Ongkir tidak boleh negatif.')
  .refine((v) => v % 1000 === 0, 'Ongkir harus kelipatan Rp 1.000.')

export const adminNoteSchema = z.object({
  note: z.string().trim().max(1000, 'Catatan maksimal 1000 karakter.'),
})

// ===== Laporan (Bab 6 G) =====
export const MAX_REPORT_DAYS = 366
export const reportRangeSchema = z
  .object({ from: dateString, to: dateString })
  .superRefine((r, ctx) => {
    if (r.from > r.to) {
      ctx.addIssue({ code: 'custom', path: ['to'], message: 'Tanggal akhir harus setelah tanggal awal.' })
    } else if (diffDays(r.from, r.to) + 1 > MAX_REPORT_DAYS) {
      ctx.addIssue({ code: 'custom', path: ['to'], message: `Rentang maksimal ${MAX_REPORT_DAYS} hari.` })
    }
  })
