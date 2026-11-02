import type { ErrorRequestHandler, RequestHandler } from 'express'
import { MulterError } from 'multer'
import { Prisma } from '@prisma/client'
import { ZodError } from 'zod'
import { AppError, DEFAULT_MESSAGE, zodFields } from '../lib/errors'

export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError('NOT_FOUND', 'Alamat API tidak ditemukan.'))
}

function normalize(err: unknown): AppError {
  if (err instanceof AppError) return err
  if (err instanceof ZodError) {
    const fields = zodFields(err)
    return new AppError('VALIDATION_ERROR', Object.values(fields)[0], fields)
  }
  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') return new AppError('UPLOAD_FAILED', 'Ukuran gambar maksimal 5 MB per file.')
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return new AppError('UPLOAD_FAILED', 'Jumlah gambar melebihi batas yang diizinkan.')
    }
    return new AppError('UPLOAD_FAILED')
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') return new AppError('NOT_FOUND')
  if (typeof err === 'object' && err && 'type' in err && (err as { type: string }).type === 'entity.parse.failed') {
    return new AppError('VALIDATION_ERROR', 'Format data yang dikirim tidak valid.')
  }
  return new AppError('INTERNAL_ERROR', DEFAULT_MESSAGE.INTERNAL_ERROR)
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const appErr = normalize(err)
  if (appErr.code === 'INTERNAL_ERROR') console.error(`[${req.method} ${req.originalUrl}]`, err)
  res.status(appErr.status).json({
    success: false,
    error: { code: appErr.code, message: appErr.message, ...(appErr.fields ? { fields: appErr.fields } : {}) },
  })
}
