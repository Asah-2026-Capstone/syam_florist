// Seed data awal (PRD Task 2.3). Aman dijalankan berulang (upsert).
// Isi: akun admin dari env, produk dummy Bab 9, dua pesanan contoh, satu transaksi manual, dan Setting toko.
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'
import { superadminFromEnv } from './dev-accounts'
import { seedCustomOptions } from './seed-custom'
import { seedDemoOrders } from './seed-demo'
import { SEED_PRODUCTS } from './seed-data'

// Produk contoh lama (foto Unsplash) yang sudah dikeluarkan dari katalog
const REMOVED_PRODUCT_IDS = [
  'prd_standing_duka',
  'prd_casablanca_sidang',
  'prd_buket_uang_nikah',
  'prd_dekor_akad_dusty',
  'prd_lili_campur',
  'prd_mawar_pink_ultah',
  'prd_pastel_sidang',
  'prd_garden_rose',
  'prd_mawar_oranye',
]

const prisma = new PrismaClient()

function required(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`${name} wajib diisi di server/.env sebelum menjalankan seed.`)
  return value
}

const date = (d: string) => new Date(`${d}T00:00:00.000Z`)

/** Buat atau perbarui akun dari .env: password, nama, dan peran selalu disamakan dengan isi .env */
async function seedAccount(a: { email: string; password: string; passwordVar: string; name: string; role: 'SUPERADMIN' | 'ADMIN' }) {
  if (a.password.length < 8) {
    // Di production password wajib kuat; di lokal boleh pendek agar mudah dicoba
    if (process.env.NODE_ENV === 'production') throw new Error(`${a.passwordVar} minimal 8 karakter.`)
    console.warn(`Peringatan: ${a.passwordVar} kurang dari 8 karakter. Hanya boleh untuk pengembangan lokal.`)
  }
  const passwordHash = await bcrypt.hash(a.password, 12)
  await prisma.user.upsert({
    where: { email: a.email },
    update: { passwordHash, name: a.name, role: a.role, isActive: true },
    create: { email: a.email, passwordHash, name: a.name, role: a.role },
  })
}

