import { createFileRoute, redirect, useRouter, getRouteApi } from '@tanstack/react-router'
import { useState } from 'react'
import { completeOnboarding } from '@/server/actions/Database/services/doctor.service'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/_authenticated/onboarding')({
  beforeLoad: ({ context }) => {
    // already finished → no reason to be here
    if (context.session.onboardingComplete) throw redirect({ to: '/dashboard' })
  },
  component: OnboardingPage,
})

function OnboardingPage() {
  const t = useT()
  const router = useRouter()
  const { session } = getRouteApi('/_authenticated').useRouteContext()
  const [clinicName, setClinicName] = useState('')
  const [licenseNo, setLicenseNo] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    setError(null)
    const res = await completeOnboarding({
      data: { clinicName, licenseNo: licenseNo || undefined },
    })
    setPending(false)
    if (!res.ok) {
      setError(res.message)
      return
    }
    await router.invalidate() // pick up refreshed session flag
    await router.navigate({ to: '/dashboard' })
  }

  return (
    <main className="mx-auto max-w-md px-6 py-16">
      <h1 className="text-2xl font-bold text-heading">{t('onboardingTitle')}</h1>
      <p className="mt-2 text-sm text-body">
        {t('onboardingSub')} — {session.email}
      </p>
      <form onSubmit={submit} className="mt-8 space-y-4 rounded-xl border border-border bg-surface p-6 shadow-sm">
        <label className="block">
          <span className="text-sm font-medium text-heading">{t('clinicName')}</span>
          <input
            required
            value={clinicName}
            onChange={(e) => setClinicName(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-heading outline-none focus:ring-2 focus:ring-accent"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-heading">{t('licenseNo')}</span>
          <input
            value={licenseNo}
            onChange={(e) => setLicenseNo(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-heading outline-none focus:ring-2 focus:ring-accent"
          />
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
        >
          {pending ? t('saving') : t('saveContinue')}
        </button>
      </form>
    </main>
  )
}
