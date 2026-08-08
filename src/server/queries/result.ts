import { and, desc, eq, lt, or } from 'drizzle-orm'
import { db } from '../db'
import { labResult, resultValue } from '../db/schema'
import type { InterpretationFlag } from '@/lib/entities'
import type { Page } from './patient'

// ── Catalog ──────────────────────────────────────────────────
export function listPanels() {
  return db.query.testPanel.findMany()
}

export function findPanelWithComponents(panelId: string) {
  return db.query.testPanel.findFirst({
    where: { id: panelId },
    with: { components: { with: { ranges: true } } },
  })
}

// ── Results ──────────────────────────────────────────────────
export async function insertResult(values: {
  patientId: string
  panelId: string
  doctorId: string
  notes?: string | null
}) {
  const [row] = await db.insert(labResult).values(values).returning()
  return row
}

/** Doctor-scoped — wrong id 404s, never leaks another tenant's result. */
export function findResultBundle(doctorId: string, resultId: string) {
  return db.query.labResult.findFirst({
    where: { id: resultId, doctorId },
    with: {
      patient: true,
      panel: true,
      values: { with: { component: { with: { ranges: true } } } },
    },
  })
}

export function findResultRow(doctorId: string, resultId: string) {
  return db.query.labResult.findFirst({ where: { id: resultId, doctorId } })
}

/**
 * Single write path for values: replace the set atomically per component.
 * Neon HTTP has no interactive transactions, so delete-then-insert is
 * sequential app-side — acceptable because drafts are single-writer
 * (the owning doctor) and values are re-derived on finalize.
 */
export async function replaceResultValues(
  resultId: string,
  values: { componentId: string; value: string; interpretation?: InterpretationFlag | null }[],
) {
  await db.delete(resultValue).where(eq(resultValue.resultId, resultId))
  if (values.length === 0) return
  await db.insert(resultValue).values(
    values.map((v) => ({
      resultId,
      componentId: v.componentId,
      value: v.value,
      interpretation: v.interpretation ?? null,
    })),
  )
}

export async function finalizeResultRow(doctorId: string, resultId: string) {
  const [row] = await db
    .update(labResult)
    .set({ status: 'final' })
    .where(and(eq(labResult.id, resultId), eq(labResult.doctorId, doctorId)))
    .returning()
  return row ?? null
}

export async function listResultsPage(
  doctorId: string,
  patientId: string | undefined,
  cursor: string | undefined,
  limit: number,
): Promise<Page<typeof labResult.$inferSelect>> {
  const conds = [eq(labResult.doctorId, doctorId)]
  if (patientId) conds.push(eq(labResult.patientId, patientId))
  if (cursor) {
    const i = cursor.lastIndexOf('_')
    const ts = new Date(cursor.slice(0, i))
    const id = cursor.slice(i + 1)
    const older = or(lt(labResult.createdAt, ts), and(eq(labResult.createdAt, ts), lt(labResult.id, id)))
    if (older) conds.push(older)
  }

  const rows = await db
    .select()
    .from(labResult)
    .where(and(...conds))
    .orderBy(desc(labResult.createdAt), desc(labResult.id))
    .limit(limit + 1)

  const page = rows.slice(0, limit)
  const last = page.at(-1)
  return {
    items: page,
    nextCursor: rows.length > limit && last ? `${last.createdAt.toISOString()}_${last.id}` : null,
  }
}
