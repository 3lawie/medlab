/**
 * P1 spike — Arabic PDF generation with @react-pdf/renderer.
 * De-risks P5: fontkit does OpenType (GSUB) Arabic shaping; if this renders
 * connected RTL glyphs + mixed Arabic/Latin in one table, we adopt
 * @react-pdf/renderer for the bilingual lab report.
 *
 * Eyeball check: open spikes/out/arabic-report.pdf — the Arabic must be
 * connected script, right-to-left, not isolated reversed letters.
 */
import { Document, Page, Text, View, StyleSheet, Font, renderToFile } from '@react-pdf/renderer'
import { mkdirSync } from 'node:fs'
import { createElement as h } from 'react'

Font.register({ family: 'Amiri', src: 'spikes/fonts/Amiri-Regular.ttf' })

const s = StyleSheet.create({
  page: { padding: 32, fontFamily: 'Amiri', fontSize: 12 },
  title: { fontSize: 20, marginBottom: 12 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingVertical: 6 },
  cell: { flex: 1 },
  header: { fontSize: 13, marginBottom: 4 },
  flag: { color: '#b91c1c' },
})

const rows: [string, string, string, string][] = [
  ['الهيموغلوبين', 'Hemoglobin', '14.2 g/dL', 'طبيعي'],
  ['الجلوكوز (صائم)', 'Glucose (Fasting)', '105 mg/dL', 'مرتفع'],
]

const doc = h(
  Document,
  null,
  h(
    Page,
    { size: 'A4', style: s.page },
    h(Text, { style: s.title }, 'تقرير نتائج المختبر — MedLab Lab Report'),
    h(Text, { style: s.header }, 'المريض: أحمد محمد · Patient: Ahmad Mohammad'),
    ...rows.map(([ar, en, value, flag]) =>
      h(
        View,
        { key: en, style: s.row },
        h(Text, { style: s.cell }, ar),
        h(Text, { style: s.cell }, en),
        h(Text, { style: s.cell }, value),
        h(Text, { style: [s.cell, flag === 'مرتفع' ? s.flag : {}] }, flag),
      ),
    ),
  ),
)

mkdirSync('spikes/out', { recursive: true })
await renderToFile(doc, 'spikes/out/arabic-report.pdf')
console.log('PDF written: spikes/out/arabic-report.pdf')
