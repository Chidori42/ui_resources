import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import * as schema from './schema'

const globalForPool = globalThis as typeof globalThis & { neonPool?: Pool }

export const pool = globalForPool.neonPool ?? new Pool({ connectionString: process.env.DATABASE_URL })

if (process.env.NODE_ENV !== 'production') globalForPool.neonPool = pool

export const db = drizzle(pool, { schema })
