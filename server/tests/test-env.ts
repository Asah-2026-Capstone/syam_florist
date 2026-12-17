// Konfigurasi lingkungan pengujian: database memakai schema terpisah "sf_test" agar data asli tidak tersentuh.
import fs from 'node:fs'
import path from 'node:path'

export const TEST_ADMIN = { email: 'admin.test@syamflorist.id', password: 'rahasia-test-123', name: 'Admin Pengujian' }
export const TEST_SUPERADMIN = { email: 'superadmin.test@syamflorist.id', password: 'rahasia-super-123', name: 'Superadmin Pengujian' }

export function withSchema(databaseUrl: string, schema: string) {
  const url = new URL(databaseUrl)
  url.searchParams.set('schema', schema)
  return url.toString()
}

export function loadTestEnv() {
  const envFile = path.resolve(__dirname, '../.env')
  if (fs.existsSync(envFile)) process.loadEnvFile(envFile)
  const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL
  if (!base || !/^postgres(ql)?:\/\//.test(base)) {
    throw new Error('DATABASE_URL belum diisi di server/.env. Pengujian API membutuhkan koneksi PostgreSQL (Neon).')
  }
  return {
    DATABASE_URL: base,
    NODE_ENV: 'test',
    JWT_SECRET: 'kunci-jwt-khusus-pengujian-minimal-32-karakter',
    ADMIN_SEED_EMAIL: TEST_ADMIN.email,
    ADMIN_SEED_PASSWORD: TEST_ADMIN.password,
    ADMIN_SEED_NAME: TEST_ADMIN.name,
    SUPERADMIN_SEED_EMAIL: TEST_SUPERADMIN.email,
    SUPERADMIN_SEED_PASSWORD: TEST_SUPERADMIN.password,
    SUPERADMIN_SEED_NAME: TEST_SUPERADMIN.name,
    CLIENT_URL: 'http://localhost:5173',
    // Layanan model tidak pernah dipanggil sungguhan; fetch dipalsukan per kasus
    AI_SERVICE_URL: 'http://model.test',
    AI_TIMEOUT_MS: '800',
    // Skenario rekomendasi memanggil endpoint AI 21 kali sebelum uji rate limit (10 permintaan lagi harus kena 429)
    RATE_LIMIT_AI_MAX: '26',
    CLOUDINARY_CLOUD_NAME: '',
    CLOUDINARY_API_KEY: '',
    CLOUDINARY_API_SECRET: '',
    // Pengujian tidak pernah mengirim WhatsApp sungguhan; gateway dipalsukan per kasus
    WA_GATEWAY_TOKEN: '',
    WA_GATEWAY_BASE_URL: 'https://wa-gateway.test/send',
    WA_ADMIN_TARGET: '6281200000000',
    WA_RETRY_MAX: '2',
    WA_RETRY_DELAY_MS: '1',
    // Banyak skenario membuat pesanan; batas pesanan per jam tidak sedang diuji
    RATE_LIMIT_ORDER_MAX: '200',
  }
}
