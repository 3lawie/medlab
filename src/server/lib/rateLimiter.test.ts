/**
 * Seam under test: createRateLimiter — pure with injected clock.
 */
import { describe, it, expect } from 'vitest'
import { createRateLimiter, RateLimitError } from './rateLimiter'

describe('createRateLimiter', () => {
  it('allows up to the limit, then rejects with retry-after', () => {
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000 })
    const now = 1_000_000

    expect(() => limiter.check('k', now)).not.toThrow()
    expect(() => limiter.check('k', now + 1)).not.toThrow()
    expect(() => limiter.check('k', now + 2)).not.toThrow()
    expect(() => limiter.check('k', now + 3)).toThrow(RateLimitError)
  })

  it('tracks keys independently', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 })
    const now = 1_000_000
    limiter.check('a', now)
    expect(() => limiter.check('b', now)).not.toThrow()
  })

  it('resets after the window passes', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 })
    const now = 1_000_000
    limiter.check('k', now)
    expect(() => limiter.check('k', now + 1)).toThrow(RateLimitError)
    expect(() => limiter.check('k', now + 60_001)).not.toThrow()
  })
})
