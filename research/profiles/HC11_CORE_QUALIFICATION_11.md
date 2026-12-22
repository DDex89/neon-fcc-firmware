# HC11-CORE-QUALIFICATION-11 — ordinary multi-instruction timing and extended native regression

2026-12-05. OPEN. Reconciled central register (239 entries at start, HC11-92 parallel SCI entry retained). Core unchanged `ab66b128d0b6ef3e836623676fa70b05c731e812`.

## Native loop timing qualification

[New test](../tools/verify_hc11_loop_timing_contract.mjs), Git blob `2fd98aad921ab393a6f686b76e542520c596f973`, byte-identical published and locally executed source. Node v22.16.0, native CLI, exit 0, stderr empty, elapsed 7.94 s. 18432 scenarios, 4190208 executed instructions, 12625920 assertions, zero failures. Ordinary synthetic array summation using X/Y, nine lengths, four patterns and all 256 CCR seeds. Independent reference checks complete register state, CCR, PC, instruction count, aggregate E-cycles and callback metadata at every instruction boundary; checks result, source and adjacent data. No physical bus-cycle schedule or production firmware/device.

## Extended regression

[Extended runner](../tools/run_hc11_extended_synthetic_regression.mjs), Git blob `665170d47fa8bc69bd2b944e6bb265f15db0b3ac`, published exact native source. Preserves the existing fixed 22-suite runner and contract; verifies 29 pinned inputs before/after, original report identities and supplemental results.

| Suite group | Cases | Assertions |
|---|---:|---:|
| Phase-08 original 22 | 36651399 | 136953543 |
| Word hook | 24576 | 172032 |
| Byte hook | 65536 | 458752 |
| Loop timing | 18432 | 12625920 |
| **25-suite native replay** | **36759943** | **150210247** |

Node v22.16.0, exit 0, stderr empty, elapsed 23.21 s; original runner captured 22 progress lines on its own stderr, supplemental stderr empty. Zero failures. Reproduce: `node tools/run_hc11_extended_synthetic_regression.mjs`. Original 22-suite evidence retained, repeat results not additive independent coverage.

## Limits and open gates

- Historical phase-08 22-suite manifest and native report preserved; 25-suite extended replay includes prior cases, not independent additive coverage.
- No changes to CPU core, historical manifest pins, firmware, calibration, XDF, CI or hardware.
- Hardware exception/TEST, late arbitration, physical bus timing and native peripheral integration remain open. Prior integration blockers not retested.
- RAM-OWNERSHIP-49 paused 30/42; 37 potential ROM bytes unqualified.

[Machine-readable execution evidence](HC11_CORE_QUALIFICATION_11.json).
