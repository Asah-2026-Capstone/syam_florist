import { createApp } from './app'
import { env } from './config/env'
import { prisma } from './lib/prisma'

const app = createApp()

const server = app.listen(env.PORT, () => {
  console.log(`Syam Florist API berjalan di http://localhost:${env.PORT}/api (mode ${env.NODE_ENV})`)
})

async function shutdown() {
  server.close()
  await prisma.$disconnect()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
