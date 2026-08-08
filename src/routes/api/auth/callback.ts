import { createFileRoute } from '@tanstack/react-router'
import { processAuthCallback } from '@/server/actions/ThirdParty/OAuth/auth0.service'

export const Route = createFileRoute('/api/auth/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const code = url.searchParams.get('code')
        const state = url.searchParams.get('state')
        if (!code || !state) {
          return new Response('Missing code or state parameter', { status: 400 })
        }

        try {
          const { redirectUrl, cookies } = await processAuthCallback(code, state)
          const headers = new Headers({ Location: redirectUrl })
          for (const c of cookies) headers.append('Set-Cookie', c)
          return new Response(null, { status: 302, headers })
        } catch (e) {
          console.error('[auth/callback]', e)
          return new Response('Authentication failed. Please try again.', { status: 500 })
        }
      },
    },
  },
})
