# HC11-96 — peripheral qualification and current evidence reconciliation

2026-12-05. Documentary reconciliation only. No new native test execution, production firmware execution, or hardware interaction. Current core Git blob ab66b128d0b6ef3e836623676fa70b05c731e812.

## Accounting
[Machine-readable module inventory](HC11_PERIPHERAL_RECONCILIATION_96.json), commit c41163d84524659fb64daa0f3b2de9962cad993b. Reconstructed individual leaf paths and assertion counts from phase-08 raw report, phase-13 full runner and report, phase-14 standalone report, HC11-85 manifest and HC11-89 report, compatibility-52 report, and HC11-92–95 reports. All five group sums match source counts, 62 distinct leaf paths, no duplicated paths. Recorded core pins agree with current core. This is not a new combined run and does not establish independent semantic coverage.

| Evidence | Leaf paths | Recorded assertions |
|---|---:|---:|
| CORE-QUALIFICATION-13 (includes phase 08/11/12) | 27 | 151739335 |
| CORE-QUALIFICATION-14 (standalone) | 1 | 111616 |
| HC11-85/89 | 10 | 340799233 |
| INTEGRATION-COMPATIBILITY-52 (replaces counting 89 historical/51 again) | 20 | 659367 |
| HC11-92–95 | 4 | 8698020 |
| Total | 62 | 502007571 |

New runtime assertions: 0. Older reports remain intact. The 27-module suite and standalone reset module are not a new 28-module invocation. Counts may overlap semantically.

## Current contract disposition
| Domain | Status | Evidence / limits |
|---|---|---|
| Normal ISA, instruction boundaries and aggregate cycles | PASS within tested scope | HC11-85/89, CORE-QUALIFICATION-13 |
| Ordinary CPU reset epochs, WAIT/STOP and boundary IRQ | PASS within modeled scope | CORE-QUALIFICATION-13/14; no real peripheral reset or physical timing |
| Nominal SCI 8N1, BAUD, instance isolation, clock partition | PASS within modeled scope | HC11-92/93 |
| CPU/SCI clock and nominal register composition | PASS within tested scope | HC11-94/95; clock-only timer in 95 |
| Historical nominal integration on current core | PASS, reported native | INTEGRATION-COMPATIBILITY-52; new distinct current-core runner, 36 verified input identities, 20 modules. Original runners retain their old pin. Do not treat their deliberate identity failures as runtime failures of current core. |
| Optional SCI modes and complete device integration | DEFERRED/OPEN | SCI-SCOPE-53: reopen optional modes on demonstrated requirement; not proof they are unused. Full timer/SCI composition and actual ECU integration remain partial/open. |
| RAM/EEPROM and retention | PARTIAL | STORAGE-EVIDENCE-58, host fixtures; physical persistence not established |
| RAM-OWNERSHIP-49 | BLOCKED_EVIDENCE | 30/42 conditional classifications; primary table unavailable per cross-repository provenance record. No new allocation or ownership claim. |
| Physical bus timing, hardware exception and special TEST behavior | OPEN | CORE-QUALIFICATION-13/14; no physical or architectural extrapolation |
| S01/F04 stock integration | OPEN | Existing live worklist and variant-specific evidence unchanged |

## Residual work and stopping criterion
Recommended: stop increasing nominal SCI matrices unless a new supported requirement or changed model creates a concrete delta. Retain existing pinned runners; distinguish future direct integration evidence from documentary reconciliation. Prioritize unresolved functional requirements and evidence recovery in their assigned research lanes. Keep production firmware and calibration unchanged. Do not claim physical or full ECU compatibility from synthetic PASS.

Physical gates retained from BENCH-READINESS-62: P1 power/USB isolation OPEN; P2 dual ADC PARTIAL; P3 analog protection OPEN; P4 slow status inputs OPEN; P5 timing capture/output OPEN; P6 DAC OPEN; P7 physical cutoff OPEN; P8 reference HIL OPEN. Physical measurements deferred per owner direction. No additional archive needed for this documentary pass.

Source records: [current-core integration](HC11_INTEGRATION_COMPATIBILITY_52.md), [core phase 13](HC11_CORE_QUALIFICATION_13.md), [core phase 14](HC11_CORE_QUALIFICATION_14.md), [SCI scope](FCC_STOCK_S01_SCI_SCOPE.md), [storage evidence](FCC_STOCK_S01_STORAGE_EVIDENCE.md), [Rev A readiness](https://github.com/DDex89/ECU-Test-Bench/blob/de384a0f42a68e70b8b201516dc3386949d81500/validation/REV_A_READINESS_62.md) (private bench repository). Core, models, production firmware, calibration, XDF, CI and hardware unchanged.
