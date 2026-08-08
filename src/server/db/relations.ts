import { defineRelations } from 'drizzle-orm'
import { schema } from './schema'

export const relations = defineRelations(schema, (r) => ({
  doctor: {
    patients: r.many.patient(),
    results: r.many.labResult(),
    auditLogs: r.many.auditLog(),
  },
  patient: {
    doctor: r.one.doctor({ from: r.patient.doctorId, to: r.doctor.id }),
    results: r.many.labResult(),
  },
  testPanel: {
    components: r.many.testComponent(),
  },
  testComponent: {
    panel: r.one.testPanel({ from: r.testComponent.panelId, to: r.testPanel.id }),
    ranges: r.many.referenceRange(),
  },
  referenceRange: {
    component: r.one.testComponent({ from: r.referenceRange.componentId, to: r.testComponent.id }),
  },
  labResult: {
    patient: r.one.patient({ from: r.labResult.patientId, to: r.patient.id }),
    panel: r.one.testPanel({ from: r.labResult.panelId, to: r.testPanel.id }),
    doctor: r.one.doctor({ from: r.labResult.doctorId, to: r.doctor.id }),
    values: r.many.resultValue(),
  },
  resultValue: {
    result: r.one.labResult({ from: r.resultValue.resultId, to: r.labResult.id }),
    component: r.one.testComponent({ from: r.resultValue.componentId, to: r.testComponent.id }),
  },
  auditLog: {
    doctor: r.one.doctor({ from: r.auditLog.userId, to: r.doctor.id }),
  },
}))
