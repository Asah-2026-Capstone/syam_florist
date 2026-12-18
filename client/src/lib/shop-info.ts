// Info merek yang statis. Alamat, jam buka, dan nomor WhatsApp diambil dari API (/api/settings).
// Rekening pembayaran ditulis di sini (PAYMENT_ACCOUNT), tidak lagi dari tabel Setting.
export const PAYMENT_ACCOUNT = {
  bankName: 'Bank BCA',
  accountNo: '8692851632',
  accountName: 'Samsudin',
}

export const SHOP_INFO = {
  name: 'Syam Florist',
  city: 'Depok',
  instagram: 'syamflorist_toko_bunga_depok',
  instagramUrl: 'https://www.instagram.com/syamflorist_toko_bunga_depok/',
  tiktokUrl: 'https://tiktok.com/@syamflorist',
  // Lokasi toko di Google Maps (Jl. Komjen Pol. M. Jasin, Cimanggis)
  mapsUrl: 'https://maps.app.goo.gl/GVvP6NYHWFAn7TBr9',
  coords: { lat: -6.3540805, lng: 106.8367296 },
  serviceAreas: ['Beji', 'Pancoran Mas', 'Sukmajaya', 'Cimanggis', 'Limo', 'Cinere', 'Tapos', 'Bojongsari'],
}
