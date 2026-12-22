# HC11-CORE-QUALIFICATION-13 — toy clock consumer and full 27-suite native replay

2026-12-05. OPEN. Reconciled central registry (242 records at start), phase-12 evidence and current core `ab66b128d0b6ef3e836623676fa70b05c731e812`.

## Native clock partition qualification

[New test](../tools/verify_hc11_clock_partition_contract.mjs), exact published/local blob `99d6a6cadedb6469e39d9016c2ee4bbba5755c34`. Node v22.16.0; `node verify_hc11_clock_partition_contract.mjs` in existing local source directory. Exit 0, stderr empty, 0.203 s. 13824 cases, 188160 cycle callbacks, 349440 assertions, zero failures.

Two clock origins, three periods, six WAIT durations, 128 admissible CCR seeds and three partitions of equal modeled time. Checks independent periodic marks, ordinary WAIT/resume, word read snapshot, context and cumulative clock. Toy integration at instruction boundaries, not physical bus slots or real peripheral sampling.

## Complete native replay

[Full runner](../tools/run_hc11_full_synthetic_regression.mjs), exact published/local blob `1c0ef2dc29394ccda034648d1a42048483981121`. Verifies 31 pinned input identities before and after; retains both historical runners. Node v22.16.0, exit 0, stderr empty, 24.686 s.

| Group | Suites | Cases | Checks |
|---|---:|---:|---:|
| Phase-11 extended | 25 | 36759943 | 150210247 |
| Subroutine timing | 1 | 24576 | 1179648 |
| Clock partition | 1 | 13824 | 349440 |
| Full native replay | 27 | 36798343 | 151739335 |

Zero failed assertions. All 27 executed in a single native invocation. Reproduce: `node tools/run_hc11_full_synthetic_regression.mjs`. Counts include prior suites and are not unique CPU states.

## Open gates

- Synthetic clock-consumer integration only; no physical bus slots, real peripheral sampling or ECU integration established.
- Hardware exception/TEST behavior, late interrupt arbitration, physical timing and native peripheral integration remain open; prior integration blockers not retested.
- Historical 22- and 25-suite manifests preserved; replay counts are not independent additive coverage or unique state counts.
- No changes to CPU core, production firmware, calibration, XDF, CI or hardware. RAM-OWNERSHIP-49 paused 30/42; 37 potential ROM bytes unqualified.

[Machine-readable evidence](HC11_CORE_QUALIFICATION_13.json).
