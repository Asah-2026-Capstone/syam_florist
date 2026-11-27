// Label Bahasa Indonesia untuk setiap enum.
import type {
  CancelReason,
  Category,
  CustomKind,
  CustomSize,
  MoneySource,
  Wrapping,
  FulfillmentMethod,
  Occasion,
  OrderSource,
  OrderStatus,
  Role,
  OrderType,
  PaymentMethod,
  PaymentStatus,
} from './types'

export const CATEGORY_LABEL: Record<Category, string> = {
  BUKET_MAWAR: 'Buket Mawar',
  BUKET_LILI: 'Buket Lili',
  BUKET_MATAHARI: 'Buket Matahari',
  BUKET_ROMANTIS: 'Buket Romantis',
  BUKET_ULTAH: 'Buket Ulang Tahun',
  BUKET_WISUDA: 'Buket Wisuda',
  BUKET_UANG: 'Buket Uang',
  BUNGA_MEJA: 'Bunga Meja',
  KARANGAN_PAPAN: 'Karangan Bunga Papan',
  STANDING_FLOWER: 'Standing Flower',
  DEKORASI_ACARA: 'Dekorasi Acara',
}

export const OCCASION_LABEL: Record<Occasion, string> = {
  WISUDA: 'Wisuda',
  SIDANG: 'Sidang',
  PERNIKAHAN: 'Pernikahan',
  ULANG_TAHUN: 'Ulang Tahun',
  ANNIVERSARY: 'Anniversary',
  DUKA: 'Duka',
  GRAND_OPENING: 'Grand Opening',
  UMUM: 'Umum',
}

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  PRODUK: 'Produk Siap Jadi',
  CUSTOM: 'Custom',
}

export const METHOD_LABEL: Record<FulfillmentMethod, string> = {
  AMBIL_TOKO: 'Ambil di Toko',
  DIANTAR: 'Diantar',
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  MENUNGGU_HARGA: 'Menunggu Harga',
  MENUNGGU_PEMBAYARAN: 'Menunggu Pembayaran',
  DP: 'DP',
  LUNAS: 'Lunas',
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  MENUNGGU_KONFIRMASI: 'Menunggu Konfirmasi',
  DIPROSES: 'Diproses',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
}

export const ROLE_LABEL: Record<Role, string> = {
  SUPERADMIN: 'Superadmin',
  ADMIN: 'Admin',
}

export const SOURCE_LABEL: Record<OrderSource, string> = {
  ONLINE: 'Online',
  MANUAL: 'Manual',
}

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  TRANSFER: 'Transfer',
  TUNAI: 'Tunai',
  QRIS: 'QRIS',
}

export const CANCEL_REASON_LABEL: Record<CancelReason, string> = {
  WAKTU_HABIS: 'Bukti bayar tidak diunggah tepat waktu',
  DIBATALKAN_ADMIN: 'Dibatalkan admin',
  HARGA_DITOLAK: 'Pelanggan tidak setuju dengan harga',
  BUNGA_TIDAK_TERSEDIA: 'Bunga tidak tersedia',
}

export const CUSTOM_KIND_LABEL: Record<CustomKind, string> = {
  BUKET: 'Buket bunga',
  BUKET_UANG: 'Buket uang',
  BUNGA_MEJA: 'Bunga meja',
  PAPAN: 'Papan bunga',
  STANDING: 'Standing flower',
}

export const CUSTOM_SIZE_LABEL: Record<CustomSize, string> = {
  KECIL: 'Kecil',
  SEDANG: 'Sedang',
  BESAR: 'Besar',
}

export const WRAPPING_LABEL: Record<Wrapping, string> = {
  KERTAS_KREM: 'Kertas krem',
  KERTAS_PUTIH: 'Kertas putih',
  SESUAI_REFERENSI: 'Sesuai foto referensi',
  TERSERAH_FLORIST: 'Terserah florist',
}

export const MONEY_SOURCE_LABEL: Record<MoneySource, string> = {
  PELANGGAN: 'Uang dari pelanggan',
  TOKO: 'Disediakan toko',
}

/** Label nilai di riwayat status (enum pembayaran atau pesanan) */
export function statusValueLabel(value: string) {
  return PAYMENT_STATUS_LABEL[value as PaymentStatus] ?? ORDER_STATUS_LABEL[value as OrderStatus] ?? value
}
