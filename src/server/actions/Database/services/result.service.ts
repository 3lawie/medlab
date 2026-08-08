/**
 * Result service — draft → values → finalize lifecycle.
 * Amend-not-edit: finalized results are locked (medical-legal integrity);
 * interpretations are computed once at finalize and stored, never
 * recalculated on render.
 */
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { ok, err, type ServerResult } from '@/lib/result'
import { authMiddleware } from '@/server/lib/middleware'
import { rateLimiterMiddleware } from '@/server/lib/rateLimiter'
import { ageYears, interpretValues } from '@/server/domain/interpret'
import {
  findPatientById,
  findPanelWithComponents,
  findResultBundle,
  findResultRow,
  finalizeResultRow,
  insertAudit,
  insertResult,
  listPanels,
  listResultsPage,
  replaceResultValues,
  type Page,
} from '@/server/queries'
import type { LabResult } from '@/lib/entities'
import {
  createResultInput,
  resultIdInput,
  updateResultValuesInput,
  listPatientResultsInput,
} from '@/verification/result'

// ── Cores ────────────────────────────────────────────────────
export async function createResultCore(
  doctorId: string,
  input: { patientId: string; panelId: string; notes?: string },
): Promise<ServerResult<LabResult>> {
  const patient = await findPatientById(doctorId, input.patientId)
  if (!patient) return err('NOT_FOUND', 'Patient not found')
  const panel = await findPanelWithComponents(input.panelId)
  if (!panel) return err('NOT_FOUND', 'Panel not found')

  const row = await insertResult({
    patientId: input.patientId,
    panelId: input.panelId,
    doctorId,
    notes: input.notes ?? null,
  })
  await insertAudit({ userId: doctorId, action: 'create', resourceType: 'result', resourceId: row.id })
  return ok(row as LabResult)
}

export async function updateResultValuesCore(
  doctorId: string,
  input: { resultId: string; values: { componentId: string; value: string }[] },
): Promise<ServerResult<null>> {
  const result = await findResultRow(doctorId, input.resultId)
  if (!result) return err('NOT_FOUND', 'Result not found')
  if (result.status === 'final') {
    return err('FORBIDDEN', 'Finalized results are locked — create an amendment instead')
  }

  const panel = await findPanelWithComponents(result.panelId)
  const validIds = new Set(panel?.components.map((c) => c.id) ?? [])
  const foreign = input.values.filter((v) => !validIds.has(v.componentId))
  if (foreign.length > 0) {
    return err('BAD_REQUEST', `Components not in panel: ${foreign.map((v) => v.componentId).join(', ')}`)
  }

  await replaceResultValues(result.id, input.values)
  await insertAudit({
    userId: doctorId,
    action: 'update',
    resourceType: 'result',
    resourceId: result.id,
    meta: { valuesEntered: input.values.length },
  })
  return ok(null)
}

export async function finalizeResultCore(
  doctorId: string,
  resultId: string,
): Promise<ServerResult<{ criticalCount: number }>> {
  const bundle = await findResultBundle(doctorId, resultId)
  if (!bundle) return err('NOT_FOUND', 'Result not found')
  if (bundle.status === 'final') return err('BAD_REQUEST', 'Result already finalized')
  if (bundle.values.length === 0) return err('BAD_REQUEST', 'No values entered')

  // Every panel component must have a value before finalizing
  const panel = await findPanelWithComponents(bundle.panelId)
  const components = panel?.components ?? []
  const filled = new Set(bundle.values.map((v) => v.componentId))
  const missing = components.filter((c) => !filled.has(c.id))
  if (missing.length > 0) {
    return err('BAD_REQUEST', `Missing values: ${missing.map((c) => c.nameEn).join(', ')}`)
  }

  const patientRow = bundle.patient
  if (!patientRow) return err('INTERNAL_ERROR', 'Result has no patient row')

  const patientCtx = {
    sex: patientRow.sex,
    ageYears: ageYears(patientRow.dob, new Date(bundle.collectedAt)),
  }
  const interpreted = interpretValues(
    bundle.values.map((v) => ({ componentId: v.componentId, value: v.value })),
    components.map((c) => ({ id: c.id, ranges: c.ranges })),
    patientCtx,
  )

  await replaceResultValues(resultId, interpreted)
  await finalizeResultRow(doctorId, resultId)

  const criticalCount = interpreted.filter((v) => v.interpretation?.startsWith('CRITICAL')).length
  await insertAudit({
    userId: doctorId,
    action: 'finalize',
    resourceType: 'result',
    resourceId: resultId,
    meta: { patientAgeYears: patientCtx.ageYears, criticalCount },
  })
  return ok({ criticalCount })
}

// ── Server fns ───────────────────────────────────────────────
export const listPanelsFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async (): Promise<ServerResult<Awaited<ReturnType<typeof listPanels>>>> => {
    return ok(await listPanels())
  })

export const getPanelFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .inputValidator(z.object({ panelId: z.string().min(1) }))
  .handler(async ({ data }) => {
    const panel = await findPanelWithComponents(data.panelId)
    if (!panel) return err('NOT_FOUND', 'Panel not found')
    const sorted = {
      ...panel,
      components: [...panel.components].sort((a, b) => a.position - b.position),
    }
    return ok(sorted)
  })

export const createResultFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware, rateLimiterMiddleware])
  .inputValidator(createResultInput)
  .handler(({ data, context }) => createResultCore(context.session.userId, data))

export const updateResultValuesFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware, rateLimiterMiddleware])
  .inputValidator(updateResultValuesInput)
  .handler(({ data, context }) => updateResultValuesCore(context.session.userId, data))

export const finalizeResultFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware, rateLimiterMiddleware])
  .inputValidator(resultIdInput)
  .handler(({ data, context }) => finalizeResultCore(context.session.userId, data.resultId))

export const getResultFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .inputValidator(resultIdInput)
  .handler(async ({ data, context }) => {
    const bundle = await findResultBundle(context.session.userId, data.resultId)
    if (!bundle) return err('NOT_FOUND', 'Result not found')
    await insertAudit({
      userId: context.session.userId,
      action: 'view',
      resourceType: 'result',
      resourceId: data.resultId,
    })
    return ok(bundle)
  })

export const listPatientResultsFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .inputValidator(listPatientResultsInput)
  .handler(async ({ data, context }): Promise<ServerResult<Page<LabResult>>> => {
    const page = await listResultsPage(context.session.userId, data.patientId, data.cursor, data.limit)
    return ok(page as Page<LabResult>)
  })
