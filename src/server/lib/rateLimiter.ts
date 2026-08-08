/**
 * Rate limiting — fixed-window in-memory limiter (dev/portfolio tier).
 * Per-isolate best-effort on Workers; swap internals for Upstash later —
 * the middleware interface stays identical. Every mutation mounts this
 * (playbook §3: rate-limit every state-changing surface, not just reads).
 */
import { createMiddleware } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'

export class RateLimitError extends Error {
  readonly code = 'RATE_LIMITED' as const
  constructor(public readonly retryAfterSeconds: number) {
    super('Rate limit exceeded')
  }
}

export interface RateLimiterOptions {
  limit: number
  windowMs: number
}

/** Pure, injectable clock — seam-tested. */
export function createRateLimiter({ limit, windowMs }: RateLimiterOptions) {
  const hits = new Map<string, { count: number; resetAt: number }>()

  return {
    check(key: string, now: number = Date.now()): void {
      const entry = hits.get(key)
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs })
        return
      }
      entry.count += 1
      if (entry.count > limit) {
        throw new RateLimitError(Math.ceil((entry.resetAt - now) / 1000))
      }
    },
    size(): number {
      return hits.size
    },
  }
}

export const mutationLimiter = createRateLimiter({ limit: 60, windowMs: 60_000 })

/** Composite key: IP + User-Agent (anonymous callers can't rotate one alone). */
function callerKey(request: Request): string {
  const ip =
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  const ua = request.headers.get('user-agent') ?? 'unknown'
  return `${ip}|${ua}`
}

export const rateLimiterMiddleware = createMiddleware().server(async ({ next }) => {
  const request = getRequest()
  if (request && request.method !== 'GET' && request.method !== 'HEAD') {
    mutationLimiter.check(callerKey(request))
  }
  return next()
})
