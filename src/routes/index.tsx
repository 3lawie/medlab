import { createFileRoute } from '@tanstack/react-router'
import { useT } from '@/lib/i18n'

export const Route = createFileRoute('/')({
  component: LandingPage,
})

/** Static marketing landing — no per-user server work here (playbook §9). */
function LandingPage() {
  const t = useT()

  return (
    <main className="mx-auto max-w-4xl px-6 py-20">
      <p className="text-sm font-semibold tracking-wide text-accent uppercase">
        {t('appName')} — {t('tagline')}
      </p>
      <h1 className="mt-3 text-4xl font-bold text-heading">{t('heroTitle')}</h1>
      <p className="mt-4 max-w-2xl text-lg text-body">{t('heroSub')}</p>
      <a
        href="/api/auth/login"
        className="mt-8 inline-block rounded-lg bg-accent px-6 py-3 font-semibold text-white shadow-sm hover:bg-accent-hover"
      >
        {t('loginCta')}
      </a>

      <h2 className="mt-20 text-2xl font-bold text-heading">{t('featuresTitle')}</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {(
          [
            ['feat1Title', 'feat1Body'],
            ['feat2Title', 'feat2Body'],
            ['feat3Title', 'feat3Body'],
          ] as const
        ).map(([titleKey, bodyKey]) => (
          <section
            key={titleKey}
            className="rounded-xl border border-border bg-surface p-5 shadow-sm"
          >
            <h3 className="font-semibold text-heading">{t(titleKey)}</h3>
            <p className="mt-2 text-sm text-body">{t(bodyKey)}</p>
          </section>
        ))}
      </div>
    </main>
  )
}
