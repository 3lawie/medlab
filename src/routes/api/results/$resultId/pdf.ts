/**
 * GET /api/results/$resultId/pdf — server-side PDF export.
 * Raw route (full Response control). Auth via getSession (same JWE the
 * middleware uses) — ownership enforced by the doctor-scoped query;
 * a foreign result id 404s instead of leaking existence.
 * Final-only: drafts can't be exported (report must be a finalized document).
 */
import { createFileRoute } from '@tanstack/react-router'
import { getSession } from '@/server/lib/session'
import { findResultBundle, insertAudit } from '@/server/queries'
import { findDoctorById } from '@/server/queries/doctor'
import { renderReportPdf, type ReportData } from '@/server/pdf/report'

export const Route = createFileRoute('/api/results/$resultId/pdf')({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { session } = await getSession()
        if (!session) return new Response('Unauthorized', { status: 401 })

        const bundle = await findResultBundle(session.userId, params.resultId)
        if (!bundle || !bundle.patient || !bundle.panel) {
          return new Response('Not found', { status: 404 })
        }
        if (bundle.status !== 'final') {
          return new Response('Result must be finalized before export', { status: 409 })
        }

        const doctor = await findDoctorById(session.userId)
        if (!doctor) return new Response('Not found', { status: 404 })

        const data: ReportData = {
          resultId: bundle.id,
          status: bundle.status,
          collectedAt: bundle.collectedAt,
          panel: { nameEn: bundle.panel.nameEn, nameAr: bundle.panel.nameAr },
          patient: { name: bundle.patient.name, dob: bundle.patient.dob, sex: bundle.patient.sex },
          doctor: { name: doctor.name, clinicName: doctor.clinicName, licenseNo: doctor.licenseNo },
          values: bundle.values.map((v) => ({
            value: v.value,
            interpretation: v.interpretation,
            component: v.component
              ? {
                  nameEn: v.component.nameEn,
                  nameAr: v.component.nameAr,
                  unit: v.component.unit,
                  ranges: v.component.ranges,
                }
              : { nameEn: v.componentId, nameAr: v.componentId, unit: '', ranges: [] },
          })),
        }

        const buf = await renderReportPdf(data)

        const ip =
          request.headers.get('cf-connecting-ip') ??
          request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
          null
        await insertAudit({
          userId: session.userId,
          action: 'export',
          resourceType: 'result',
          resourceId: bundle.id,
          ip,
          meta: { format: 'pdf' },
        })

        return new Response(new Uint8Array(buf), {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="medlab-report-${bundle.id}.pdf"`,
            'Cache-Control': 'no-store',
          },
        })
      },
    },
  },
})
