/**
 * PDF lab report — @react-pdf/renderer (server-side only).
 * Bilingual ar+en (locked decision); Amiri handles Arabic shaping (fontkit GSUB).
 * Table layout is LTR with Arabic labels inline — proven readable for lab reports.
 * Design is deliberately print-formal and independent of the app UI theme.
 */
import { Document, Page, Text, View, StyleSheet, Font, pdf, type DocumentProps } from '@react-pdf/renderer'
import { createElement as h, type ReactElement } from 'react'
import { getServerEnv } from '@/lib/env'
import { ageYears, type RangeInput } from '../domain/interpret'
import type { InterpretationFlag } from '@/lib/entities'

let fontRegistered = false
/** Lazy font registration — Workers inject env per-request; module-top env
 *  reads fail at cold start. fontSrc injectable: the route uses the app URL,
 *  scripts pass a local file path (no dev server needed). */
function ensureFont(fontSrc?: string) {
  if (fontRegistered) return
  Font.register({
    family: 'Amiri',
    src: fontSrc ?? `${getServerEnv().APP_BASE_URL}/fonts/Amiri-Regular.ttf`,
  })
  fontRegistered = true
}

const FLAG_STYLE: Record<string, { color: string; label: string }> = {
  NORMAL: { color: '#047857', label: 'طبيعي Normal' },
  LOW: { color: '#b45309', label: 'منخفض Low ↓' },
  HIGH: { color: '#b45309', label: 'مرتفع High ↑' },
  CRITICAL_LOW: { color: '#b91c1c', label: 'حرج Critical ↓↓' },
  CRITICAL_HIGH: { color: '#b91c1c', label: 'حرج Critical ↑↑' },
}

const s = StyleSheet.create({
  page: { padding: 36, fontFamily: 'Amiri', fontSize: 10, color: '#334155' },
  header: { borderBottomWidth: 2, borderBottomColor: '#0f766e', paddingBottom: 10, marginBottom: 12 },
  clinic: { fontSize: 16, color: '#0f172a' },
  sub: { fontSize: 9, color: '#64748b', marginTop: 2 },
  patientRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, fontSize: 10 },
  panelTitle: { fontSize: 12, color: '#0f766e', marginBottom: 6 },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderBottomWidth: 1, borderBottomColor: '#cbd5e1', paddingVertical: 5 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingVertical: 5 },
  cTest: { flex: 3, paddingHorizontal: 4 },
  cVal: { flex: 1.4, paddingHorizontal: 4 },
  cUnit: { flex: 1.2, paddingHorizontal: 4 },
  cRef: { flex: 1.6, paddingHorizontal: 4 },
  cFlag: { flex: 1.8, paddingHorizontal: 4 },
  th: { fontSize: 9, color: '#475569' },
  footer: { marginTop: 18, borderTopWidth: 1, borderTopColor: '#cbd5e1', paddingTop: 8, fontSize: 8, color: '#64748b' },
})

export interface ReportValue {
  value: string
  interpretation: InterpretationFlag | null
  component: {
    nameEn: string
    nameAr: string
    unit: string
    ranges: RangeInput[]
  }
}

export interface ReportData {
  resultId: string
  status: string
  collectedAt: Date
  panel: { nameEn: string; nameAr: string }
  patient: { name: string; dob: string; sex: 'male' | 'female' }
  doctor: { name: string; clinicName: string | null; licenseNo: string | null }
  values: ReportValue[]
}

function refText(ranges: RangeInput[], patient: ReportData['patient'], at: Date): string {
  const ctx = { sex: patient.sex, ageYears: ageYears(patient.dob, at) }
  const r = ranges.find(
    (x) =>
      (x.sex === null || x.sex === ctx.sex) &&
      (x.ageMin === null || ctx.ageYears >= x.ageMin) &&
      (x.ageMax === null || ctx.ageYears <= x.ageMax),
  )
  if (!r) return '—'
  if (r.normalText) return r.normalText
  const low = r.refLow ?? '−∞'
  const high = r.refHigh ?? '+∞'
  return `${low} – ${high}`
}

export function ReportDocument(data: ReportData): ReactElement<DocumentProps> {
  const age = ageYears(data.patient.dob, new Date(data.collectedAt))
  const sexLabel = data.patient.sex === 'male' ? 'ذكر Male' : 'أنثى Female'

  return h(
    Document,
    { title: `MedLab Report ${data.resultId}` },
    h(
      Page,
      { size: 'A4', style: s.page },
      h(
        View,
        { style: s.header },
        h(Text, { style: s.clinic }, data.doctor.clinicName ?? 'MedLab'),
        h(Text, { style: s.sub }, 'تقرير نتائج المختبر — Laboratory Test Report'),
      ),
      h(
        View,
        { style: s.patientRow },
        h(Text, null, `${data.patient.name} · ${age} ${'سنة'} · ${sexLabel}`),
        h(Text, null, new Date(data.collectedAt).toISOString().slice(0, 10)),
      ),
      h(Text, { style: s.panelTitle }, `${data.panel.nameAr} — ${data.panel.nameEn}`),
      h(
        View,
        { style: s.tableHeader },
        h(Text, { style: [s.cTest, s.th] }, 'التحليل Test'),
        h(Text, { style: [s.cVal, s.th] }, 'النتيجة Result'),
        h(Text, { style: [s.cUnit, s.th] }, 'الوحدة Unit'),
        h(Text, { style: [s.cRef, s.th] }, 'المرجع Ref.'),
        h(Text, { style: [s.cFlag, s.th] }, 'الدلالة Flag'),
      ),
      ...data.values.map((v, i) => {
        const flag = v.interpretation ? FLAG_STYLE[v.interpretation] : null
        return h(
          View,
          { key: i, style: s.row },
          h(Text, { style: s.cTest }, `${v.component.nameAr} ${v.component.nameEn}`),
          h(Text, { style: [s.cVal, flag ? { color: flag.color } : {}] }, v.value),
          h(Text, { style: s.cUnit }, v.component.unit || '—'),
          h(Text, { style: s.cRef }, refText(v.component.ranges, data.patient, new Date(data.collectedAt))),
          h(Text, { style: [s.cFlag, flag ? { color: flag.color } : {}] }, flag?.label ?? '—'),
        )
      }),
      h(
        View,
        { style: s.footer },
        h(Text, null, `اعتمد النتائج: ${data.doctor.name}${data.doctor.licenseNo ? ` — ترخيص ${data.doctor.licenseNo}` : ''}`),
        h(Text, null, `Report ID: ${data.resultId} · Generated by MedLab · ${data.status === 'final' ? 'FINAL نهائية' : 'DRAFT مسودة'}`),
      ),
    ),
  )
}

/** Render the report to a Buffer (server-side, route + script usage). */
export async function renderReportPdf(
  data: ReportData,
  opts?: { fontSrc?: string },
): Promise<Buffer> {
  ensureFont(opts?.fontSrc)
  const blob = await pdf(ReportDocument(data)).toBlob()
  return Buffer.from(await blob.arrayBuffer())
}
