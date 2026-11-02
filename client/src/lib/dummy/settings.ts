// Data toko dummy. Di Tahap 2 nilai rekening dibaca dari variabel lingkungan backend, bukan dari kode frontend.
import type { ShopSetting } from '../types'

export const DUMMY_SETTING: ShopSetting = {
  bankName: 'Bank BCA',
  accountNo: '1234567890',
  accountName: 'Syam Florist',
  dpPercent: 50,
  shopAddress: 'Jl. Margonda Raya No. 21, Pondok Cina, Beji, Kota Depok, Jawa Barat 16424',
  openHours: 'Senin–Sabtu 08.00–20.00 WIB, Minggu 09.00–17.00 WIB',
  whatsappAdmin: '6281298765432',
}

export const SHOP_INFO = {
  name: 'Syam Florist',
  city: 'Depok',
  instagram: 'syamflorist',
  instagramUrl: 'https://instagram.com/syamflorist',
  tiktok: 'syamflorist',
  tiktokUrl: 'https://tiktok.com/@syamflorist',
  serviceAreas: ['Beji', 'Pancoran Mas', 'Sukmajaya', 'Cimanggis', 'Limo', 'Cinere', 'Tapos', 'Bojongsari'],
}

export const DEMO_ADMIN = {
  email: 'admin@syamflorist.id',
  password: 'syamflorist123',
  name: 'Pemilik Syam Florist',
}
