// Sesi admin: JWT di cookie httpOnly (PRD Bab 8). Middleware requireAdmin melindungi /api/admin/*.
// Setiap permintaan memeriksa akun di database, sehingga staf yang dinonaktifkan, dihapus,
// atau diubah perannya langsung terdampak tanpa menunggu token kedaluwarsa.
import type { CookieOptions, NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import type { Role } from '@shared/types'
import { env, isProd } from '../config/env'
import { AppError } from '../lib/errors'
import { prisma } from '../lib/prisma'

export const SESSION_COOKIE = 'sf_session'
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000

/** Isi token: cukup id akun; data lain selalu dibaca ulang dari database */
export interface SessionClaims {
  sub: string
}

/** Akun yang sedang masuk, tersedia di req.admin setelah requireAdmin */
export interface AdminClaims {
  sub: string
  email: string
  name: string
  role: Role
}

declare module 'express-serve-static-core' {
  interface Request {
    admin?: AdminClaims
  }
}

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  path: '/',
}

export function setSessionCookie(res: Response, claims: SessionClaims) {
  const token = jwt.sign({ sub: claims.sub }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] })
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, maxAge: SEVEN_DAYS_MS })
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions)
}

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[SESSION_COOKIE]
  if (!token) return next(new AppError('UNAUTHORIZED', 'Silakan masuk sebagai admin terlebih dahulu.'))
  let payload: SessionClaims
  try {
    payload = jwt.verify(token, env.JWT_SECRET) as SessionClaims
  } catch {
    return next(new AppError('UNAUTHORIZED'))
  }
  try {
    const user = payload.sub
      ? await prisma.user.findUnique({ where: { id: payload.sub }, select: { id: true, email: true, name: true, role: true, isActive: true } })
      : null
    if (!user) return next(new AppError('UNAUTHORIZED'))
    if (!user.isActive) return next(new AppError('UNAUTHORIZED', 'Akun Anda sudah dinonaktifkan. Hubungi Superadmin toko.'))
    req.admin = { sub: user.id, email: user.email, name: user.name, role: user.role }
    next()
  } catch (error) {
    next(error)
  }
}

/** Dipasang setelah requireAdmin: hanya Superadmin (mengelola akun staf) */
export function requireSuperadmin(req: Request, _res: Response, next: NextFunction) {
  if (req.admin?.role !== 'SUPERADMIN') return next(new AppError('FORBIDDEN', 'Halaman ini khusus Superadmin.'))
  next()
}
