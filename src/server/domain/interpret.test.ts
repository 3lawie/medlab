/**
 * Seam under test: interpret() / rangeFor() — pure clinical functions.
 * Expected values are worked examples from the seeded catalog ranges
 * (Merck Manual reference values, Labcorp critical limits) — an
 * independent source of truth, not recomputed from the implementation.
 */
import { describe, it, expect } from 'vitest'
import { interpret, rangeFor, ageYears, type RangeInput } from './interpret'

// Fasting glucose, adult: 70–99 mg/dL; critical <50 or >400 (Labcorp-shaped)
const glucose: RangeInput = {
  sex: null,
  ageMin: null,
  ageMax: null,
  refLow: '70',
  refHigh: '99',
  criticalLow: '50',
  criticalHigh: '400',
  normalText: null,
}

describe('interpret — numeric two-sided', () => {
  it('flags mid-range value NORMAL', () => {
    expect(interpret('85', glucose)).toBe('NORMAL')
  })
  it('treats range boundaries as inclusive NORMAL', () => {
    expect(interpret('70', glucose)).toBe('NORMAL')
    expect(interpret('99', glucose)).toBe('NORMAL')
  })
  it('flags above range HIGH', () => {
    expect(interpret('100', glucose)).toBe('HIGH')
  })
  it('flags below range LOW', () => {
    expect(interpret('69', glucose)).toBe('LOW')
  })
  it('flags past critical limits CRITICAL, winning over abnormal', () => {
    expect(interpret('45', glucose)).toBe('CRITICAL_LOW')
    expect(interpret('450', glucose)).toBe('CRITICAL_HIGH')
  })
  it('returns null for a non-numeric value against a numeric range', () => {
    expect(interpret('hemolyzed', glucose)).toBeNull()
  })
  it('returns null when no range matched', () => {
    expect(interpret('85', null)).toBeNull()
  })
})

describe('interpret — one-sided ranges', () => {
  // LDL cholesterol: desirable <100 mg/dL (upper bound only)
  const ldl: RangeInput = { ...glucose, refLow: null, refHigh: '100', criticalLow: null, criticalHigh: null }
  // HDL cholesterol: desirable >40 mg/dL (lower bound only)
  const hdl: RangeInput = { ...glucose, refLow: '40', refHigh: null, criticalLow: null, criticalHigh: null }

  it('applies upper-bound-only ranges', () => {
    expect(interpret('90', ldl)).toBe('NORMAL')
    expect(interpret('120', ldl)).toBe('HIGH')
  })
  it('applies lower-bound-only ranges', () => {
    expect(interpret('50', hdl)).toBe('NORMAL')
    expect(interpret('35', hdl)).toBe('LOW')
  })
})

describe('interpret — qualitative ranges', () => {
  // Urine nitrite: normal 'Negative'
  const nitrite: RangeInput = { ...glucose, refLow: null, refHigh: null, criticalLow: null, criticalHigh: null, normalText: 'Negative' }

  it('flags exact normal text NORMAL (case-insensitive)', () => {
    expect(interpret('Negative', nitrite)).toBe('NORMAL')
    expect(interpret('negative', nitrite)).toBe('NORMAL')
  })
  it('flags any other text as abnormal', () => {
    expect(interpret('Positive', nitrite)).toBe('HIGH')
  })
})

describe('rangeFor — age/sex matching', () => {
  // Hemoglobin: sex-specific adult rows (Merck-shaped values)
  const hgbMale: RangeInput = { ...glucose, sex: 'male', refLow: '13.2', refHigh: '16.6', criticalLow: '7', criticalHigh: '20' }
  const hgbFemale: RangeInput = { ...glucose, sex: 'female', refLow: '11.6', refHigh: '15', criticalLow: '7', criticalHigh: '20' }
  // WBC: child band beats the general-adult fallback for a 5-year-old
  const wbcGeneral: RangeInput = { ...glucose, refLow: '3.4', refHigh: '9.6', criticalLow: null, criticalHigh: null }
  const wbcChild: RangeInput = { ...glucose, ageMin: 0, ageMax: 12, refLow: '5.5', refHigh: '15.5', criticalLow: null, criticalHigh: null }

  it('picks the sex-exact row over other-sex rows', () => {
    const r = rangeFor([hgbMale, hgbFemale], { sex: 'female', ageYears: 30 })
    expect(r?.refLow).toBe('11.6')
  })
  it('picks the narrow age band over the unbounded fallback', () => {
    const r = rangeFor([wbcGeneral, wbcChild], { sex: 'male', ageYears: 5 })
    expect(r?.refLow).toBe('5.5')
  })
  it('falls back to the general row for an adult', () => {
    const r = rangeFor([wbcGeneral, wbcChild], { sex: 'male', ageYears: 30 })
    expect(r?.refLow).toBe('3.4')
  })
  it('returns null when nothing matches', () => {
    const infantOnly: RangeInput = { ...glucose, ageMin: 0, ageMax: 1 }
    expect(rangeFor([infantOnly], { sex: 'male', ageYears: 30 })).toBeNull()
  })
})

describe('ageYears', () => {
  it('computes whole years, respecting whether birthday passed', () => {
    const at = new Date('2026-08-08T00:00:00Z')
    expect(ageYears('1990-01-01', at)).toBe(36)
    expect(ageYears('1990-12-31', at)).toBe(35)
    expect(ageYears('2026-08-08', at)).toBe(0)
  })
})
