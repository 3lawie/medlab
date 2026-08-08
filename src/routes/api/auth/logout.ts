import { createFileRoute } from '@tanstack/react-router'
import { destroySessionCookie } from '@/server/lib/session'
import { buildLogoutUrl } from '@/server/actions/ThirdParty/OAuth/auth0'

export const Route = createFileRoute('/api/auth/logout')({
  server: {
    handlers: {
      GET: async () => {
        return new Response(null, {
          status: 302,
          headers: {
            Location: buildLogoutUrl(),
            'Set-Cookie': destroySessionCookie(),
          },
        })
      },
    },
  },
})
