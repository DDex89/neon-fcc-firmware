# FCC Stock S01 F04 — extended quiet gap and logical stopped-state recovery

2026-12-04 · FCC-stock/S01/CRANK-STOP-22. Preflight JSON registry blob 0ac2209a64cbc544f4490094dec4d1d46f319a09. Reuse CRANK-TRANSIENTS-21, including prior 500ms gap; no repeat of stationary or transient profiles. Prior runner blob 60a294545d341ad2e740069013a9fa0b4e5159ea adapted to record MainLoop samples and longer gaps.

## Method
Two reconstructed B4CC images 5007033 and 5269718, length60928, connector blob IDs checked against 992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac; no fresh SHA256. Existing HC11 core and chronological clearWins/wordBus/gated PA model. Four candidate 850rpm cycles, 2000000 or 4000000 E quiet gap with input pin state held, four resumed cycles and6000 E drain. At E=2MHz gaps are1s and2s. Existing six admission RAM seeds at8059 after300000 E are retained before/after gap, explicitly suspended within gap. No direct RPM or stopped flag injection; no physical qualification. Prior conditional FDIV6175 policy reused once per run (equal operands57088); not strict native proof of that undefined operation.

## Observations
| ROM | gap E | Main samples in gap | first Main sample 71.7 set, offset E | RPM word then | last gap RPM word | first resumed Main sample 71.7 clear, offset E | RTI checks |
|---|---:|---:|---:|---:|---:|---:|---:|
|5007033|2000000|94|527729|807|251|142416|1310|
|5007033|4000000|187|527729|807|119|142387|1839|
|5269718|2000000|93|527727|807|251|142491|1310|
|5269718|4000000|186|527727|807|119|142477|1839|

Four completed runs,512 phase dispatches,128 correct tail dispatches,6298 matched RTI checks,28 closed measurement windows,28 observed FDIV8131 entries, no remaining active window. First sampled 71.7 set (stock source comment: engine not running, stopped or cranking) at about263.864ms from gap start; raw RPM word807, PAOVI clear. Last gap 71=0xB3,75=0x63, F3=05, PAOVI clear. RPM word remains nonzero; logical not-running bit is a separate observation, not proof of mechanical stop or all shutdown conditions. At first sampled running state after gap, raw RPM6926 and 71=0x11,75=0x63; about71.194–71.246ms after scheduled resume boundary. Sync flags initially retained during gap and change on resumed captures, so a first sample with75&60==60 is not a fresh sync proof; final tail dispatches provide recovery evidence. These are MainLoop sampled times, not exact transition latencies. Key remains on; not a power shutdown/rekey qualification.

[Saved SHA256-gated runner](https://github.com/DDex89/ECU-Test-Bench/commit/25ae7398a3e920c4b55188ae0674f2208fc7bf99) same function executed in-session, standalone not launched. No new confirmed firmware defect. Prior720 synthetic FDIV blockers not globally classified. Selected Crank gap recovery now established with conditional admission; unseeded diagnostic admission and physical qualification remain separate. Next F04: reconcile prior CCD/DRB and Link/DTC evidence and address remaining conditional publication/queue lifetime gaps, then natural shutdown. F01–F03 separate. No firmware, ASM, calibration, XDF, CI or hardware changes. S01 OPEN.
