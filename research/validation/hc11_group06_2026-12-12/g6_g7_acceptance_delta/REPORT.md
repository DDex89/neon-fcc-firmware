# G6/G7 acceptance delta and G8 dependency handoff — 2026-12-12

Documentary PASS. Reviewed the original G6/G7 audit, the three subsequent qualification manifests, current HC11-100/117/122/126/127/128, live S01 worklist, F01 intake/rebuild, group02 F04 reports and the exact current timing source. Audited revision bc97f8a418c11837b748b4ce99eba511734314e8; publication base bc97f8a418c11837b748b4ce99eba511734314e8. Group02 ref observed fed3a23ce7373baad174e7a40e6a3765b218f519. No new runtime execution, firmware or shared source change.

## Acceptance delta

| Requirement | Updated disposition | Recorded final assertion executions |
|---|---|---:|
| G7-06 — unified_oc1_admission | PASS_SCOPED | 97328 |
| G6-05 — unified_cop_scheduler | PASS_SCOPED | 1574768 |
| G7-04 — unified_cleanup_parity | PASS_SCOPED | 95604 |
| Total | | 1767700 |

66/66 source pin occurrences, 25 distinct paths, match audited tree. Three pairs of saved stdout read and compared; independent SHA-256 recalculation of one per pair agrees with each manifest (abc and empty known-answer controls passed). Six stderr files have zero-size tree metadata. All three count sums agree with manifests and stdout. This checks recorded evidence, not new execution. Earlier audit remains unchanged, including coordinator erratum on malformed prior source digest. No full source-content SHA-256 audit. Seventeen packages now record 2508168 final assertion executions, including three new suites since original audit. Recovery documentary subtotal 3273097; historical 513371415/77 leaf paths remain separate pending overlap audit. No incremental runtime checks. HC11-127 later native follow-up explicitly closes the selected combined nominal independent replay (13367824 repeated checks, not new unique coverage); earlier blocker wording is superseded within that scope.

## Gate decision

11/14 G6/G7 audit contract rows PASS_SCOPED, one REFERENCE_OPEN, one deferred optional, one unqualified requirement-driven. G6/G7 PARTIAL overall. These counts are scoped contract dispositions, not percent silicon or firmware completion. No requirement-driven features automatically become PASS. No additional broad nominal replay.

| Remaining | Disposition |
|---|---|
| Exact device RESET, BAUD and retention | REFERENCE_OPEN; maintain both documented BAUD alternatives |
| Optional SCI and continuous ADC | DEFERRED unless ordinary use demonstrated |
| Extended peripheral/interrupt support | REQUIREMENT_DRIVEN; no general arbitration, full GPIO or device conformance claim |
| G8 | OPEN; F01 recorded scoped PASS, F02/F03/F04 remain stock-owner work |
| G9 | DEFERRED |

## Concrete stock dependency and next independent work

Current timing source `tools/probe_fcc_audited_timing.mjs` (blob a30cabead19ac4fc55d1756657acc53db28f42d8), lines 5–12, uses fixed low/high sample arrays and a battery-only parameter. Group02 F04-ASD-5013113-LIFECYCLE and F04-B4F3-COOL-IRQ-PROVENANCE explicitly leave dynamic ADC with group06. The Library report FCC_F04_INPUT_BASELINE_OBSERVATION_20261211.md establishes the observed fixture limitation and requests independent synthetic input contract. Historic HC11_G7_EPOCH_ADC_MUX_SNAPSHOT_20261210.md reports 6632 checks per run, two final runs, frozen sample-row convention and mux changes during finite conversion. It does not provide a dynamic input provider; original test not present under the inspected current tree path inventory. No historical count added in this pass. Keep continuous SCAN deferred.

Next G7-ADC-DYNAMIC-INPUT: review recoverable historical ADC source first, qualify an opt-in generic sample provider with explicit raw byte validation and deterministic capture at sequence start, preserve nominal defaults and timing; direct tests for next-generation changes, abort/restart, unchanged outputs, and explicit input provenance. No diagnostic bypass, changes to production logic, chosen normal-engine signal values, or physical ASD modeling inferred. Group02 owns stock fixture/normal operation and its acceptance.

## G8 reference intake for group02

Proposed common representative: B4F3 5269709, 60928 bytes, SHA-256 d4e9992a6d9a7e9bff33f8cf7bb882ea22d677deee0ebe80cb993d76838e9d98. This is a proposal based on F01 direct comparison and recent group02 use, not an agreed reference or new byte verification. F01 reports 17/17 manifest-matching rebuilds, 3/3 direct original comparisons. No fresh ROM acquisition, build or execution. Ask group02 to confirm common variant, exact image/firmware identity, MCU/CONFIG, initial state and ordinary input fixture/expected observation reference. Do not rerun full stock lifecycle independently. No central registry/worklist, existing source, CI, calibration or hardware edits. Coordinator intake: this report and ledger, 0 new runtime checks, G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
