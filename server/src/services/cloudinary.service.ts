// Penyimpanan gambar. Produksi: Cloudinary (WebP, lebar maks. 1600px).
// Pengembangan tanpa kunci Cloudinary: disimpan sementara di server/uploads agar fitur tetap bisa dicoba.
import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { v2 as cloudinary, type UploadApiResponse } from 'cloudinary'
import { cloudinaryEnabled, env, isProd } from '../config/env'
import { AppError } from '../lib/errors'
import { detectImageType } from '../middleware/upload'

export type UploadKind = 'products' | 'references' | 'proofs'

export const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads')
export const LOCAL_UPLOAD_ROUTE = '/api/files'

if (cloudinaryEnabled) {
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  })
} else if (!isProd) {
  console.warn('[upload] Kunci Cloudinary belum diisi. Gambar disimpan sementara di server/uploads (hanya untuk pengembangan).')
}

function uploadToCloudinary(buffer: Buffer, kind: UploadKind) {
  return new Promise<UploadApiResponse>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: `${env.CLOUDINARY_FOLDER}/${kind}`,
        resource_type: 'image',
        format: 'webp',
        transformation: [{ width: 1600, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => (error || !result ? reject(error) : resolve(result)),
    )
    stream.end(buffer)
  })
}

async function saveLocally(buffer: Buffer, kind: UploadKind) {
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[detectImageType(buffer) ?? 'image/jpeg']
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`
  await fs.mkdir(path.join(LOCAL_UPLOAD_DIR, kind), { recursive: true })
  await fs.writeFile(path.join(LOCAL_UPLOAD_DIR, kind, name), buffer)
  return `${LOCAL_UPLOAD_ROUTE}/${kind}/${name}`
}

export async function uploadImages(files: Express.Multer.File[], kind: UploadKind): Promise<string[]> {
  if (!cloudinaryEnabled && isProd) {
    throw new AppError('UPLOAD_FAILED', 'Penyimpanan gambar belum dikonfigurasi. Hubungi admin toko.')
  }
  try {
    return await Promise.all(
      files.map(async (f) => (cloudinaryEnabled ? (await uploadToCloudinary(f.buffer, kind)).secure_url : saveLocally(f.buffer, kind))),
    )
  } catch (err) {
    console.error('[upload] gagal', err)
    throw new AppError('UPLOAD_FAILED')
  }
}

/** URL gambar yang boleh disimpan di database: hanya dari penyimpanan milik toko */
export function isOwnImageUrl(url: string) {
  if (url.startsWith(`${LOCAL_UPLOAD_ROUTE}/`)) return !isProd
  return cloudinaryEnabled && url.startsWith(`https://res.cloudinary.com/${env.CLOUDINARY_CLOUD_NAME}/`)
}
