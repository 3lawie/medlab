/**
 * Middleware chain — the ONLY real security boundary (playbook §2).
 * Route beforeLoad guards are cosmetic UX; an attacker can call any
 * server function directly via HTTP POST. Every protected server
 * function mounts: [authMiddleware, rateLimiterMiddleware].
 */
import { createMiddleware } from '@tanstack/react-start'
import { getRequest, setResponseHeader } from '@tanstack/react-start/server'
import { getSession } from './session'
import { assertSameOrigin } from './csrf'

function csrfCheck() {
  const request = getRequest()
  if (!request) return
  assertSameOrigin(
    request.method,
    request.headers.get('origin'),
    request.headers.get('host'),
    process.env.NODE_ENV === 'production',
  )
}

/** Requires a valid session; injects typed non-null context.session. */
export const authMiddleware = createMiddleware().server(async ({ next }) => {
  csrfCheck()
  const { session, status } = await getSession()

  if (!session || status === 'expired' || status === 'unauthorized') {
    throw new Error('Unauthorized — please sign in')
  }
  if (status === 'renewed') setResponseHeader('X-Session-Status', 'renewed')

  return next({ context: { session } })
})

/** Guest-accessible: session may be null, CSRF still enforced. */
export const optionalAuthMiddleware = createMiddleware().server(async ({ next }) => {
  csrfCheck()
  const { session, status } = await getSession()
  if (status === 'renewed') setResponseHeader('X-Session-Status', 'renewed')
  return next({ context: { session: session ?? null } })
})
