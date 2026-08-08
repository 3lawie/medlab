/**
 * Session — encrypted JWE cookie (BFF pattern, playbook §5).
 * Auth0 tokens never reach the browser; the browser only ever holds
 * this app's own encrypted HttpOnly cookie.
 *
 * Improvements over the closfa exemplar (documented drift fixes):
 * - Key via HKDF (not pad/truncate-to-32-bytes); alg 'dir' + A256GCM.
 * - Pure crypto/policy cores exported for seam tests; request-bound
 *   helpers are thin wrappers. Session decrypted exactly once per
 *   request inside the middleware chain, then threaded via context.
 */
import { EncryptJWT, jwtDecrypt } from 'jose'
import { getRequest, setResponseHeader } from '@tanstack/react-start/server'
import { z } from 'zod'
import { getServerEnv } from '@/lib/env'

// ── Schema ───────────────────────────────────────────────────
export const SessionDataSchema = z.object({
  userId: z.string().min(1), // doctor.id (tenant key)
  sub: z.string().min(1), // Auth0 subject
  email: z.email(),
  name: z.string().min(1),
  onboardingComplete: z.boolean().nullable(),
  issuedAt: z.number(),
  expiresAt: z.number(),
})
export type SessionData = z.infer<typeof SessionDataSchema>

export type SessionStatus = 'valid' | 'renewed' | 'expired' | 'unauthorized'
export interface SessionResult {
  session: SessionData | null
  status: SessionStatus
}

// ── Policy constants ─────────────────────────────────────────
export const SESSION_COOKIE = 'medlab_session'
export const SESSION_DURATION_SECONDS = 60 * 60 * 8 // 8h — idle beyond this = logged out
export const RENEW_THRESHOLD_RATIO = 0.25 // renew when <25% of duration remains
export const ABSOLUTE_CAP_SECONDS = 60 * 60 * 24 * 7 // hard cap from original issuedAt

// ── Pure crypto core (seam-tested) ───────────────────────────
export async function deriveSessionKey(secret: string): Promise<Uint8Array> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    'HKDF',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new TextEncoder().encode('medlab-session-v1'),
      info: new TextEncoder().encode('session-encryption'),
    },
    material,
    256,
  )
  return new Uint8Array(bits)
}

export async function encryptSession(data: SessionData, key: Uint8Array): Promise<string> {
  return new EncryptJWT({ ...data })
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
    .setIssuedAt(data.issuedAt)
    .setExpirationTime(data.expiresAt)
    .encrypt(key)
}

export async function decryptSession(token: string, key: Uint8Array): Promise<SessionData> {
  const { payload } = await jwtDecrypt(token, key, {
    keyManagementAlgorithms: ['dir'],
    contentEncryptionAlgorithms: ['A256GCM'],
  })
  return SessionDataSchema.parse(payload)
}

// ── Pure policy (seam-tested) ────────────────────────────────
export function shouldRenew(now: number, expiresAt: number): boolean {
  return expiresAt - now < SESSION_DURATION_SECONDS * RENEW_THRESHOLD_RATIO
}

export function isPastAbsoluteCap(now: number, issuedAt: number): boolean {
  return now - issuedAt > ABSOLUTE_CAP_SECONDS
}

export function readSessionCookie(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k?.trim() === SESSION_COOKIE) return decodeURIComponent(v.join('='))
  }
  return null
}

export function buildCookie(name: string, value: string, maxAge: number): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Max-Age=${maxAge}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
  ]
  if (getServerEnv().APP_BASE_URL.startsWith('https://')) parts.push('Secure')
  return parts.join('; ')
}

// ── Request-bound helpers (thin wrappers) ────────────────────
/** Build the Set-Cookie value for a fresh/renewed session. Callback route attaches it. */
export async function createSessionCookie(
  data: Omit<SessionData, 'issuedAt' | 'expiresAt'>,
  existingIssuedAt?: number,
): Promise<{ cookie: string; session: SessionData }> {
  const now = Math.floor(Date.now() / 1000)
  const session: SessionData = {
    ...data,
    issuedAt: existingIssuedAt ?? now,
    expiresAt: now + SESSION_DURATION_SECONDS,
  }
  const token = await encryptSession(session, await deriveSessionKey(getServerEnv().SESSION_SECRET))
  return { cookie: buildCookie(SESSION_COOKIE, token, SESSION_DURATION_SECONDS), session }
}

export function destroySessionCookie(): string {
  return buildCookie(SESSION_COOKIE, '', 0)
}

/**
 * Decrypt the session from the current request cookie.
 * Called exactly once per request, inside the middleware chain.
 * On silent renewal, attaches the refreshed cookie to the response.
 */
export async function getSession(): Promise<SessionResult> {
  try {
    const request = getRequest()
    const token = readSessionCookie(request?.headers.get('cookie') ?? null)
    if (!token) return { session: null, status: 'unauthorized' }

    const session = await decryptSession(
      token,
      await deriveSessionKey(getServerEnv().SESSION_SECRET),
    )
    const now = Math.floor(Date.now() / 1000)

    if (isPastAbsoluteCap(now, session.issuedAt)) return { session: null, status: 'expired' }
    if (session.expiresAt < now) return { session: null, status: 'expired' }

    if (shouldRenew(now, session.expiresAt)) {
      const { cookie } = await createSessionCookie(
        {
          userId: session.userId,
          sub: session.sub,
          email: session.email,
          name: session.name,
          onboardingComplete: session.onboardingComplete,
        },
        session.issuedAt, // original issuedAt preserved → absolute cap still enforced
      )
      setResponseHeader('Set-Cookie', cookie)
      return { session, status: 'renewed' }
    }

    return { session, status: 'valid' }
  } catch {
    return { session: null, status: 'unauthorized' }
  }
}
