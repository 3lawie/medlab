/**
 * Validation layer — shape of one operation's input (playbook §6).
 * Co-exported inferred types; consumed by .inputValidator().
 */
import { z } from 'zod'
import { SexSchema } from '@/lib/entities'

export const createPatientInput = z.object({
  name: z.string().trim().min(2).max(120),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'dob must be YYYY-MM-DD')
    .refine((s) => !Number.isNaN(new Date(s + 'T00:00:00Z').getTime()), 'invalid date'),
  sex: SexSchema,
  phone: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(2000).optional(),
})
export type CreatePatientInput = z.infer<typeof createPatientInput>

export const updatePatientInput = createPatientInput.extend({
  patientId: z.string().min(1),
})
export type UpdatePatientInput = z.infer<typeof updatePatientInput>

export const listPatientsInput = z.object({
  cursor: z.string().optional(), // '${createdAtISO}_${id}' composite
  limit: z.number().int().min(1).max(50).default(20),
})
export type ListPatientsInput = z.infer<typeof listPatientsInput>

export const patientIdInput = z.object({ patientId: z.string().min(1) })
