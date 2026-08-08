import { createId } from '@paralleldrive/cuid2'
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

// ── Enums ────────────────────────────────────────────────────
export const sexEnum = pgEnum('sex', ['male', 'female'])
export const panelKindEnum = pgEnum('panel_kind', ['simple', 'panel'])
export const valueKindEnum = pgEnum('value_kind', ['numeric', 'qualitative'])
export const resultStatusEnum = pgEnum('result_status', ['draft', 'final'])
// FHIR Observation.interpretation-shaped flag set
export const interpretationEnum = pgEnum('interpretation', [
  'NORMAL',
  'LOW',
  'HIGH',
  'CRITICAL_LOW',
  'CRITICAL_HIGH',
])

// ── Tenancy ──────────────────────────────────────────────────
// SaaS: every doctor is a tenant. auth0_sub links Auth0 identity → doctor row.
export const doctor = pgTable('doctor', {
  id: text('id').primaryKey().$defaultFn(() => createId()),
  auth0Sub: text('auth0_sub').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  licenseNo: text('license_no'),
  clinicName: text('clinic_name'),
  onboardingComplete: boolean('onboarding_complete').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

export const patient = pgTable(
  'patient',
  {
    id: text('id').primaryKey().$defaultFn(() => createId()),
    doctorId: text('doctor_id')
      .notNull()
      .references(() => doctor.id), // ownership column — every query filters by it
    name: text('name').notNull(),
    dob: date('dob', { mode: 'string' }).notNull(), // 'YYYY-MM-DD' — drives age-specific ranges
    sex: sexEnum('sex').notNull(), // drives sex-specific ranges
    phone: text('phone'),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('patient_doctor_cursor_idx').on(t.doctorId, t.createdAt, t.id)],
)

// ── Test catalog (seeded, shared across tenants) ─────────────
// Ids are deterministic codes so reseeding is idempotent and
// results survive catalog reseeds: panel 'CBC', component 'CBC:HGB'.
export const testPanel = pgTable('test_panel', {
  id: text('id').primaryKey(),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  category: text('category').notNull(), // Hematology | Chemistry | Endocrinology | Urinalysis | Lipids
  kind: panelKindEnum('kind').notNull(), // simple = 1 component, panel = N components
})

export const testComponent = pgTable(
  'test_component',
  {
    id: text('id').primaryKey(), // 'CBC:HGB'
    panelId: text('panel_id')
      .notNull()
      .references(() => testPanel.id),
    loincCode: text('loinc_code'), // key tests by code, not name (arsenal §4)
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    unit: text('unit').notNull(), // 'mg/dL', '10^3/µL', '' for qualitative
    position: integer('position').notNull(), // display order inside the panel
    valueKind: valueKindEnum('value_kind').notNull().default('numeric'),
  },
  (t) => [index('component_panel_idx').on(t.panelId, t.position)],
)


// Reference ranges vary by age + sex (arsenal §4 — Merck Manual practice).
// sex null = any; ageMin/ageMax null = unbounded. One general-adult fallback row per component.
// criticalLow/High = panic values (Labcorp list) — distinct UI treatment from abnormal.
// normalText set = qualitative component ('Negative', 'Clear') instead of numeric bounds.
export const referenceRange = pgTable(
  'reference_range',
  {
    id: text('id').primaryKey(), // 'CBC:HGB:female:14-inf'
    componentId: text('component_id')
      .notNull()
      .references(() => testComponent.id),
    sex: sexEnum('sex'),
    ageMin: integer('age_min'), // years
    ageMax: integer('age_max'), // years
    refLow: numeric('ref_low', { precision: 12, scale: 4 }),
    refHigh: numeric('ref_high', { precision: 12, scale: 4 }),
    criticalLow: numeric('critical_low', { precision: 12, scale: 4 }),
    criticalHigh: numeric('critical_high', { precision: 12, scale: 4 }),
    normalText: text('normal_text'),
  },
  (t) => [index('range_component_idx').on(t.componentId)],
)

// ── Results (FHIR DiagnosticReport / Observation-shaped) ─────
export const labResult = pgTable(
  'lab_result',
  {
    id: text('id').primaryKey().$defaultFn(() => createId()),
    patientId: text('patient_id')
      .notNull()
      .references(() => patient.id),
    panelId: text('panel_id')
      .notNull()
      .references(() => testPanel.id),
    doctorId: text('doctor_id')
      .notNull()
      .references(() => doctor.id), // denormalized owner — every query filters by it
    status: resultStatusEnum('status').notNull().default('draft'),
    collectedAt: timestamp('collected_at', { withTimezone: true }).notNull().defaultNow(),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('result_doctor_cursor_idx').on(t.doctorId, t.createdAt, t.id),
    index('result_patient_cursor_idx').on(t.patientId, t.createdAt, t.id),
  ],
)

// value stored as text: handles numeric + qualitative uniformly;
// numeric parsing happens in interpret() at finalize time.
// interpretation computed + stored at finalize — never recalculated on render.
export const resultValue = pgTable(
  'result_value',
  {
    id: text('id').primaryKey().$defaultFn(() => createId()),
    resultId: text('result_id')
      .notNull()
      .references(() => labResult.id),
    componentId: text('component_id')
      .notNull()
      .references(() => testComponent.id),
    value: text('value').notNull(),
    interpretation: interpretationEnum('interpretation'), // null while draft
  },
  (t) => [index('value_result_idx').on(t.resultId)],
)

// ── Audit log (HIPAA §164.312(b) field set) ──────────────────
// meta = JSON string: old/new value pairs on edits, export details, UA.
export const auditLog = pgTable(
  'audit_log',
  {
    id: text('id').primaryKey().$defaultFn(() => createId()),
    userId: text('user_id')
      .notNull()
      .references(() => doctor.id),
    action: text('action').notNull(), // view | create | update | finalize | export | login
    resourceType: text('resource_type').notNull(), // patient | result | session
    resourceId: text('resource_id'),
    success: boolean('success').notNull().default(true),
    ip: text('ip'),
    meta: text('meta'),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('audit_user_idx').on(t.userId, t.at)],
)

export const schema = {
  doctor,
  patient,
  testPanel,
  testComponent,
  referenceRange,
  labResult,
  resultValue,
  auditLog,
}
