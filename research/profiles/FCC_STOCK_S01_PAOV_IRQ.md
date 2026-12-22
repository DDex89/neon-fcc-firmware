# FCC Stock S01 F04 — PAOV interrupt qualification

2026-12-04 · FCC-stock/S01/PAOV-IRQ-18. Preflight registry blob 565d5d44151d38396970705628e8a860b8da79fa; reuse PA-GATED-MODEL-16 and CRANK-CORRELATED-17, no repeat of isolated predecessor matrices. C4 COMBINED-18 is independent.

## Selected native ISR matrix

Both reconstructed B4CC images (5007033 and 5269718) have vector FFDC=7956 and identical handler bytes CE 10 00 1F 24 20 03 7C 04 7B 86 20 A7 25 3B. Connector blob IDs checked against prior pins and restored length60928, no fresh SHA256. Existing HC11 core 5deee35867b573713d004d5bf9b0b1e1b2bebb41 and timer fdb18c3466f397e31def111b95d47602c165d0b9. Synthetic idle BRA loop, selected initial counter/mask/CCR, opt-in gated model, chronological clearWins/wordBus. Actual pendingVector, enterInterrupt, native PAOV instructions and RTI. Matrix per ROM: 2 modes (60/70) x2 gate states x3 PACNT seeds (0/254/255) x3 high-byte seeds (0/254/255) x2 PAOVI states x2 I states, run >=33000 E and finish active ISR.

| ROM | cases | checks | peripheral wraps | accepted | RTI | additional coalesced wraps while disabled | blocked cases with pending flag |
|---|---:|---:|---:|---:|---:|---:|---:|
|5007033|144|1104|192|48|48|90|54|
|5269718|144|1104|192|48|48|90|54|

288 cases,2208 checks, zero unexpected mismatch. All 96 accepted interrupts restored A/B/X/Y/CCR/SP/PC. High byte increments modulo256; low byte preserved. Sticky flag accounts for at least one pending wrap, not the number of wraps when acceptance disabled. 180 additional coalesced wraps are selected model observations, not a native defect claim. [Saved SHA-gated CLI](https://github.com/DDex89/ECU-Test-Bench/commit/8603f6a425d588a8365ee90fdb919d2c83c3f803) same function executed in session; standalone not launched.

## Correlated trace clarification

Two new instrumented repetitions of the 850-rpm conditional profile from CRANK-CORRELATED-17, one per ROM, specifically observe PAOV vector acceptance and mask at instruction boundaries where overflow statistic increases. Same conditional admission seeds; 128 phase dispatches each, no model error. Both show58 gated wraps, all58 observed with PAOVI clear, zero PAOV vector entries (including engineProbe entry count); 9/8 wraps respectively observed with CPU I set, 7 flag falling transitions, 7 arm/7 capture sites each. These boundary observations do not prove exact mask at sub-instruction tick, nor that each wrap belongs to an armed measurement. The gated clock continues outside armed window; further trace must distinguish active measurement and mask transition ordering from unarmed overflows. No global reachability/physical claim or resolution of earlier720 FDIV model blockers.

Next F04: correlated arm-to-capture interval instrumentation and irregular cadence, then CCD/DRB, Link/DTC and natural shutdown. F01–F03 separate. No firmware/calibration/ASM/XDF/CI/hardware changes; no new confirmed firmware defect. S01 OPEN.
