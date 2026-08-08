/**
 * Idempotent catalog seed — safe to re-run anytime.
 * Deterministic ids + onConflictDoUpdate: panels 'CBC', components 'CBC:HGB',
 * ranges 'CBC:HGB:female:0-inf'. Results referencing catalog ids survive reseeds.
 *
 * Ends with a relational roundtrip read — the P1 general verification:
 * seed → query panel with components + ranges must print the expected counts.
 */
import { db } from './index'
import { testPanel, testComponent, referenceRange } from './schema'
import { catalog, type RangeSeed } from './catalog'

const rangeId = (componentId: string, r: RangeSeed) =>
  `${componentId}:${r.sex ?? 'any'}:${r.ageMin ?? 0}-${r.ageMax ?? 'inf'}`

async function main() {
  let components = 0
  let ranges = 0

  for (const panel of catalog) {
    await db
      .insert(testPanel)
      .values({
        id: panel.code,
        nameEn: panel.en,
        nameAr: panel.ar,
        category: panel.category,
        kind: panel.kind,
      })
      .onConflictDoUpdate({
        target: testPanel.id,
        set: { nameEn: panel.en, nameAr: panel.ar, category: panel.category, kind: panel.kind },
      })

    for (const [i, comp] of panel.components.entries()) {
      const componentId = `${panel.code}:${comp.code}`
      await db
        .insert(testComponent)
        .values({
          id: componentId,
          panelId: panel.code,
          loincCode: comp.loinc ?? null,
          nameEn: comp.en,
          nameAr: comp.ar,
          unit: comp.unit,
          position: i + 1,
          valueKind: comp.kind ?? 'numeric',
        })
        .onConflictDoUpdate({
          target: testComponent.id,
          set: {
            loincCode: comp.loinc ?? null,
            nameEn: comp.en,
            nameAr: comp.ar,
            unit: comp.unit,
            position: i + 1,
            valueKind: comp.kind ?? 'numeric',
          },
        })
      components++

      for (const r of comp.ranges) {
        await db
          .insert(referenceRange)
          .values({
            id: rangeId(componentId, r),
            componentId,
            sex: r.sex ?? null,
            ageMin: r.ageMin ?? null,
            ageMax: r.ageMax ?? null,
            refLow: r.low ?? null,
            refHigh: r.high ?? null,
            criticalLow: r.critLow ?? null,
            criticalHigh: r.critHigh ?? null,
            normalText: r.normalText ?? null,
          })
          .onConflictDoUpdate({
            target: referenceRange.id,
            set: {
              sex: r.sex ?? null,
              ageMin: r.ageMin ?? null,
              ageMax: r.ageMax ?? null,
              refLow: r.low ?? null,
              refHigh: r.high ?? null,
              criticalLow: r.critLow ?? null,
              criticalHigh: r.critHigh ?? null,
              normalText: r.normalText ?? null,
            },
          })
        ranges++
      }
    }
  }

  console.log(`seeded: ${catalog.length} panels, ${components} components, ${ranges} ranges`)

  // ── Roundtrip verification (relational read through the same db client) ──
  const cbc = await db.query.testPanel.findFirst({
    where: { id: 'CBC' },
    with: { components: { with: { ranges: true } } },
  })
  if (!cbc) throw new Error('VERIFY FAILED: CBC panel not found after seed')
  const cbcRanges = cbc.components.reduce((n, c) => n + c.ranges.length, 0)
  const hgb = cbc.components.find((c) => c.id === 'CBC:HGB')
  const hgbFemale = hgb?.ranges.find((r) => r.sex === 'female')
  console.log(
    `verify: CBC has ${cbc.components.length} components, ${cbcRanges} ranges; ` +
      `HGB female refLow=${hgbFemale?.refLow} (expect 12 components, 16 ranges, refLow 11.6000)`,
  )
  if (cbc.components.length !== 12 || cbcRanges !== 16 || hgbFemale?.refLow !== '11.6000') {
    throw new Error('VERIFY FAILED: seeded catalog does not roundtrip as expected')
  }
  console.log('VERIFY OK')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
