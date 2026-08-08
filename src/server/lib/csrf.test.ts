/**
 * Seam under test: assertSameOrigin — pure CSRF policy.
 */
import { describe, it, expect } from 'vitest'
import { assertSameOrigin } from './csrf'

describe('assertSameOrigin', () => {
  it('allows matching origin/host on POST', () => {
    expect(() =>
      assertSameOrigin('POST', 'http://localhost:3000', 'localhost:3000', true),
    ).not.toThrow()
  })

  it('rejects mismatched origin/host', () => {
    expect(() =>
      assertSameOrigin('POST', 'https://evil.example.com', 'localhost:3000', true),
    ).toThrow('CSRF origin mismatch')
  })

  it('rejects a malformed Origin header', () => {
    expect(() => assertSameOrigin('POST', 'not a url', 'localhost:3000', true)).toThrow(
      'Invalid Origin header',
    )
  })

  it('allows GET without any checks', () => {
    expect(() => assertSameOrigin('GET', null, null, true)).not.toThrow()
  })

  it('requires Origin on mutations in production, tolerates it missing in dev', () => {
    expect(() => assertSameOrigin('POST', null, 'localhost:3000', true)).toThrow(
      'Missing Origin header',
    )
    expect(() => assertSameOrigin('POST', null, 'localhost:3000', false)).not.toThrow()
  })
})
