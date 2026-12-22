# HC11-86 / HC11-87 — historical synthetic regression compatibility

2026-12-05. Immutable replay snapshot cf05d0bae91b7930b2195424ce7e77f368190eef; current core blob ab66b128d0b6ef3e836623676fa70b05c731e812. Historical runner tools/run_synthetic_host_regression.mjs blob 36f9d502249f2ef56c015cd01f669583a35e5526 and historical report profiles/FCC_STOCK_S01_HOST_REPRODUCTION.md remain unchanged.

## Identity reconciliation
All 35 historical manifest inputs compared against current main in three batches. 34 match; only CPU core changed from 5999dce85a74501bb8c99e82fd85ebedbcf558df to ab66b128d0b6ef3e836623676fa70b05c731e812. All replay source modules fetched at the immutable snapshot above. [Compatibility evidence JSON](HC11_HISTORICAL_COMPATIBILITY_87.json), commit f2fc8bf6127adb2747589edb79d3f7c97e3bb63e, records old/current identities and individual test counts without altering original manifest.

## Replay results
| Group | Leaf tests | Assertions |
|---|---:|---:|
| CPU/SCI integration | 4 | 111384 |
| Synthetic reset and host lifecycle | 3 | 124956 |
| Basic SCI models | 7 | 50529 |
| Extended SCI and host snapshot | 6 | 372498 |
| Total | 20 | 659367 |

All 20 test bodies returned the original assertion counts in V8. Relevant pure function declarations from fetched modules were evaluated together, imports/exports removed, terminal console output replaced by return, deepEqual/throws replaced by a recursive prototype/own-key equality and exception adapter in tests that use node:assert/strict. Host version labels substituted with V8 adapter label. These are functional replays, not native module execution, not a claim of identical stdout hashes, and not direct execution of the pinned runner. No production firmware execution or device interaction. Only original historical results were reproduced, so new unique coverage added: zero.

Current 10-test HC11-85 suite remains independently pinned at the same core, 340799233 assertions; combined executed evidence from recent suite and historical replay on that core is 341458600 assertions across 30 leaf tests, not a global unique-count claim.

## Remaining
Node v22.16.0 available in local container but no verified repository checkout there; library title search did not locate a suitable checkout archive. Connector source retrieval used instead. Full native direct invocation of recent and historical runners on the intended identities remains open. Do not repin or overwrite the historic runner; retain original reproducibility baseline. Architecture/device and physical qualification remain separate. Core, production firmware, calibration, CI and hardware unchanged.
