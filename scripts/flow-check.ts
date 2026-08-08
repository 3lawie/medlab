/**
 * P3 general verification — full lifecycle through the service cores
 * (the ServerResult seam), against the real Neon DB. Namespaced test
 * rows (test: prefix), cleaned up at the end.
 *
 * Flow: doctor A creates patient → drafts CBC → enters values (incl.
 * one LOW, one CRITICAL_HIGH) → finalizes → flags stored. Asserts:
 * amend-not-edit lock, tenant isolation for doctor B, audit trail.
 */
import { eq, inArray } from 'drizzle-orm'
import { db } from '../src/server/db'
import { auditLog, doctor, labResult, patient, resultValue } from '../src/server/db/schema'
import { insertDoctor } from '../src/server/queries'
import {
  createPatientCore,
  getPatientCore,
} from '../src/server/actions/Database/services/patient.service'
import {
  createResultCore,
  finalizeResultCore,
  updateResultValuesCore,
} from '../src/server/actions/Database/services/result.service'

const TAG = `test:${crypto.randomUUID().slice(0, 8)}`
let failures = 0

function check(name: string, cond: boolean) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`)
  if (!cond) failures++
}

async function main() {
  // ── Fixtures: two tenant doctors ──
  const docA = await insertDoctor({ auth0Sub: `${TAG}:a`, email: `${TAG}-a@example.com`, name: 'Dr A' })
  const docB = await insertDoctor({ auth0Sub: `${TAG}:b`, email: `${TAG}-b@example.com`, name: 'Dr B' })

  try {
    // ── Patient create ──
    const p = await createPatientCore(docA.id, {
      name: 'Test Patient', dob: '1990-01-15', sex: 'male', phone: '0500000000',
    })
    check('createPatientCore ok', p.ok)
    if (!p.ok) throw new Error('abort')
    const patientId = p.data.id

    // ── Draft CBC result ──
    const r = await createResultCore(docA.id, { patientId, panelId: 'CBC' })
    check('createResultCore ok (draft)', r.ok && r.data.status === 'draft')
    if (!r.ok) throw new Error('abort')
    const resultId = r.data.id

    // ── Enter 12 values: WBC LOW (2.0 < 3.4 adult), HGB CRITICAL_HIGH (20.5 > 20) ──
    const values = [
      ['CBC:WBC', '2.0'], ['CBC:RBC', '4.8'], ['CBC:HGB', '20.5'], ['CBC:HCT', '44'],
      ['CBC:MCV', '88'], ['CBC:MCH', '30'], ['CBC:MCHC', '34'], ['CBC:PLT', '250'],
      ['CBC:NEUT', '55'], ['CBC:LYMPH', '30'], ['CBC:MONO', '8'], ['CBC:EOS', '3'],
    ].map(([componentId, value]) => ({ componentId, value }))
    const u = await updateResultValuesCore(docA.id, { resultId, values })
    check('updateResultValuesCore ok', u.ok)

    // ── Reject a component from another panel ──
    const bad = await updateResultValuesCore(docA.id, {
      resultId, values: [{ componentId: 'BMP:K', value: '4.5' }],
    })
    check('foreign component rejected (BAD_REQUEST)', !bad.ok && bad.error === 'BAD_REQUEST')

    // ── Finalize → interpretations computed + stored ──
    const f = await finalizeResultCore(docA.id, resultId)
    check('finalizeResultCore ok, 1 critical', f.ok && f.data.criticalCount === 1)

    const stored = await db.query.resultValue.findMany({ where: { resultId } })
    const flag = (cid: string) => stored.find((v) => v.componentId === cid)?.interpretation
    check('HGB stored CRITICAL_HIGH', flag('CBC:HGB') === 'CRITICAL_HIGH')
    check('WBC stored LOW (adult band)', flag('CBC:WBC') === 'LOW')
    check('MCV stored NORMAL', flag('CBC:MCV') === 'NORMAL')

    // ── Amend-not-edit lock ──
    const locked = await updateResultValuesCore(docA.id, {
      resultId, values: [{ componentId: 'CBC:WBC', value: '5.0' }],
    })
    check('finalized result locked (FORBIDDEN)', !locked.ok && locked.error === 'FORBIDDEN')

    const refinalize = await finalizeResultCore(docA.id, resultId)
    check('double finalize rejected', !refinalize.ok && refinalize.error === 'BAD_REQUEST')

    // ── Tenant isolation: doctor B sees nothing of doctor A ──
    const stolen = await getPatientCore(docB.id, patientId)
    check('doctor B patient read → NOT_FOUND', !stolen.ok && stolen.error === 'NOT_FOUND')
    const stolenResult = await finalizeResultCore(docB.id, resultId)
    check('doctor B result finalize → NOT_FOUND', !stolenResult.ok && stolenResult.error === 'NOT_FOUND')

    // ── Audit trail ──
    const audits = await db.query.auditLog.findMany({ where: { userId: docA.id } })
    const actions = audits.map((a) => a.action)
    check('audit has create+update+finalize', ['create', 'update', 'finalize'].every((a) => actions.includes(a)))
  } finally {
    // ── Cleanup namespaced fixtures (FK order) ──
    await db.delete(auditLog).where(inArray(auditLog.userId, [docA.id, docB.id]))
    const results = await db.query.labResult.findMany({ where: { doctorId: docA.id } })
    if (results.length) {
      await db.delete(resultValue).where(inArray(resultValue.resultId, results.map((r) => r.id)))
    }
    await db.delete(labResult).where(eq(labResult.doctorId, docA.id))
    await db.delete(patient).where(eq(patient.doctorId, docA.id))
    await db.delete(doctor).where(inArray(doctor.id, [docA.id, docB.id]))
  }

  if (failures > 0) {
    console.error(`FLOW CHECK FAILED (${failures} failures)`)
    process.exit(1)
  }
  console.log('FLOW CHECK OK')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
