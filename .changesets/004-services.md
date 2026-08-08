---
"medlab": minor
---

P3: queries/ module (doctor, patient, result, audit) with ownership baked into every query + composite cursor pagination. Patient CRUD + result lifecycle services (draft -> values -> finalize) returning ServerResult; amend-not-edit lock on finalized results; interpretations computed once at finalize via interpretValues and stored. Two schema layers (entities + verification). scripts/flow-check.ts: 13/13 live-DB checks (flags, tenant isolation, audit).
