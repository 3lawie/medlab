import { createServerFn } from '@tanstack/react-start'
import { setResponseHeader } from '@tanstack/react-start/server'
import { z } from 'zod'
import { authMiddleware } from '@/server/lib/middleware'
import { rateLimiterMiddleware } from '@/server/lib/rateLimiter'
import { createSessionCookie } from '@/server/lib/session'
import { ok, type ServerResult } from '@/lib/result'
import { completeDoctorOnboarding, insertAudit } from '@/server/queries'

const onboardingInput = z.object({
  clinicName: z.string().min(2).max(120),
  licenseNo: z.string().max(60).optional(),
})
export type OnboardingInput = z.infer<typeof onboardingInput>

/** First-login profile completion; refreshes the session flag so guards update. */
export const completeOnboarding = createServerFn({ method: 'POST' })
  .middleware([authMiddleware, rateLimiterMiddleware])
  .inputValidator(onboardingInput)
  .handler(async ({ data, context }): Promise<ServerResult<null>> => {
    const { session } = context
    await completeDoctorOnboarding(session.userId, data.clinicName, data.licenseNo ?? null)

    const { cookie } = await createSessionCookie(
      {
        userId: session.userId,
        sub: session.sub,
        email: session.email,
        name: session.name,
        onboardingComplete: true,
      },
      session.issuedAt, // preserve original issue time — absolute cap still enforced
    )
    setResponseHeader('Set-Cookie', cookie)

    await insertAudit({
      userId: session.userId,
      action: 'update',
      resourceType: 'doctor',
      resourceId: session.userId,
      meta: { onboarding: true },
    })
    return ok(null)
  })
