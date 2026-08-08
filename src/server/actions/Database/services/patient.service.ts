/**
 * Patient service — server fns are thin RPC wrappers; cores take an
 * explicit doctorId (session-derived, never client-supplied) and return
 * ServerResult. Cores are directly testable outside the RPC layer.
 */
import { createServerFn } from '@tanstack/react-start'
import { ok, err, type ServerResult } from '@/lib/result'
import { authMiddleware } from '@/server/lib/middleware'
import { rateLimiterMiddleware } from '@/server/lib/rateLimiter'
import {
  findPatientById,
  insertPatient,
  updatePatientRow,
  listPatientsPage,
  insertAudit,
  type Page,
} from '@/server/queries'
import type { Patient } from '@/lib/entities'
import {
  createPatientInput,
  updatePatientInput,
  listPatientsInput,
  patientIdInput,
  type CreatePatientInput,
} from '@/verification/patient'

// ── Cores ────────────────────────────────────────────────────
export async function createPatientCore(
  doctorId: string,
  input: CreatePatientInput,
): Promise<ServerResult<Patient>> {
  const row = await insertPatient(doctorId, input)
  await insertAudit({ userId: doctorId, action: 'create', resourceType: 'patient', resourceId: row.id })
  return ok(row as Patient)
}

export async function updatePatientCore(
  doctorId: string,
  input: CreatePatientInput & { patientId: string },
): Promise<ServerResult<Patient>> {
  const before = await findPatientById(doctorId, input.patientId)
  if (!before) return err('NOT_FOUND', 'Patient not found')
  const row = await updatePatientRow(doctorId, input.patientId, input)
  await insertAudit({
    userId: doctorId,
    action: 'update',
    resourceType: 'patient',
    resourceId: row!.id,
    meta: { before, after: row },
  })
  return ok(row as Patient)
}

export async function getPatientCore(
  doctorId: string,
  patientId: string,
): Promise<ServerResult<Patient>> {
  const row = await findPatientById(doctorId, patientId)
  if (!row) return err('NOT_FOUND', 'Patient not found')
  await insertAudit({ userId: doctorId, action: 'view', resourceType: 'patient', resourceId: row.id })
  return ok(row as Patient)
}

// ── Server fns ───────────────────────────────────────────────
export const createPatientFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware, rateLimiterMiddleware])
  .inputValidator(createPatientInput)
  .handler(({ data, context }) => createPatientCore(context.session.userId, data))

export const updatePatientFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware, rateLimiterMiddleware])
  .inputValidator(updatePatientInput)
  .handler(({ data, context }) => updatePatientCore(context.session.userId, data))

export const getPatientFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .inputValidator(patientIdInput)
  .handler(({ data, context }) => getPatientCore(context.session.userId, data.patientId))

export const listPatientsFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .inputValidator(listPatientsInput)
  .handler(async ({ data, context }): Promise<ServerResult<Page<Patient>>> => {
    const page = await listPatientsPage(context.session.userId, data.cursor, data.limit)
    return ok(page as Page<Patient>)
  })
