/**
 * ServerResult error contract (playbook §6 — verbatim).
 * Expected failures (not found, forbidden, invalid input) return
 * { ok: false, ... }. `throw` is reserved for unexpected infrastructure
 * failures (DB down, crypto error). Enforced in review, not prose.
 */
/** Flattened, JSON-safe issue (playbook's ZodIssue breaks TanStack's RPC
 *  serializability mapping — `input: unknown` isn't portable). */
export interface Issue {
  path: string
  message: string
}

export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'BAD_REQUEST'
  | 'INTERNAL_ERROR'
  | 'RATE_LIMITED'

export type ServerResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ErrorCode; message: string; issues?: Issue[] }

export const ok = <T>(data: T): ServerResult<T> => ({ ok: true, data })

export const err = (
  error: ErrorCode,
  message: string,
  issues?: Issue[],
): ServerResult<never> => ({ ok: false, error, message, issues })
