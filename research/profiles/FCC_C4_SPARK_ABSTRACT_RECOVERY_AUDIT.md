# FCC C4 abstract recovery and noninterference audit — 2026-12-05
Supporting evidence for FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-49. Separate from concurrent HC11 emulator work.
Read-only reuse of transition definitions from tools/model_fcc_spark_reset_lifecycle.mjs blob 9a14f38cd267cf2b38edaf4ed2afa49dfeff2cab. Host JS session enumerated all 40 reachable states of the existing abstract model; no native core, ECU ROM, diagnostic access or external hardware. This is a new property audit over an existing abstract graph, not new application coverage.
## Results
| Property | Checks | Failures |
|---|---:|---:|
| Spark projection under pairwise reordering of fuel-only events with other events | 800 | 0 |
| Read has no state side effect | 40 | 0 |
| Reset/stop and subsequent single-event unavailable observation | 640 | 0 |
| Invalidation/recovery cannot restore canceled old transaction in selected suffixes | 240 | 0 |
| Conditional fresh complete transaction after modeled start and cancel | 40 | 0 |
| Pair retention under selected nonpublication events | 240 | 0 |
| Total | 2000 | 0 |
The commutation assertion concerns only the Spark projection, not the joint fuel dirty state. The retention assertion concerns the pair-available flag, not numerical byte equality. Selected suffix tests do not replace the previously established full graph safety checks.
## Recovery classification
Across all 40 abstract states, four selected recovery sequences give optional/base/unavailable counts respectively: ordinary recover and new transaction 22/8/10; preceding transaction cancellation 38/0/2; preceding modeled start 24/8/8; both modeled start and cancel 40/0/0. This is a finite specification experiment, not a prescribed real ECU sequence or guarantee of actual scheduler progress. The model permits interruption, cancellation, and unavailable states; no unconditional liveness or physical angle safety claim. Independent shortest-path search under six allowed progress events yields distance histogram 0:6, 1:4, 2:4, 3:4, 4:12, 5:10. Distances are abstract events, not machine cycles or time. No production encoding, state allocation, integration or firmware changes.
## Status
No new owner rows qualified: 30/42 unchanged, twelve remain; 37 potential ROM bytes remain unqualified. No emulator changes or execution, no fresh ROM/hash or standalone CLI. No new defect; distinction between model assumptions and actual consumer/scheduler semantics remains an open gate. No production ASM, FLASH, calibration, XDF, EEPROM, CI or hardware changes. Stock-first unchanged.
