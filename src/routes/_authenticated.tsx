/**
 * Pathless authenticated layout — cosmetic UX gate ONLY (playbook §2).
 * Real security lives in the server-function middleware chain.
 */
import { createFileRoute, redirect, Outlet } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getSession } from '@/server/lib/session'

const getSessionFn = createServerFn({ method: 'GET' }).handler(() => getSession())

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async () => {
    const { session } = await getSessionFn()
    if (!session) throw redirect({ href: '/api/auth/login' })
    return { session }
  },
  component: Outlet,
})
