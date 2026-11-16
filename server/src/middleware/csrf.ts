// Proteksi CSRF dengan pemeriksaan Origin (PRD Task 3.2). Browser selalu mengirim header Origin
// pada permintaan POST/PUT/PATCH/DELETE, sehingga situs lain tidak bisa memakai cookie sesi admin.
import type { NextFunction, Request, Response } from 'express'
import { env } from '../config/env'
import { AppError } from '../lib/errors'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const allowedOrigin = new URL(env.CLIENT_URL).origin

function requestOrigin(req: Request) {
  const origin = req.get('origin')
  if (origin) return origin
  const referer = req.get('referer')
  if (!referer) return null
  try {
    return new URL(referer).origin
  } catch {
    return 'invalid'
  }
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction) {
  if (SAFE_METHODS.has(req.method)) return next()
  const origin = requestOrigin(req)
  // Tanpa Origin maupun Referer berarti bukan dari browser (misalnya curl), jadi tidak membawa cookie korban
  if (origin === null || origin === allowedOrigin) return next()
  next(new AppError('FORBIDDEN', 'Permintaan ditolak karena tidak berasal dari situs Syam Florist.'))
}
