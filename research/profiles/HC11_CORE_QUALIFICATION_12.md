# HC11-CORE-QUALIFICATION-12 — ordinary bounded subroutine composition

2026-12-05. OPEN. Reconciled central registry (241 entries at start, parallel HC11-92 and HC11-93 evidence preserved). Core unchanged `ab66b128d0b6ef3e836623676fa70b05c731e812`.

## Native test

[New test](../tools/verify_hc11_subroutine_timing_contract.mjs), Git blob `d22ba54db7261c73e0c96ef2694150a52e328d99`; published exact native source. Node v22.16.0; command `node verify_hc11_subroutine_timing_contract.mjs` from existing local phase-08 source directory. Exit 0, stderr empty, elapsed 0.715 s.

The ordinary synthetic routine checks complete CPU state, aggregate E-cycle count and callback metadata at every instruction boundary during bounded subroutine calls, arithmetic and normal register preservation. All 256 initial CCR seeds, three ordinary stack locations, eight initial A values and four initial X/Y pairs. Each scenario executes 15 instructions. No ECU image, external device or physical timing claim.

| Evidence | Suites | Cases | Checks |
|---|---:|---:|---:|
| Phase-11 native report (not replayed here) | 25 | 36759943 | 150210247 |
| New standalone native test | 1 | 24576 | 1179648 |
| Combined evidence | 26 | 36784519 | 151389895 |

New test: 368640 executed instructions, zero failed assertions. Combined evidence is from separate reports on the same core, not a new 26-suite invocation or count of unique states.

## Open gates

- Historical 22- and 25-suite runners and evidence preserved. New test native standalone only; previous 25-suite runner not rerun this pass.
- No CPU core, firmware, calibration, XDF, CI or hardware changes.
- Hardware exception/TEST, late arbitration, physical timing and native peripheral integration remain open. Existing integration blockers not retested.
- RAM-OWNERSHIP-49 paused 30/42; 37 potential ROM bytes unqualified.

[JSON evidence](HC11_CORE_QUALIFICATION_12.json).
