import { createFileRoute } from '@tanstack/react-router'
import { buildLoginRedirect } from '@/server/actions/ThirdParty/OAuth/auth0'

export const Route = createFileRoute('/api/auth/login')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { url, stateCookie } = await buildLoginRedirect()
          return new Response(null, {
            status: 302,
            headers: { Location: url, 'Set-Cookie': stateCookie },
          })
        } catch (e) {
          console.error('[auth/login]', e)
          return new Response('Login unavailable', { status: 500 })
        }
      },
    },
  },
})
