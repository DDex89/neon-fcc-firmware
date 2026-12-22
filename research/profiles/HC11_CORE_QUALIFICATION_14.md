# HC11-CORE-QUALIFICATION-14 — modeled reset epoch contract

2026-12-05. OPEN. Core unchanged `ab66b128d0b6ef3e836623676fa70b05c731e812`.

## Archive evidence

Inspected 602 archive members of owner-provided ECU-Test-Bench-main.zip; 11 matching report filenames. Existing accounting and row-ledger Git blob identities match the repository. No additional primary 42-row table located in this filename inventory. This does not prove no primary artifact exists. RAM-OWNERSHIP-49 remains 30/42 conditionally classified; no new resource admission.

## Native test

[Reset epoch contract](../tools/verify_hc11_reset_epoch_contract.mjs), exact published and executed blob `e24c3f68f0c6313c4656f0517602363a4c04aafc`. Node v22.16.0, native CLI. 4096 scenarios, 111616 checks, 50176 cycle callbacks and 12288 modeled reset events, zero failures in both final invocations. Four reset causes, four WAIT durations, all CCR seeds, three reset epochs per scenario. Verify reset state and local epoch, ordinary WAIT, complete callback chronology and independent accumulated modeled elapsed time. The external accumulator is only a test oracle, not a hardware clock or reset model.

Initial draft exited 1 due to an erroneous independent expected total of 59 + 3*wait instead of 53 + 3*wait. Corrected the test oracle only. Two corrected invocations exit 0, empty stderr, identical stdout, 0.119522 and 0.129149 seconds. Reproduce: `node tools/verify_hc11_reset_epoch_contract.mjs`.

## Qualification boundaries

Prior 27-suite CPU and 20-module nominal synthetic integration native reports preserved and not rerun. Their historical gates remain distinct from actual physical device qualification. New standalone test not part of a new combined runner. 
- Primary ownership table with individual row evidence not recovered; 30/42 conditional classifications retained.
- Actual ECU/peripheral integration and electrical reset behavior not qualified.
- Hardware exception handling, special TEST, late arbitration and physical bus timing remain unqualified.

No production firmware execution, core, firmware, calibration, XDF, historical runner, CI or hardware changes.
