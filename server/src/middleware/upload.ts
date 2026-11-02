// Unggahan gambar: multer di memori, batas 5 MB per file, hanya JPG/PNG/WebP.
// Tipe diperiksa dari isi file (magic bytes), bukan hanya dari ekstensi atau header browser.
import multer from 'multer'
import { AppError } from '../lib/errors'

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']

export function detectImageType(buf: Buffer): string | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg'
  if (buf.length >= 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png'
  if (buf.length >= 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  return null
}

export function imageUpload(maxFiles: number) {
  return multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_IMAGE_BYTES, files: maxFiles },
    fileFilter: (_req, file, cb) => {
      if (!ALLOWED.includes(file.mimetype)) {
        cb(new AppError('UPLOAD_FAILED', `${file.originalname}: format gambar harus JPG, PNG, atau WebP.`))
        return
      }
      cb(null, true)
    },
  })
}

/** Pastikan isi setiap file benar-benar gambar yang diizinkan */
export function assertImageContents(files: Express.Multer.File[]) {
  for (const f of files) {
    const real = detectImageType(f.buffer)
    if (!real || !ALLOWED.includes(real)) {
      throw new AppError('UPLOAD_FAILED', `${f.originalname}: isi file bukan gambar JPG, PNG, atau WebP yang valid.`)
    }
  }
}
