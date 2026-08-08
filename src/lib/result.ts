/**
 * ServerResult error contract (playbook §6 — verbatim).
 * Expected failures (not found, forbidden, invalid input) return
 * { ok: false, ... }. `throw` is reserved for unexpected infrastructure
 * failures (DB down, crypto error). Enforced in review, not prose.
 */
import type { ZodIssue } from 'zod'

export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'BAD_REQUEST'
  | 'INTERNAL_ERROR'
  | 'RATE_LIMITED'

export type ServerResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ErrorCode; message: string; issues?: ZodIssue[] }

export const ok = <T>(data: T): ServerResult<T> => ({ ok: true, data })

export const err = (
  error: ErrorCode,
  message: string,
  issues?: ZodIssue[],
): ServerResult<never> => ({ ok: false, error, message, issues })
