import { createFileRoute, redirect, getRouteApi } from '@tanstack/react-router'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_authenticated/dashboard')({
  beforeLoad: ({ context }) => {
    if (!context.session.onboardingComplete) throw redirect({ to: '/onboarding' })
  },
  component: DashboardPage,
})

/** P2 placeholder — full dashboard UI lands in P4. */
function DashboardPage() {
  const t = useT()
  const { session } = getRouteApi('/_authenticated').useRouteContext()

  return (
    <main className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-2xl font-bold text-heading">{t('dashboardTitle')}</h1>
      <p className="mt-2 text-body">
        {t('signedInAs')}: <span className="font-medium text-heading">{session.name}</span> (
        {session.email})
      </p>
      <a href="/api/auth/logout" className="mt-6 inline-block text-sm text-danger hover:underline">
        {t('logout')}
      </a>
    </main>
  )
}
