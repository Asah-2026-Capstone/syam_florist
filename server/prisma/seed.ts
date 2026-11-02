// Seed data awal (PRD Task 2.3). Aman dijalankan berulang (upsert).
// Isi: akun admin dari env, produk dummy Bab 9, dua pesanan contoh, satu transaksi manual, dan Setting toko.
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'
import { SEED_PRODUCTS } from './seed-data'

const prisma = new PrismaClient()

function required(name: string) {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`${name} wajib diisi di server/.env sebelum menjalankan seed.`)
  return value
}

const date = (d: string) => new Date(`${d}T00:00:00.000Z`)

async function main() {
  // ===== Admin =====
  const email = required('ADMIN_SEED_EMAIL').toLowerCase()
  const password = required('ADMIN_SEED_PASSWORD')
  if (password.length < 8) throw new Error('ADMIN_SEED_PASSWORD minimal 8 karakter.')
  const passwordHash = await bcrypt.hash(password, 12)
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, name: process.env.ADMIN_SEED_NAME ?? 'Pemilik Syam Florist' },
    create: { email, passwordHash, name: process.env.ADMIN_SEED_NAME ?? 'Pemilik Syam Florist', role: 'ADMIN' },
  })

  // ===== Setting toko (rekening dari env, bukan dari kode frontend) =====
  const setting = {
    bankName: process.env.PAYMENT_BANK_NAME ?? 'Bank BCA',
    accountNo: process.env.PAYMENT_ACCOUNT_NUMBER ?? '1234567890',
    accountName: process.env.PAYMENT_ACCOUNT_NAME ?? 'Syam Florist',
    dpPercent: Number(process.env.PAYMENT_DP_PERCENT ?? 50),
    shopAddress: 'Jl. Margonda Raya No. 21, Pondok Cina, Beji, Kota Depok, Jawa Barat 16424',
    openHours: 'Senin–Sabtu 08.00–20.00 WIB, Minggu 09.00–17.00 WIB',
  }
  await prisma.setting.upsert({ where: { id: 'default' }, update: setting, create: { id: 'default', ...setting } })

  // ===== Produk =====
  for (const p of SEED_PRODUCTS) {
    await prisma.product.upsert({ where: { id: p.id }, update: {}, create: p })
  }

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
      unitPrice: mawar.price,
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
        imageUrl: 'https://images.unsplash.com/photo-1455659817273-f96807779a8a',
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
      unitPrice: papan.price,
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
      productId: 'prd_lili_campur',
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

  const counts = await Promise.all([prisma.user.count(), prisma.product.count(), prisma.order.count()])
  console.log(`Seed selesai: ${counts[0]} admin, ${counts[1]} produk, ${counts[2]} pesanan.`)
}

main()
  .catch((err) => {
    console.error('Seed gagal:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
