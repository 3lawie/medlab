/**
 * Seam under test: session pure cores — HKDF key, JWE roundtrip,
 * renewal/cap policy, cookie parsing. No request context involved.
 */
import { describe, it, expect } from 'vitest'
import {
  deriveSessionKey,
  encryptSession,
  decryptSession,
  shouldRenew,
  isPastAbsoluteCap,
  readSessionCookie,
  SESSION_DURATION_SECONDS,
  ABSOLUTE_CAP_SECONDS,
  type SessionData,
} from './session'

const key = await deriveSessionKey('test-secret-that-is-long-enough-32+')

const now = Math.floor(Date.now() / 1000)
const sample: SessionData = {
  userId: 'doc_1',
  sub: 'auth0|abc',
  email: 'doc@example.com',
  name: 'Dr Test',
  onboardingComplete: true,
  issuedAt: now,
  expiresAt: now + SESSION_DURATION_SECONDS,
}

describe('session crypto', () => {
  it('derives a deterministic 32-byte key from the same secret', async () => {
    const k2 = await deriveSessionKey('test-secret-that-is-long-enough-32+')
    expect(key.length).toBe(32)
    expect(Buffer.from(key).equals(Buffer.from(k2))).toBe(true)
  })

  it('derives a different key from a different secret', async () => {
    const other = await deriveSessionKey('another-secret-that-is-long-enough')
    expect(Buffer.from(key).equals(Buffer.from(other))).toBe(false)
  })

  it('roundtrips a session through encrypt → decrypt', async () => {
    const token = await encryptSession(sample, key)
    const back = await decryptSession(token, key)
    expect(back).toEqual(sample)
  })

  it('rejects a tampered token', async () => {
    const token = await encryptSession(sample, key)
    const tampered = token.slice(0, -4) + 'AAAA'
    await expect(decryptSession(tampered, key)).rejects.toThrow()
  })
})

describe('session policy', () => {
  it('renews only when under 25% of duration remains', () => {
    const expiresAt = 1_000_000 + SESSION_DURATION_SECONDS
    expect(shouldRenew(1_000_000, expiresAt)).toBe(false) // just issued
    expect(shouldRenew(expiresAt - SESSION_DURATION_SECONDS * 0.2, expiresAt)).toBe(true)
    expect(shouldRenew(expiresAt - SESSION_DURATION_SECONDS * 0.5, expiresAt)).toBe(false)
  })

  it('enforces the absolute cap from original issuedAt', () => {
    expect(isPastAbsoluteCap(1_000_000, 1_000_000)).toBe(false)
    expect(isPastAbsoluteCap(1_000_000 + ABSOLUTE_CAP_SECONDS + 1, 1_000_000)).toBe(true)
  })
})

describe('readSessionCookie', () => {
  it('extracts the session cookie among others', () => {
    expect(readSessionCookie('a=1; medlab_session=tok%3Den; b=2')).toBe('tok=en')
  })
  it('returns null when absent', () => {
    expect(readSessionCookie('a=1; b=2')).toBeNull()
    expect(readSessionCookie(null)).toBeNull()
  })
})
