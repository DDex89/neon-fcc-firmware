# HC11-83 / HC11-84 / HC11-85 — ordinary addressing, sequence observations and pinned manifest

2026-12-05. Core blob ab66b128d0b6ef3e836623676fa70b05c731e812. Synthetic CPU-only programs, no production ROM or hardware.

## HC11-83
[Test](../tools/test_hc11_ordinary_addressing_83.mjs), commit 11b9fba980321fe4190cbae7a8032a4218fed715, blob d50683a5341a0ba727c7f56dab903accdf060ecf. Executed fetched core and test function bodies in V8; published script and pinned core fetched back and repeated, identical totals.

| Mode | Cases | Assertions |
|---|---:|---:|
| Direct | 3060 | 36720 |
| Extended | 786396 | 9436752 |
| Indexed X | 798696 | 9584352 |
| Indexed Y | 798696 | 9584352 |
| Total | 2386848 | 28642176 |

48 load/store encodings covering A/B/D/X/Y/SP, ordinary synthetic data addresses, all index offsets across representative bases, big-endian values, register state, CCR, PC, clock, adjacent sentinels. Interior ranges only: direct 1–255, extended 1–65533, indexed 256–65533 plus representative bases. Endpoint behavior, device-specific mapping, full address/offset Cartesian product and physical bus behavior not qualified.

## HC11-84
[Test](../tools/test_hc11_sequence_observation_84.mjs), commit b9cb7dc3817dd2f4e31f5737cb65e53bab8aa901, blob 975beda165b626279d0066cf2c1a60bc2a493cb7. 6400 six-instruction synthetic sequences, 38400 instructions, 512000 assertions; all passed. Checks ordinary data movement, arithmetic result, cumulative cycles and callback sequence/metadata. Published script fetched back and repeated with identical totals. No bus-level electrical timing or real peripheral qualification inferred.

## HC11-85
[Manifest](HC11_RECENT_REGRESSION_85.json), commit 32fbceeca1906652b78d6109193f1b571f2b853e, blob 6044c668832ea8af7847757ac8e448ea25de49dd. All 12 input blob identities independently fetched and verified at immutable snapshot b9cb7dc3817dd2f4e31f5737cb65e53bab8aa901: 12/12 match. Ten test scripts, 340799233 expected assertions (311645057 from prior HC11-82 replay plus 29154176 new assertions, all on identical core). No duplicate repeat counts. Semantic encoding coverage 307/307 remains unchanged.

[Native offline launcher](../tools/run_hc11_recent_regression_85.mjs), commit f4340d0525983fdda6d90fe54de3280fd19fddb2, blob 8d51adbd7fefb53042ff438539d53f3e584a00e5. Verifies fixed manifest and input Git blob hashes before invoking ten tests; checks child exit statuses, parses counts and records stdout SHA256. Readback count aggregation function tested with previously observed group counts; 10/10 matched, total 340799233. The full launcher itself has NOT been executed in Node CLI. Native reproduction command: node tools/run_hc11_recent_regression_85.mjs. New V8 runs removed import/export declarations and replaced console output with return; no direct module invocation.

Historical HOST-REPRODUCTION-61 runner is intentionally unchanged: its fixed core blob 5999dce85a74501bb8c99e82fd85ebedbcf558df differs from current core. Do not silently repin it or count historical tests as new. Remaining: native launch of recent suite, historical integration regression and global evidence reconciliation, separate architecture/device/bus and physical qualification. No changes to core, production firmware, calibrations, CI or hardware.
