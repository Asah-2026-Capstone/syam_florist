import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import helmet from 'helmet'
import { env, isProd } from './config/env'
import { prisma } from './lib/prisma'
import { csrfProtection } from './middleware/csrf'
import { errorHandler, notFound } from './middleware/error'
import { adminRouter } from './routes/admin.routes'
import { publicRouter } from './routes/public.routes'
import { LOCAL_UPLOAD_DIR, LOCAL_UPLOAD_ROUTE } from './services/cloudinary.service'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  // Jumlah proxy di depan server (Render = 1, Vercel rewrite + Render = 2) agar rate limit membaca IP asli
  app.set('trust proxy', env.TRUST_PROXY_HOPS)

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(cors({ origin: env.CLIENT_URL, credentials: true }))
  app.use(express.json({ limit: '100kb' }))
  app.use(express.urlencoded({ extended: false, limit: '100kb' }))
  app.use(cookieParser())
  app.use(csrfProtection)

  // Halaman awal API: dibuka langsung di browser untuk memastikan server menyala
  app.get(['/', '/api'], (_req, res) => {
    res.json({
      success: true,
      data: {
        name: 'Syam Florist API',
        message: 'Server API berjalan. Buka situs di alamat frontend.',
        frontend: env.CLIENT_URL,
        health: '/api/health',
      },
    })
  })

  app.get('/api/health', async (_req, res) => {
    const db = await prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false)
    res.status(db ? 200 : 503).json({ success: db, data: { status: db ? 'ok' : 'database-unreachable' } })
  })

  // Gambar unggahan lokal hanya dipakai saat pengembangan tanpa Cloudinary
  if (!isProd) app.use(LOCAL_UPLOAD_ROUTE, express.static(LOCAL_UPLOAD_DIR, { maxAge: '1h', fallthrough: false }))

  app.use('/api/admin', adminRouter)
  app.use('/api', publicRouter)

  app.use(notFound)
  app.use(errorHandler)
  return app
}
