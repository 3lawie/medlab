/**
 * Server-only environment — NEVER import from client components.
 *
 * Single source of truth for env vars (playbook §9). Zod-validated,
 * lazy + cached: Workers injects bindings per-request, so we parse on
 * first access rather than at module load. A missing/invalid var throws
 * immediately with every violation listed, instead of a silent `!`.
 */
import { z } from 'zod'

const serverEnvSchema = z.object({
  DATABASE_URL: z.url(),
  AUTH0_DOMAIN: z.string().min(1),
  AUTH0_CLIENT_ID: z.string().min(1),
  AUTH0_CLIENT_SECRET: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  APP_BASE_URL: z.url().default('http://localhost:3000'),
})

export type ServerEnv = z.infer<typeof serverEnvSchema>

/** Pure seam — tests call this directly with a fake record. */
export function parseServerEnv(raw: Record<string, unknown>): ServerEnv {
  return serverEnvSchema.parse(raw)
}

let cached: ServerEnv | null = null

export function getServerEnv(): ServerEnv {
  if (!cached) cached = parseServerEnv(process.env)
  return cached
}

/** Test-only: reset the lazy cache. */
export function _resetServerEnvCache() {
  cached = null
}