async function main() {
  // ===== Akun panel admin =====
  // ADMIN_SEED_* = akun Admin (operasional toko). Superadmin (kelola staf) diambil dari SUPERADMIN_SEED_*,
  // atau akun bawaan lokal (prisma/dev-accounts.ts) di luar production. Bila keduanya tidak ada
  // (production tanpa SUPERADMIN_SEED_*), akun Admin dari .env sekaligus menjadi Superadmin.
  const superadmin = superadminFromEnv()
  const adminEmail = required('ADMIN_SEED_EMAIL').toLowerCase()
  if (superadmin && superadmin.email === adminEmail) throw new Error('SUPERADMIN_SEED_EMAIL harus berbeda dari ADMIN_SEED_EMAIL.')
  await seedAccount({
    email: adminEmail,
    password: required('ADMIN_SEED_PASSWORD'),
    passwordVar: 'ADMIN_SEED_PASSWORD',
    name: process.env.ADMIN_SEED_NAME ?? 'Pemilik Syam Florist',
    role: superadmin ? 'ADMIN' : 'SUPERADMIN',
  })
  if (superadmin) {
    if (!superadmin.password) throw new Error('SUPERADMIN_SEED_PASSWORD wajib diisi di server/.env bila SUPERADMIN_SEED_EMAIL diisi.')
    await seedAccount({ ...superadmin, passwordVar: 'SUPERADMIN_SEED_PASSWORD', role: 'SUPERADMIN' })
  }

  // ===== Setting toko (rekening dari env, bukan dari kode frontend) =====
  const setting = {
    bankName: process.env.PAYMENT_BANK_NAME ?? 'Bank BCA',
    accountNo: process.env.PAYMENT_ACCOUNT_NUMBER ?? '1234567890',
    accountName: process.env.PAYMENT_ACCOUNT_NAME ?? 'Syam Florist',
    dpPercent: Number(process.env.PAYMENT_DP_PERCENT ?? 50),
    shopAddress: 'Jl. Komjen Pol. M. Jasin, Pasir Gunung Selatan, Cimanggis, Kota Depok, Jawa Barat',
    openHours: 'Senin–Sabtu 08.00–20.00 WIB, Minggu 09.00–17.00 WIB',
  }
  await prisma.setting.upsert({ where: { id: 'default' }, update: setting, create: { id: 'default', ...setting } })

  // ===== Produk =====
  // Produk contoh lama berfoto Unsplash sudah diganti foto asli toko; hapus dari database
  // yang dibuat sebelum perubahan ini. Pesanan yang terkait tetap ada (productId menjadi null).
  const removed = await prisma.product.deleteMany({ where: { id: { in: REMOVED_PRODUCT_IDS } } })
  if (removed.count) console.log(`Produk contoh lama dihapus: ${removed.count}`)

  for (const p of SEED_PRODUCTS) {
    const existing = await prisma.product.findUnique({ where: { id: p.id }, select: { imageUrls: true } })
    if (!existing) {
      await prisma.product.create({ data: p })
    } else if (existing.imageUrls.some((u) => u.includes('images.unsplash.com'))) {
      // Masih memakai foto Unsplash lama: ganti dengan foto asli. Produk lain tidak disentuh
      // agar perubahan yang dibuat admin tetap aman.
      await prisma.product.update({ where: { id: p.id }, data: { imageUrls: p.imageUrls, description: p.description } })
    }
  }
  await prisma.paymentProof.updateMany({
    where: { imageUrl: { contains: 'images.unsplash.com' } },
    data: { imageUrl: '/images/products/buket-mawar-merah-wisuda-elegan.jpg' },
  })

  // ===== Pilihan pesanan custom (bunga, warna, tarif) =====
  await seedCustomOptions(prisma)

  // ===== Pesanan contoh (Bab 9) =====
  const mawar = SEED_PRODUCTS.find((p) => p.id === 'prd_mawar_merah_wisuda')!
  const papan = SEED_PRODUCTS.find((p) => p.id === 'prd_papan_grand_opening')!

  const nadia = await prisma.order.upsert({
    where: { code: 'SF-260612-K7P2' },
    update: {},
    create: {
      code: 'SF-260612-K7P2',
      type: 'PRODUK',
      source: 'ONLINE',
      productId: mawar.id,
      productNameSnapshot: mawar.name,
      quantity: 1,
      // Harga saat pesanan dibuat (sebelum daftar harga dari tim data)
      unitPrice: 350000,
      totalPrice: 350000,
      amountPaid: 175000,
      customerName: 'Nadia Putri',
      customerPhone: '6281234567890',
      pickupDate: date('2026-06-19'),
      pickupTime: '10.30',
      method: 'AMBIL_TOKO',
      cardMessage: 'Selamat wisuda, Sarjana Hebat!',
      paymentMethod: 'TRANSFER',
      paymentStatus: 'DP',
      orderStatus: 'DIPROSES',
      createdAt: new Date('2026-06-12T10:05:00+07:00'),
    },
  })
  if ((await prisma.orderStatusLog.count({ where: { orderId: nadia.id } })) === 0) {
    await prisma.paymentProof.create({
      data: {
        orderId: nadia.id,
        imageUrl: '/images/products/buket-mawar-merah-wisuda-elegan.jpg',
        amount: 175000,
        transferAt: date('2026-06-12'),
        createdAt: new Date('2026-06-12T12:10:00+07:00'),
      },
    })
    await prisma.orderStatusLog.createMany({
      data: [
        { orderId: nadia.id, fromValue: 'MENUNGGU_PEMBAYARAN', toValue: 'DP', actor: 'Pemilik Syam Florist', createdAt: new Date('2026-06-12T13:00:00+07:00') },
        { orderId: nadia.id, fromValue: 'MENUNGGU_KONFIRMASI', toValue: 'DIPROSES', actor: 'Pemilik Syam Florist', createdAt: new Date('2026-06-13T08:30:00+07:00') },
      ],
    })
  }

  await prisma.order.upsert({
    where: { code: 'SF-260613-M3QA' },
    update: {},
    create: {
      code: 'SF-260613-M3QA',
      type: 'PRODUK',
      source: 'ONLINE',
      productId: papan.id,
      productNameSnapshot: papan.name,
      quantity: 1,
      unitPrice: 850000,
      totalPrice: 850000,
      customerName: 'Rizky Pratama',
      customerPhone: '6285712345678',
      pickupDate: date('2026-06-16'),
      pickupTime: '09.00',
      method: 'DIANTAR',
      deliveryAddress: 'Jl. Margonda Raya No. 88, Kemiri Muka, Beji, Depok',
      cardMessage: 'Selamat atas pembukaan toko baru. Semoga lancar dan berkah!',
      createdAt: new Date('2026-06-13T15:40:00+07:00'),
    },
  })

  // ===== Transaksi manual contoh (Bab 9) =====
  await prisma.order.upsert({
    where: { code: 'SF-260614-N2RX' },
    update: {},
    create: {
      code: 'SF-260614-N2RX',
      type: 'PRODUK',
      source: 'MANUAL',
      // Produk aslinya sudah dihapus dari katalog; nama produk tetap tersimpan di snapshot
      productNameSnapshot: 'Buket Lili Campur',
      quantity: 1,
      unitPrice: 250000,
      totalPrice: 250000,
      amountPaid: 250000,
      customNotes: 'lili casablanca 8 tangkai, baby breath, kertas kraft abu, pita cokelat',
      customerName: 'Pelanggan di Toko',
      customerPhone: '',
      pickupDate: date('2026-06-14'),
      pickupTime: '10.00',
      method: 'AMBIL_TOKO',
      paymentMethod: 'TUNAI',
      paymentStatus: 'LUNAS',
      orderStatus: 'SELESAI',
      createdAt: new Date('2026-06-14T10:00:00+07:00'),
    },
  })

  // Ulasan contoh hanya untuk pengembangan agar tampilan beranda bisa dicek.
  // Di production ulasan berasal dari pelanggan asli lewat halaman Cek Pesanan.
  if (process.env.NODE_ENV !== 'production' && (await prisma.review.count()) === 0) {
    const sample = [
      ['Nadia Putri', 5, 'Buketnya rapi dan mawarnya masih segar sampai acara wisuda selesai. Diambil tepat jam yang saya pilih.'],
      ['Rizky Pratama', 5, 'Karangan bunga papan untuk pembukaan toko datang lebih awal dan tulisannya sesuai permintaan.'],
      ['Dewi Anggraini', 4, 'Warna kertasnya sama persis dengan referensi yang saya kirim. Admin cepat membalas konfirmasi.'],
      ['Fajar Hidayat', 5, 'Pesan buket sidang untuk adik, hasilnya cantik dan harganya jelas dari awal.'],
      ['Sari Wulandari', 5, 'Standing flower untuk keluarga yang berduka dirangkai dengan sopan dan diantar tepat waktu.'],
      ['Ahmad Maulana', 4, 'Buket uang untuk lamaran rapi sekali. Proses pesan online-nya mudah diikuti.'],
    ] as const
    await prisma.review.createMany({
      data: sample.map(([customerName, rating, comment], i) => ({
        customerName,
        rating,
        comment,
        isPublished: true,
        createdAt: new Date(Date.UTC(2026, 5, 20 - i * 2, 4)),
      })),
    })
  }

  // Pesanan contoh 90 hari terakhir: hanya untuk pengembangan (dashboard & grafik laporan berisi data)
  if (process.env.NODE_ENV === 'development') {
    const demo = await seedDemoOrders(prisma)
    console.log(`Pesanan contoh: ${demo.removed} lama dihapus, ${demo.created} dibuat.`)
  }

  const counts = await Promise.all([
    prisma.user.count(),
    prisma.product.count(),
    prisma.order.count(),
    prisma.review.count(),
    prisma.flower.count(),
    prisma.color.count(),
    prisma.customRate.count(),
  ])
  console.log(
    `Seed selesai: ${counts[0]} akun staf, ${counts[1]} produk, ${counts[2]} pesanan, ${counts[3]} ulasan, ` +
      `${counts[4]} bunga, ${counts[5]} warna, ${counts[6]} tarif custom.`,
  )
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
