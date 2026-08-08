/**
 * Clinical interpretation — pure domain functions (prime TDD seam).
 * No DB, no env, no ambient state: rows in → flag out.
 *
 * Boundary semantics (documented, keep stable):
 * - Reference range is INCLUSIVE: value == refHigh → NORMAL.
 * - Critical when strictly below criticalLow / strictly above criticalHigh.
 * - Critical wins over ordinary abnormal.
 * - One-sided ranges supported (null low or null high).
 * - Qualitative ranges (normalText set): case-insensitive exact match → NORMAL,
 *   anything else → HIGH (generic "abnormal"; qualitative has no direction).
 * - Non-numeric value against a numeric range, or no matching range → null
 *   (means "cannot interpret", never guess).
 */

export type Interpretation = 'NORMAL' | 'LOW' | 'HIGH' | 'CRITICAL_LOW' | 'CRITICAL_HIGH'

export interface RangeInput {
  sex: 'male' | 'female' | null
  ageMin: number | null
  ageMax: number | null
  refLow: string | null
  refHigh: string | null
  criticalLow: string | null
  criticalHigh: string | null
  normalText: string | null
}

export interface PatientContext {
  sex: 'male' | 'female'
  ageYears: number
}

/** Whole years between a 'YYYY-MM-DD' dob and a reference date. */
export function ageYears(dob: string, at: Date): number {
  const birth = new Date(dob + 'T00:00:00Z')
  if (Number.isNaN(birth.getTime())) return 0
  let age = at.getUTCFullYear() - birth.getUTCFullYear()
  const beforeBirthday =
    at.getUTCMonth() < birth.getUTCMonth() ||
    (at.getUTCMonth() === birth.getUTCMonth() && at.getUTCDate() < birth.getUTCDate())
  if (beforeBirthday) age -= 1
  return Math.max(age, 0)
}

/**
 * Pick the most specific range row matching the patient.
 * Specificity: sex-exact beats sex-null; then narrowest age band wins.
 */
export function rangeFor<T extends RangeInput>(ranges: T[], patient: PatientContext): T | null {
  const matches = ranges.filter(
    (r) =>
      (r.sex === null || r.sex === patient.sex) &&
      (r.ageMin === null || patient.ageYears >= r.ageMin) &&
      (r.ageMax === null || patient.ageYears <= r.ageMax),
  )
  if (matches.length === 0) return null

  const specificity = (r: T): number => {
    const sexScore = r.sex === patient.sex ? 1_000_000 : 0
    // narrower age band = more specific; unbounded counts as infinitely wide
    const band = (r.ageMax ?? Number.MAX_SAFE_INTEGER) - (r.ageMin ?? 0)
    return sexScore - band
  }
  return matches.reduce((best, r) => (specificity(r) > specificity(best) ? r : best))
}

/**
 * Bulk interpretation at finalize time: every entered value gets its
 * age/sex-matched range and a stored flag. Unknown component → null flag.
 */
export function interpretValues(
  values: { componentId: string; value: string }[],
  components: { id: string; ranges: RangeInput[] }[],
  patient: PatientContext,
): { componentId: string; value: string; interpretation: Interpretation | null }[] {
  const byId = new Map(components.map((c) => [c.id, c]))
  return values.map((v) => {
    const comp = byId.get(v.componentId)
    const range = comp ? rangeFor(comp.ranges, patient) : null
    return { ...v, interpretation: interpret(v.value, range) }
  })
}

/** Interpret one stored value against its matched range. */
export function interpret(value: string, range: RangeInput | null): Interpretation | null {
  if (!range) return null

  if (range.normalText !== null) {
    return value.trim().toLowerCase() === range.normalText.trim().toLowerCase()
      ? 'NORMAL'
      : 'HIGH'
  }

  const v = Number(value)
  if (!Number.isFinite(v)) return null

  if (range.criticalLow !== null && v < Number(range.criticalLow)) return 'CRITICAL_LOW'
  if (range.criticalHigh !== null && v > Number(range.criticalHigh)) return 'CRITICAL_HIGH'
  if (range.refLow !== null && v < Number(range.refLow)) return 'LOW'
  if (range.refHigh !== null && v > Number(range.refHigh)) return 'HIGH'
  return 'NORMAL'
}
