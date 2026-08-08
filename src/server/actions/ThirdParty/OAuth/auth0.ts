/**
 * Auth0 — Authorization Code + PKCE, fully server-side (BFF).
 * This module + the callback route are the ONLY places that touch
 * Auth0 tokens; the browser receives only our encrypted JWE cookie.
 */
import { getRequest } from '@tanstack/react-start/server'
import { z } from 'zod'
import { getServerEnv } from '@/lib/env'
import { buildCookie } from '@/server/lib/session'

export const TokenResponseSchema = z.object({
  access_token: z.string().min(1),
  id_token: z.string().optional(),
  expires_in: z.number(),
  token_type: z.string().min(1),
})
export type TokenResponse = z.infer<typeof TokenResponseSchema>

export const UserInfoSchema = z.object({
  sub: z.string().min(1),
  name: z.string().optional(),
  nickname: z.string().optional(),
  email: z.email(),
  email_verified: z.boolean().optional(),
})
export type UserInfo = z.infer<typeof UserInfoSchema>

const STATE_COOKIE = 'medlab_auth_state'
const STATE_MAX_AGE = 600 // 10 min to finish the login round-trip

// ── PKCE + cookie helpers ────────────────────────────────────
function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

async function codeChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return b64url(new Uint8Array(digest))
}

function readStateCookie(): { state: string; verifier: string } | null {
  const header = getRequest()?.headers.get('cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k?.trim() === STATE_COOKIE) {
      try {
        return JSON.parse(atob(decodeURIComponent(v.join('='))))
      } catch {
        return null
      }
    }
  }
  return null
}

export function clearStateCookie(): string {
  return buildCookie(STATE_COOKIE, '', 0)
}

// ── Flow steps ───────────────────────────────────────────────
/** Step 1: build the Auth0 authorize URL + the state cookie to set with the 302. */
export async function buildLoginRedirect(): Promise<{ url: string; stateCookie: string }> {
  const env = getServerEnv()
  const state = b64url(crypto.getRandomValues(new Uint8Array(16)))
  const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)))
  const challenge = await codeChallenge(verifier)

  const stateCookie = buildCookie(
    STATE_COOKIE,
    btoa(JSON.stringify({ state, verifier })),
    STATE_MAX_AGE,
  )

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: env.AUTH0_CLIENT_ID,
    redirect_uri: `${env.APP_BASE_URL}/api/auth/callback`,
    scope: 'openid profile email',
    code_challenge_method: 'S256',
    code_challenge: challenge,
    state,
  })
  return { url: `https://${env.AUTH0_DOMAIN}/authorize?${params}`, stateCookie }
}

/** Step 2: verify state, exchange the code (server-to-server, client_secret_post). */
export async function exchangeCodeForToken(
  code: string,
  returnedState: string,
): Promise<TokenResponse> {
  const env = getServerEnv()
  const stored = readStateCookie()
  if (!stored) throw new Error('Auth state cookie missing — expired flow or CSRF')
  if (stored.state !== returnedState) throw new Error('State mismatch — possible CSRF attack')

  const res = await fetch(`https://${env.AUTH0_DOMAIN}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      grant_type: 'authorization_code',
      client_id: env.AUTH0_CLIENT_ID,
      client_secret: env.AUTH0_CLIENT_SECRET,
      code,
      redirect_uri: `${env.APP_BASE_URL}/api/auth/callback`,
      code_verifier: stored.verifier,
    }),
  })
  if (!res.ok) throw new Error(`Auth0 token exchange failed: ${await res.text()}`)
  return TokenResponseSchema.parse(await res.json())
}

/** Step 3: fetch the profile (server-to-server). */
export async function getUserInfo(accessToken: string): Promise<UserInfo> {
  const env = getServerEnv()
  const res = await fetch(`https://${env.AUTH0_DOMAIN}/userinfo`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) throw new Error(`Auth0 userinfo failed: ${res.status}`)
  return UserInfoSchema.parse(await res.json())
}

/** Logout: clear Auth0's SSO session too, then land back on our root. */
export function buildLogoutUrl(): string {
  const env = getServerEnv()
  const params = new URLSearchParams({
    client_id: env.AUTH0_CLIENT_ID,
    returnTo: env.APP_BASE_URL,
  })
  return `https://${env.AUTH0_DOMAIN}/v2/logout?${params}`
}
