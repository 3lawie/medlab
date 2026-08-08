/**
 * Auth callback orchestration — the only place Auth0 tokens are touched.
 * exchange → userinfo → upsert doctor (tenant) → audit login → session cookie.
 * Returns cookies for the route to attach (no hidden header mutation).
 */
import { getRequest } from '@tanstack/react-start/server'
import { exchangeCodeForToken, getUserInfo, clearStateCookie } from './auth0'
import { createSessionCookie } from '@/server/lib/session'
import { findDoctorByAuth0Sub, insertDoctor, insertAudit } from '@/server/queries'

export async function processAuthCallback(
  code: string,
  state: string,
): Promise<{ redirectUrl: string; cookies: string[] }> {
  const tokens = await exchangeCodeForToken(code, state)
  const userInfo = await getUserInfo(tokens.access_token)

  const name = userInfo.name ?? userInfo.nickname ?? userInfo.email.split('@')[0]
  const doctor =
    (await findDoctorByAuth0Sub(userInfo.sub)) ??
    (await insertDoctor({ auth0Sub: userInfo.sub, email: userInfo.email, name }))

  const request = getRequest()
  const ip =
    request?.headers.get('cf-connecting-ip') ??
    request?.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    null
  await insertAudit({
    userId: doctor.id,
    action: 'login',
    resourceType: 'session',
    resourceId: doctor.id,
    ip,
  })

  const { cookie } = await createSessionCookie({
    userId: doctor.id,
    sub: userInfo.sub,
    email: userInfo.email,
    name: doctor.name,
    onboardingComplete: doctor.onboardingComplete,
  })

  return {
    redirectUrl: doctor.onboardingComplete ? '/dashboard' : '/onboarding',
    cookies: [cookie, clearStateCookie()],
  }
}
