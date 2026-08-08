/**
 * P5 verification — render a real finalized result to PDF.
 * Fixture through the service cores (ServerResult seam), then the same
 * renderReportPdf the API route uses. Asserts: valid %PDF, non-trivial
 * size (font subset embedded), all 12 CBC rows present in data.
 * Eyeball: spikes/out/report-check.pdf — Arabic must be connected RTL.
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { eq, inArray } from 'drizzle-orm'
import { db } from '../src/server/db'
import { auditLog, doctor, labResult, patient, resultValue } from '../src/server/db/schema'
import { insertDoctor, findResultBundle } from '../src/server/queries'
import { createPatientCore } from '../src/server/actions/Database/services/patient.service'
import {
  createResultCore,
  finalizeResultCore,
  updateResultValuesCore,
} from '../src/server/actions/Database/services/result.service'
import { renderReportPdf, type ReportData } from '../src/server/pdf/report'

const TAG = `test:${crypto.randomUUID().slice(0, 8)}`

async function main() {
  const doc = await insertDoctor({ auth0Sub: `${TAG}:pdf`, email: `${TAG}@example.com`, name: 'Dr PDF' })

  try {
    const p = await createPatientCore(doc.id, { name: 'أحمد محمد السيد', dob: '1990-01-15', sex: 'male' })
    if (!p.ok) throw new Error('patient fixture failed')
    const r = await createResultCore(doc.id, { patientId: p.data.id, panelId: 'CBC' })
    if (!r.ok) throw new Error('result fixture failed')

    const values = [
      ['CBC:WBC', '2.0'], ['CBC:RBC', '4.8'], ['CBC:HGB', '20.5'], ['CBC:HCT', '44'],
      ['CBC:MCV', '88'], ['CBC:MCH', '30'], ['CBC:MCHC', '34'], ['CBC:PLT', '250'],
      ['CBC:NEUT', '55'], ['CBC:LYMPH', '30'], ['CBC:MONO', '8'], ['CBC:EOS', '3'],
    ].map(([componentId, value]) => ({ componentId, value }))
    await updateResultValuesCore(doc.id, { resultId: r.data.id, values })
    const f = await finalizeResultCore(doc.id, r.data.id)
    if (!f.ok) throw new Error('finalize fixture failed')

    const bundle = await findResultBundle(doc.id, r.data.id)
    if (!bundle || !bundle.patient || !bundle.panel) throw new Error('bundle missing')

    const data: ReportData = {
      resultId: bundle.id,
      status: bundle.status,
      collectedAt: bundle.collectedAt,
      panel: { nameEn: bundle.panel.nameEn, nameAr: bundle.panel.nameAr },
      patient: { name: bundle.patient.name, dob: bundle.patient.dob, sex: bundle.patient.sex },
      doctor: { name: 'د. سارة أحمد', clinicName: 'عيادة الشفاء', licenseNo: '4521' },
      values: bundle.values.map((v) => ({
        value: v.value,
        interpretation: v.interpretation,
        component: v.component
          ? { nameEn: v.component.nameEn, nameAr: v.component.nameAr, unit: v.component.unit, ranges: v.component.ranges }
          : { nameEn: v.componentId, nameAr: v.componentId, unit: '', ranges: [] },
      })),
    }
    if (data.values.length !== 12) throw new Error(`expected 12 rows, got ${data.values.length}`)

    const buf = await renderReportPdf(data, {
      fontSrc: resolve('public/fonts/Amiri-Regular.ttf'),
    })
    mkdirSync('spikes/out', { recursive: true })
    writeFileSync('spikes/out/report-check.pdf', buf)

    const header = buf.subarray(0, 8).toString('ascii')
    console.log(`rows: ${data.values.length}, size: ${buf.length}, header: ${header}`)
    if (!header.startsWith('%PDF')) throw new Error('not a PDF')
    if (buf.length < 10_000) throw new Error('suspiciously small — font not embedded?')
    console.log('PDF CHECK OK → spikes/out/report-check.pdf (eyeball Arabic shaping)')
  } finally {
    await db.delete(auditLog).where(eq(auditLog.userId, doc.id))
    const results = await db.query.labResult.findMany({ where: { doctorId: doc.id } })
    if (results.length) {
      await db.delete(resultValue).where(inArray(resultValue.resultId, results.map((r) => r.id)))
    }
    await db.delete(labResult).where(eq(labResult.doctorId, doc.id))
    await db.delete(patient).where(eq(patient.doctorId, doc.id))
    await db.delete(doctor).where(eq(doctor.id, doc.id))
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
