/**
 * Seam under test: env Zod schema (parseServerEnv — pure function).
 */
import { describe, it, expect } from 'vitest'
import { parseServerEnv } from './env'

const valid = {
  DATABASE_URL: 'postgresql://u:p@host.example.com/db?sslmode=require',
  AUTH0_DOMAIN: 'tenant.eu.auth0.com',
  AUTH0_CLIENT_ID: 'client-id',
  AUTH0_CLIENT_SECRET: 'client-secret',
  SESSION_SECRET: 'x'.repeat(64),
  APP_BASE_URL: 'http://localhost:3000',
}

describe('parseServerEnv', () => {
  it('accepts a complete env set', () => {
    const env = parseServerEnv(valid)
    expect(env.AUTH0_DOMAIN).toBe('tenant.eu.auth0.com')
    expect(env.APP_BASE_URL).toBe('http://localhost:3000')
  })

  it('rejects a missing DATABASE_URL', () => {
    const { DATABASE_URL: _omit, ...rest } = valid
    expect(() => parseServerEnv(rest)).toThrow()
  })

  it('rejects a non-URL DATABASE_URL', () => {
    expect(() => parseServerEnv({ ...valid, DATABASE_URL: 'not-a-url' })).toThrow()
  })

  it('rejects a short SESSION_SECRET', () => {
    expect(() => parseServerEnv({ ...valid, SESSION_SECRET: 'short' })).toThrow()
  })

  it('defaults APP_BASE_URL when omitted', () => {
    const { APP_BASE_URL: _omit, ...rest } = valid
    expect(parseServerEnv(rest).APP_BASE_URL).toBe('http://localhost:3000')
  })
})
