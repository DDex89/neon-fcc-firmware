# HC11-G06-ADC-READINESS-COST01 — directed native diagnosis PASS; optimization not applied

2026-12-16. Group06 baseline f1e92f45e558a270fdcab70602ae79d93b90e7ed; Group02 read-only dd6dbb3f9d9d4c26417ef0e530a7c6a1ea418c1e unchanged at preflight. Concrete source finding: in tools/hc11e_reset_peripheral_dynamic_20261213.mjs (78c395fa9ded27a00fc8c50e0d1301abd465e763), the explicit-provider packet readiness branch calls adcSnapshot() at every configured afterCycles boundary. Snapshot performs JSON serialization and parsing of the entire accumulated diagnostics, whereas the slot branch already uses adcAvailability().complete. This is avoidable history-dependent work in the packet path; not a stock functional defect or measured whole-program bottleneck. The observed peer host replay uses 1900 requests per history, so that size was included in the directed cost probe.

## Actual native execution
Retrieved and transcribed the exact published finite wrapper into a fresh local directory. Git hash-object fe0795ccae93ee27d77760ef039054bea2ca9c83 and SHA-256 668ee7aec187faa61071752f653fd96fd405c6b17cb1ec9954ae0883cea34004 match repository source. Direct Git acquisition again failed DNS (exit 128). Local Node v22.16.0 syntax check PASS, two native runs exit zero. New diagnostic test tools/test_hc11e_adc_readiness_cost_20261216.mjs blob c819d7affbb2992504f8f610ab78aedd4cea8e8a, SHA-256 3298693fbcf2ca043e4cb2bc1b9920ab8880e6077373e53d6b343996e24cd383. Uses a minimal clock-only base double with the exact dynamic wrapper. No CPU or actual reset peripheral composition executed. 44 directed histories (4 controls including single-channel, 11 ages), 444 comparisons per invocation (including four history-size checkpoints), two predicate assertions per comparison. All expected states and both readiness views agree; all non-timing fields equal across runs. No timing-based pass/fail threshold. Repetitions not new unique coverage.

| Prior requests | Snapshot serialized bytes | Availability serialized bytes | Median ms/200 snapshot predicates A/B | Median ms/200 availability predicates A/B |
|---:|---:|---:|---:|---:|
| 0 | 99 | 62 | 0.233 / 0.209 | 0.028 / 0.032 |
| 100 | 18325 | 63 | 35.982 / 25.539 | 0.015 / 0.015 |
| 1000 | 187430 | 64 | 342.569 / 314.022 | 0.015 / 0.015 |
| 1900 | 360059 | 64 | 568.162 / 588.148 | 0.015 / 0.016 |

Each timing is the median of three batches of 200 calls after warmup, on this local environment. Compact predicate has constant record count, and size changes only with counter digit length. Full diagnostic snapshots remain needed for explicit observation, not for a Boolean readiness query. Timing is a microbenchmark, not an estimate of whole emulator acceleration or ECU timing. Exact original A/B stdout published; timing fields intentionally differ.

## Candidate and coordination
A minimal prospective improvement is to reuse the already implemented adcAvailability().complete for the explicit-provider packet readiness predicate, retaining the existing legacy/no-provider branch, diagnostic snapshots and all admission rules. No modification to the qualified fixture in this cycle: the currently shared Group02 source is pinned to the existing blob and ongoing stock work must not silently drift. If admitted as an optimization, isolate it on a candidate revision and require exact default/optional and nine-suite regression evidence before replacing shared pins. Do not equate this clock-only comparison with integrated compatibility. Group02 may use this diagnosis for runtime budgeting, not as stock acceptance or a request to change its branch.

No firmware, shared core, model, main, CI, registry or other-group changes. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No stock or physical test. This is a new directed performance diagnosis, not a repeat of the earlier integrated ADC matrices.
