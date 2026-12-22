# Group07 — FCC V9 short MAIN interval, phase-aligned retrospective review

2026-12-16. **OBSERVED_SHORT_INTERVAL_CONFIRMED; cause OPEN.** Scope: two historical FCC nominal model traces, group02 functional owner. Bench group07 inspection 722f31fd55116573137e1b0003a73436bac5d9cf. Do not transfer these observations to SBEC3. No new model execution, unique coverage or physical claims.

## Primary data and method
Actual mounted original fcc_s01_native_v9_20261207_113215.zip read with Python zipfile/json/hashlib/bisect/statistics. Archive SHA-256 independently recomputed 85bfa9672d7435d1be1307926cf2fbe201a043d3498f5fb39704f0af14b4cedd, CRC PASS, results.json SHA-256 802529f2e3c368717c0e85cdf7e77ea364bcd69a55a0091d1b27fc5efa5dddc8. Archive previously published at 30af14362253f370ffda1c8494b92b17fa3a0fc6. Read observer-v9.mjs as text, particularly lines 107–123. No archived executable run. The source records a sample when s.pc equals the selected MAIN address and the observer's interrupt stack is empty, before cpu.tick(). Thus an entry observation is not a completed MAIN iteration. This export lacks the intervening instruction/retirement history and individual interrupt entry/return chronology needed to diagnose the interval. Reuse FCC_V9_INTERVAL_AUDIT.md and its recorded partition; no repeat credit.

## Local interval observations
All 311 adjacent sensor-snapshot spacings per part recalculated.
| Part | Minimum | Second minimum | Median | Maximum |
|---|---:|---:|---:|---:|
|5007033|710|17693|21747|25316|
|5269718|17669|17733|21628|25376|

Units are model cycles, not time on hardware. The short interval is ordinal264, clocks 5824468 to 5825178. Adjacent interval durations (two before, current, two after): 21871, 21501, 710, 22609, 21739. At both endpoints, the seven sensor fields are identical: ectUnfiltered=255, iatUnfiltered=177, ect=255, iat=177, mapVoltage=81, map=99, baro=223; both recorded RPM words=6799. No claim about unrecorded state or intermediate writes. The same ordinal interval in 5269718 lasts 21510 cycles with identical endpoint sensor and RPM values, but is not a time-aligned causal control experiment.

At 5007033, immediately preceding ADC group observation 5821212 (mux1, [81,81,81,81]); the sole group inside the short interval starts 5824680, scheduled completion 5824808, observed 5824810 (mux1, same tuple). Next recorded group observation 5825595 (mux1, [81,190,112,56]). No ADC abort inside. Prior phase dispatch 5822542, next 5830388 (phase1 then phase2); no recorded phase event between the two MAIN entries. This is not proof of no other IRQ, no execution in between, or an ADC-caused reentry.

## Independent phase-interval partition
Pair all 381 phase records by ordinal across the two parts; 381/381 four-field tuples (engineCycle,phase,expected,reference) identical. Observed clock differences (5007033 minus 5269718) min/median/max -186/0/+73 model cycles. Partition each part's MAIN snapshots into the 380 half-open intervals between consecutive phase records; retain outside-window counts.
| MAIN snapshots per phase interval | 5007033 | 5269718 |
|---|---:|---:|
|0|187|185|
|1|97|100|
|2|79|80|
|3|17|15|
|Total phase intervals|380|380|
|MAIN before first phase|6|6|
|MAIN at/after last phase|0|1|
|MAIN inside intervals|306|305|

In 5007033 all intervals with at least two MAIN observations start at phase3 except the single ordinal322 phase1-to-phase2 interval (5822542..5830388, 7846 cycles), containing both short-interval endpoints at offsets 1926 and 2636. In 5269718 all intervals with at least two MAIN observations start at phase3. Its corresponding ordinal322 window 5822546..5830385 (7839 cycles) contains no MAIN observation; neighboring phase0 and phase2 windows contain the ordinal264 and265 sensor snapshots respectively. Both trajectories retain identical phase labels, no reported syncDrops or wrong. EngineCycle20 is a recorded label, not a unique interval identifier: repeated phase labels occur within it. Use the phase-record ordinal for this cross-part alignment. No scheduling or fault conclusion from the differing occupancy.

## Group02 handoff (published reference, delivery not confirmed)
A later independent observer export, if authorized by the owner, would need to distinguish entry observation from actual completed foreground iteration, provide bounded intervening instruction/interrupt provenance and capture exact model/source pin; no change of firmware or model behavior is justified by these records. No rerun of the existing profile performed. Existing short interval is retained in statistics, not removed as an outlier.

## Dependency deltas (read-only)
- Group03 advanced to 0a6ae9e7bcca49fc6a027ae45377deee5de1d2a2 (+1 from 41076aa1abf737339d49bcb5e78d49bd5d54b8df). Current constructor owner report 419f9c43b4e5ea625fe46bf467d1b7c8aaf75267: 27/27 actual pinned host constructor checks, zero CPU steps, original archive b75adb3f9df43dd94d491ed337ff812c3e8e3e5f. Supersedes prior toy-only readiness for constructor allocation. Populated real profiles, runtime isolation, state restore OPEN. No ordinary naturally learned TPS/restart retention evidence in the new report. Do not count owner's repeated host predicates as new group07 native cases.
- Group05 advanced to 448ea8e963dd65ed59a76e12a1c394bf763497b3 (+4 from 695cd15631ad7a252e3e1252c38cada8da057434). Report 9652627e509c61267e1b38af37554d65f83556ef: 3480 synthetic schedules, 20880 completed CPU steps, 222720 assertions, mapped toy byte-device hooks. Actual scoped native evidence, but not production MMIO, interrupt scheduling or IAC07 incident diagnosis. IAC07 original halt remains OPEN.
- Group02 advanced to 19ac511bac351b1a22a5313d85345db03f9ccf5c. F03 report b2bf421e408969d2346596f10e6b8ca03d72f407: two completed selected original-ROM cooling CLI trajectories; prior synthetic heater admission preserved, F03 PARTIAL. V9 stockSha256 values in the two primary results agree with the reported original payload identities. F04 intake 2a6c057a12a7d4e375495ff3a10222349e1bb0c1 reports pinned opt-in dynamic ADC dependency source availability; functional stock compatibility OPEN, incomplete heating attempt uncredited. No transfer of F03 or F04 verdicts to this V9 interval, no group02 edits.

No firmware, calibration, common emulator, CI, hardware, XDF, shared registry or other-group changes. Zero new native executions/additive global coverage by group07. Physical DEFERRED, S01 OPEN. Preserve TPS and IAC dependency gates.
