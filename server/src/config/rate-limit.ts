// Rate limit per IP (PRD Bab 8): login 5/15 menit, AI 10/15 menit, pemesanan 20/jam.
import rateLimit from 'express-rate-limit'
import { env } from './env'

function limiter(windowMs: number, max: number, message: string, skipSuccessfulRequests = false) {
  return rateLimit({
    windowMs,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests,
    handler: (_req, res) => {
      res.status(429).json({ success: false, error: { code: 'RATE_LIMITED', message } })
    },
  })
}

const MIN = 60_000

export const loginLimiter = limiter(
  15 * MIN,
  env.RATE_LIMIT_LOGIN_MAX,
  'Terlalu banyak percobaan masuk. Silakan coba lagi dalam 15 menit.',
  true,
)

export const aiLimiter = limiter(
  15 * MIN,
  env.RATE_LIMIT_AI_MAX,
  'Anda sudah meminta banyak rekomendasi. Silakan coba lagi dalam 15 menit atau jelajahi katalog kami.',
)

export const orderLimiter = limiter(
  60 * MIN,
  env.RATE_LIMIT_ORDER_MAX,
  'Terlalu banyak pesanan dari jaringan Anda. Silakan coba lagi nanti atau hubungi kami lewat WhatsApp.',
)

export const uploadLimiter = limiter(60 * MIN, 40, 'Terlalu banyak unggahan. Silakan coba lagi nanti.')
