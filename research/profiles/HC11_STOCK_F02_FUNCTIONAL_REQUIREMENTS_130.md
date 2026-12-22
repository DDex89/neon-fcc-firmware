# HC11-130 — F02 ordinary feature coverage boundaries

2026-12-06. Documentary follow-up to HC11-129. Register preflight: 357 researchDeltas. No new emulator or firmware execution.

Primary source: [FCC code-base feature summary](https://github.com/DDex89/neon-fcc-firmware/blob/b34c1ffef222a4c03d57dbb6d8c89addc11988f4/docs/en/code_bases.md), blob 5d103594dd486fde5081fb1504edff550624a670. Additional targeted documentation searches in neon-fcc-firmware and ECU-Test-Bench.

| Ordinary functional domain | B559 | B4C2 | B4F3 | B4CC |
|---|---|---|---|---|
| OBD-II monitor functions | Present | Present | Present | Not called |
| Purge duty calculation | Present | Present | Present | Not called |
| Cylinder-specific corrections | Present | Present | Present | Not called |
| Variable engine speed limit | Present | Present | Present | Not called |
| Additional sensor checks | Present | Present | Present | Not called |
| Temperature-dependent purge delay | Present | Absent | Absent | Absent |
| Additional EGR temperature qualification | Present | Absent | Absent | Absent |
| Diagnostic O2 voltage representation | Scaled | Raw | Scaled | Scaled |
| Battery qualification in companion status | Present | Absent | Present | Present |

These are documented feature distinctions, not newly discovered defects. Do not infer whole-system equivalence from shared labels or from B4CC evidence.

Existing related evidence: FCC-C4/5007033/O2-RETENTION-ISO-01 includes 131072 selected O2 response cases; it is enhanced B4CC-family evidence, not independent stock B4C2 qualification. Common/S01-STOCK-RECONCILIATION-01 contains earlier reset source comparison; reuse rather than repeat it. Existing sensor-consumer arithmetic and ADC evidence remain separate. A targeted search found documentation on EGR/EVAP, O2 reporting and companion communication, but did not establish complete independent ordinary-function coverage for all active families. Search absence is not proof of absent tests.

Missing-only routing: prefer documentation and ordinary sensor/measurement reference checks with independently specified units, then requirement review for temperature-dependent emissions functions, preserving stock behavior and physical validation boundaries. Safety-relevant controls and complete device acceptance remain within separate authorized qualification. No modification to stock controls. No new dynamic or physical claims.

F02 OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Historical 77 leaf paths / 513371415 assertions unchanged. No executable, model, firmware, calibration, CI or hardware changes.
