/**
 * CSRF — same-origin check for state-changing requests (playbook §3).
 * Lightweight alternative to synchronizer tokens, valid for this
 * same-origin BFF app: compare Origin host against Host header.
 * Pure function — seam-tested.
 */
export function assertSameOrigin(
  method: string,
  origin: string | null,
  host: string | null,
  isProduction: boolean,
): void {
  if (method === 'GET' || method === 'HEAD') return

  if (origin && host) {
    let originHost: string
    try {
      originHost = new URL(origin).host
    } catch {
      throw new Error('Invalid Origin header')
    }
    if (originHost !== host) throw new Error('CSRF origin mismatch')
    return
  }

  // Browsers always send Origin on cross-site POSTs; in dev some tools omit it.
  if (isProduction) throw new Error('Missing Origin header for state-modifying request')
}
