import { createApp } from './app'
import { env } from './config/env'
import { prisma } from './lib/prisma'
import { expireUnpaidOrders } from './services/order.service'
import { flushWhatsapp } from './services/whatsapp.service'

const app = createApp()

const server = app.listen(env.PORT, () => {
  console.log(`Syam Florist API berjalan di http://localhost:${env.PORT}/api (mode ${env.NODE_ENV})`)
})

// Pembatalan otomatis juga dijalankan saat ada permintaan; timer ini membersihkan pesanan saat tidak ada pengunjung
const expiryTimer = setInterval(() => {
  expireUnpaidOrders().catch((err) => console.error('Gagal membatalkan pesanan kedaluwarsa:', err))
}, 60_000)

async function shutdown() {
  clearInterval(expiryTimer)
  server.close()
  // Beri waktu singkat agar notifikasi WhatsApp yang sedang dikirim sempat tercatat
  await Promise.race([flushWhatsapp(), new Promise((resolve) => setTimeout(resolve, 5000))])
  await prisma.$disconnect()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
