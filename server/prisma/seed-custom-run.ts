// Isi pilihan pesanan custom saja (bunga, warna, tarif) tanpa menjalankan seed lengkap.
// Hanya menambah data yang belum ada: admin, Setting toko, produk, dan pesanan tidak disentuh.
// Pakai: npm run db:seed:custom
import { PrismaClient } from '@prisma/client'
import { seedCustomOptions } from './seed-custom'

const prisma = new PrismaClient()

seedCustomOptions(prisma)
  .then(async () => {
    const [flowers, colors, rates] = await Promise.all([prisma.flower.count(), prisma.color.count(), prisma.customRate.count()])
    console.log(`Pilihan custom siap: ${flowers} bunga, ${colors} warna, ${rates} tarif.`)
  })
  .catch((err) => {
    console.error('Seed pilihan custom gagal:', err instanceof Error ? err.message : err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
