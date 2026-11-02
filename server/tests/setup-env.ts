import { inject } from 'vitest'
import { loadTestEnv } from './test-env'

Object.assign(process.env, loadTestEnv(), { DATABASE_URL: inject('testDatabaseUrl') })
