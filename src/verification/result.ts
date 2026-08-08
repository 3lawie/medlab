/**
 * Validation layer — result operations.
 */
import { z } from 'zod'

export const createResultInput = z.object({
  patientId: z.string().min(1),
  panelId: z.string().min(1),
  notes: z.string().trim().max(2000).optional(),
})
export type CreateResultInput = z.infer<typeof createResultInput>

export const resultIdInput = z.object({ resultId: z.string().min(1) })

export const updateResultValuesInput = z.object({
  resultId: z.string().min(1),
  values: z
    .array(
      z.object({
        componentId: z.string().min(1),
        value: z.string().trim().min(1).max(120),
      }),
    )
    .min(1)
    .max(100),
})
export type UpdateResultValuesInput = z.infer<typeof updateResultValuesInput>

export const listPatientResultsInput = z.object({
  patientId: z.string().min(1),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(50).default(20),
})
export type ListPatientResultsInput = z.infer<typeof listPatientResultsInput>
