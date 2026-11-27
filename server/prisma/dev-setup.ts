// Dijalankan otomatis sebelum `npm run dev` (skrip predev), setelah migrasi & prisma generate.
// Hanya memastikan akun Superadmin lokal ada; tidak mengubah password akun yang sudah ada
// dan tidak menyentuh data lain. Tidak pernah berjalan di production.
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'
import { isProduction, superadminFromEnv } from './dev-accounts'

async function main() {
  if (isProduction()) return
  const account = superadminFromEnv()
  if (!account?.password) return
  const prisma = new PrismaClient()
  try {
    const existing = await prisma.user.findUnique({ where: { email: account.email }, select: { id: true } })
    if (existing) return
    await prisma.user.create({
      data: { email: account.email, name: account.name, role: 'SUPERADMIN', passwordHash: await bcrypt.hash(account.password, 12) },
    })
    console.log(`[dev] Akun Superadmin lokal dibuat: ${account.email}`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  // Jangan menghalangi server menyala; cukup beri tahu
  console.warn('[dev] Akun Superadmin lokal belum bisa disiapkan:', error instanceof Error ? error.message : error)
})
