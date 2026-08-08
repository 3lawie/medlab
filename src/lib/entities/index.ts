/**
 * Entity schemas — shape of domain objects (playbook §6: entity layer,
 * source of truth across the RPC boundary; don't trust end-to-end
 * inference through createServerFn).
 */
import { z } from 'zod'

export const SexSchema = z.enum(['male', 'female'])
export type Sex = z.infer<typeof SexSchema>

export const PatientSchema = z.object({
  id: z.string(),
  doctorId: z.string(),
  name: z.string(),
  dob: z.string(), // 'YYYY-MM-DD'
  sex: SexSchema,
  phone: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
})
export type Patient = z.infer<typeof PatientSchema>

export const PanelKindSchema = z.enum(['simple', 'panel'])
export const ValueKindSchema = z.enum(['numeric', 'qualitative'])

export const TestPanelSchema = z.object({
  id: z.string(),
  nameEn: z.string(),
  nameAr: z.string(),
  category: z.string(),
  kind: PanelKindSchema,
})
export type TestPanel = z.infer<typeof TestPanelSchema>

export const ReferenceRangeSchema = z.object({
  id: z.string(),
  componentId: z.string(),
  sex: SexSchema.nullable(),
  ageMin: z.number().nullable(),
  ageMax: z.number().nullable(),
  refLow: z.string().nullable(),
  refHigh: z.string().nullable(),
  criticalLow: z.string().nullable(),
  criticalHigh: z.string().nullable(),
  normalText: z.string().nullable(),
})
export type ReferenceRange = z.infer<typeof ReferenceRangeSchema>

export const TestComponentSchema = z.object({
  id: z.string(),
  panelId: z.string(),
  loincCode: z.string().nullable(),
  nameEn: z.string(),
  nameAr: z.string(),
  unit: z.string(),
  position: z.number(),
  valueKind: ValueKindSchema,
  ranges: z.array(ReferenceRangeSchema).optional(),
})
export type TestComponent = z.infer<typeof TestComponentSchema>

export const InterpretationSchema = z.enum([
  'NORMAL',
  'LOW',
  'HIGH',
  'CRITICAL_LOW',
  'CRITICAL_HIGH',
])
export type InterpretationFlag = z.infer<typeof InterpretationSchema>

export const ResultStatusSchema = z.enum(['draft', 'final'])

export const ResultValueSchema = z.object({
  id: z.string(),
  resultId: z.string(),
  componentId: z.string(),
  value: z.string(),
  interpretation: InterpretationSchema.nullable(),
})
export type ResultValue = z.infer<typeof ResultValueSchema>

export const LabResultSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  panelId: z.string(),
  doctorId: z.string(),
  status: ResultStatusSchema,
  collectedAt: z.date(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
})
export type LabResult = z.infer<typeof LabResultSchema>
