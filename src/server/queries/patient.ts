import { and, desc, eq, lt, or } from 'drizzle-orm'
import { db } from '../db'
import { patient } from '../db/schema'
import type { CreatePatientInput } from '@/verification/patient'

/**
 * Ownership is baked INTO every query (and(eq(id), eq(doctorId))):
 * a wrong patient id 404s instead of leaking existence (playbook §4).
 */
export function findPatientById(doctorId: string, patientId: string) {
  return db.query.patient.findFirst({ where: { id: patientId, doctorId } })
}

export async function insertPatient(doctorId: string, input: CreatePatientInput) {
  const [row] = await db
    .insert(patient)
    .values({
      doctorId,
      name: input.name,
      dob: input.dob,
      sex: input.sex,
      phone: input.phone ?? null,
      notes: input.notes ?? null,
    })
    .returning()
  return row
}

export async function updatePatientRow(
  doctorId: string,
  patientId: string,
  input: CreatePatientInput,
) {
  const [row] = await db
    .update(patient)
    .set({
      name: input.name,
      dob: input.dob,
      sex: input.sex,
      phone: input.phone ?? null,
      notes: input.notes ?? null,
    })
    .where(and(eq(patient.id, patientId), eq(patient.doctorId, doctorId)))
    .returning()
  return row ?? null
}

export interface Page<T> {
  items: T[]
  nextCursor: string | null
}

/** Composite cursor `${createdAtISO}_${id}`, direction: older. One pagination strategy everywhere. */
export async function listPatientsPage(
  doctorId: string,
  cursor: string | undefined,
  limit: number,
): Promise<Page<typeof patient.$inferSelect>> {
  const conds = [eq(patient.doctorId, doctorId)]
  if (cursor) {
    const i = cursor.lastIndexOf('_')
    const ts = new Date(cursor.slice(0, i))
    const id = cursor.slice(i + 1)
    const older = or(lt(patient.createdAt, ts), and(eq(patient.createdAt, ts), lt(patient.id, id)))
    if (older) conds.push(older)
  }

  const rows = await db
    .select()
    .from(patient)
    .where(and(...conds))
    .orderBy(desc(patient.createdAt), desc(patient.id))
    .limit(limit + 1)

  const page = rows.slice(0, limit)
  const last = page.at(-1)
  return {
    items: page,
    nextCursor: rows.length > limit && last ? `${last.createdAt.toISOString()}_${last.id}` : null,
  }
}
