// Setiap run pengujian memakai schema BARU yang unik (sf_test_<waktu>), diisi dengan `prisma migrate deploy`
// (tidak menghapus data apa pun), lalu di-seed. Setelah selesai, hanya schema buatan run ini yang dibersihkan.
import { execSync } from 'node:child_process'
import path from 'node:path'
import { PrismaClient } from '@prisma/client'
import type { GlobalSetupContext } from 'vitest/node'
import { loadTestEnv, withSchema } from './test-env'

declare module 'vitest' {
  export interface ProvidedContext {
    testDatabaseUrl: string
  }
}

export default function setup({ provide }: GlobalSetupContext) {
  const base = loadTestEnv()
  const schema = `sf_test_${Date.now()}`
  const url = withSchema(base.DATABASE_URL, schema)
  const env = { ...process.env, ...base, DATABASE_URL: url }
  const cwd = path.resolve(__dirname, '..')
  execSync('npx prisma migrate deploy', { cwd, env, stdio: 'pipe' })
  execSync('npx tsx prisma/seed.ts', { cwd, env, stdio: 'pipe' })
  provide('testDatabaseUrl', url)

  return async () => {
    if (!/^sf_test_\d+$/.test(schema)) return
    const prisma = new PrismaClient({ datasourceUrl: base.DATABASE_URL })
    await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`)
    await prisma.$disconnect()
  }
}
