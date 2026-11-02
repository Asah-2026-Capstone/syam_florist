// Kode error mengikuti PRD Bab 10; setiap kode dipetakan ke pesan Bahasa Indonesia yang sederhana.

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'NOT_FOUND'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'RATE_LIMITED'
  | 'AI_TIMEOUT'
  | 'AI_UNAVAILABLE'
  | 'PRODUCT_UNAVAILABLE'
  | 'INVALID_STATUS_TRANSITION'
  | 'UPLOAD_FAILED'
  | 'INTERNAL_ERROR'
  | 'NETWORK_ERROR'

export const ERROR_MESSAGE: Record<ApiErrorCode, string> = {
  VALIDATION_ERROR: 'Ada data yang belum sesuai. Periksa kembali isian Anda.',
  NOT_FOUND: 'Data yang Anda cari tidak ditemukan.',
  UNAUTHORIZED: 'Sesi Anda sudah berakhir. Silakan masuk kembali.',
  FORBIDDEN: 'Anda tidak memiliki akses untuk tindakan ini.',
  RATE_LIMITED: 'Terlalu banyak percobaan. Silakan tunggu beberapa menit lalu coba lagi.',
  AI_TIMEOUT: 'Maaf, asisten rekomendasi sedang sibuk. Silakan jelajahi katalog kami atau coba lagi beberapa saat lagi.',
  AI_UNAVAILABLE:
    'Maaf, asisten rekomendasi sedang sibuk. Silakan jelajahi katalog kami atau coba lagi beberapa saat lagi.',
  PRODUCT_UNAVAILABLE: 'Maaf, produk ini sedang habis dan belum bisa dipesan.',
  INVALID_STATUS_TRANSITION: 'Perubahan status ini tidak diizinkan.',
  UPLOAD_FAILED: 'Gambar gagal diunggah. Periksa format dan ukuran file lalu coba lagi.',
  INTERNAL_ERROR: 'Terjadi kendala di sistem kami. Silakan coba lagi beberapa saat lagi.',
  NETWORK_ERROR: 'Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.',
}

export class ApiError extends Error {
  code: ApiErrorCode
  fields?: Record<string, string>

  constructor(code: ApiErrorCode, message?: string, fields?: Record<string, string>) {
    super(message ?? ERROR_MESSAGE[code])
    this.name = 'ApiError'
    this.code = code
    this.fields = fields
  }
}

/** Pesan ramah untuk ditampilkan di toast atau ErrorState */
export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message
  return ERROR_MESSAGE.INTERNAL_ERROR
}
