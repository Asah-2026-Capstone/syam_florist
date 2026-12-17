// Validasi seluruh variabel lingkungan (PRD Bab 10) dengan Zod. Server tidak akan berjalan bila nilai wajib belum benar.
import { z } from 'zod'

const optional = z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), z.string().optional())
const int = (def: number) => z.coerce.number().int().positive().default(def)

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: int(4000),
  CLIENT_URL: z.string().url('CLIENT_URL harus berupa URL, contoh http://localhost:5173').default('http://localhost:5173'),
  DATABASE_URL: z
    .string({ required_error: 'DATABASE_URL wajib diisi.' })
    .regex(/^postgres(ql)?:\/\//, 'DATABASE_URL belum diisi. Salin connection string dari Neon (diawali postgresql://).'),

  JWT_SECRET: z.string().min(32, 'JWT_SECRET minimal 32 karakter acak.'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  CLOUDINARY_FOLDER: z.string().default('syam-florist'),

  // Layanan AI rekomendasi (folder Gen-AI-main/model, FastAPI). Lokal: uvicorn di port 8000.
  // /predict-need memakai AI_TIMEOUT_MS; /generate-reply (Gemini) memakai AI_REPLY_TIMEOUT_MS.
  AI_SERVICE_URL: z
    .string()
    .url('AI_SERVICE_URL harus berupa URL, contoh http://127.0.0.1:8000')
    .default('http://127.0.0.1:8000')
    .transform((v) => v.replace(/\/+$/, '')),
  AI_TIMEOUT_MS: int(12_000),
  // Layanan AI sendiri membatasi Gemini 8 detik lalu memakai teks cadangan, jadi 10 detik cukup
  AI_REPLY_TIMEOUT_MS: int(10_000),
  AI_MAX_RECOMMENDATIONS: int(3),

  WA_GATEWAY_PROVIDER: z.string().default('fonnte'),
  WA_GATEWAY_BASE_URL: z.string().default('https://api.fonnte.com/send'),
  WA_GATEWAY_TOKEN: optional,
  WA_ADMIN_TARGET: z.string().regex(/^62\d{8,13}$/, 'WA_ADMIN_TARGET harus berformat 62xxxxxxxxxx.').default('6281298765432'),
  WA_RETRY_MAX: int(2),
  WA_RETRY_DELAY_MS: int(10_000),

  PAYMENT_BANK_NAME: z.string().default('Bank BCA'),
  PAYMENT_ACCOUNT_NUMBER: z.string().default('1234567890'),
  PAYMENT_ACCOUNT_NAME: z.string().default('Syam Florist'),
  PAYMENT_DP_PERCENT: z.coerce.number().int().min(1).max(100).default(50),

  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  RATE_LIMIT_LOGIN_MAX: int(5),
  RATE_LIMIT_AI_MAX: int(10),
  RATE_LIMIT_ORDER_MAX: int(20),
  CACHE_TTL_SECONDS: int(60),
})

export type Env = z.infer<typeof schema>

function loadEnv(): Env {
  const parsed = schema.safeParse(process.env)
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n')
    console.error(`\nKonfigurasi server belum lengkap. Periksa file server/.env:\n${lines}\n`)
    process.exit(1)
  }
  return parsed.data
}

export const env = loadEnv()
export const isProd = env.NODE_ENV === 'production'
export const cloudinaryEnabled = !!(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET)
