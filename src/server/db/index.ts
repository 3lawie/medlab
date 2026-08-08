// Neon Serverless + Drizzle ORM — HTTP driver (Workers-safe, no TCP pool).
// Lazy-Proxy singleton: Workers inject env bindings per-request, so the
// client is constructed on first use, never at module top level (playbook §4).
import { drizzle } from 'drizzle-orm/neon-http'
import { schema } from './schema'
import { relations } from './relations'
import { getServerEnv } from '@/lib/env'

function createDb() {
  return drizzle(getServerEnv().DATABASE_URL, { schema, relations })
}

let _db: ReturnType<typeof createDb> | null = null

export const db = new Proxy({} as ReturnType<typeof createDb>, {
  get(_target, prop) {
    if (!_db) _db = createDb()
    const value = Reflect.get(_db, prop)
    return typeof value === 'function' ? value.bind(_db) : value
  },
})
