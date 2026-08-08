import { db } from '../db'
import { auditLog } from '../db/schema'

/** HIPAA §164.312(b) field set; meta carries old/new pairs on edits. */
export function insertAudit(entry: {
  userId: string
  action: 'view' | 'create' | 'update' | 'finalize' | 'export' | 'login'
  resourceType: 'patient' | 'result' | 'doctor' | 'session'
  resourceId?: string | null
  success?: boolean
  ip?: string | null
  meta?: unknown
}) {
  return db.insert(auditLog).values({
    userId: entry.userId,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId ?? null,
    success: entry.success ?? true,
    ip: entry.ip ?? null,
    meta: entry.meta !== undefined ? JSON.stringify(entry.meta) : null,
  })
}
