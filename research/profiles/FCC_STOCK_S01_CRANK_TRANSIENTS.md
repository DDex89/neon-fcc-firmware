# FCC Stock S01 F04 — conditional transient crank profiles

2026-12-04 · FCC-stock/S01/CRANK-TRANSIENTS-21. Preflight JSON registry blob 2a3a8570a9206d3e8808288bc5931732aea8ae9d. Reuse PA-BOUNDARY-20, PA-WINDOW-19 and earlier gated/ISR evidence. C4 OWNERSHIP-23 independent. No repeat of isolated stationary matrices.

## Method
Two reconstructed B4CC images 5007033 and 5269718, length60928, checked connector blob IDs 992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac; no fresh SHA256. Existing HC11 core 5deee35867b573713d004d5bf9b0b1e1b2bebb41 and timing fdb18c3466f397e31def111b95d47602c165d0b9. New separate runner uses irqDevice/pendingVector and actual RESET/IRQ/RTI; same conditional six RAM admission seeds at8059 after300000 E as prior. Candidate CKP/CMP waveform, chronological clearWins/wordBus and gated PA, eight 720-degree cycles plus6000 E drain. Speed changes at cycle boundary (not measured vehicle acceleration). One omitted complete CKP or CMP pulse in fifth cycle; gap fixture holds input state for1000000 E (500ms at2MHz) before resuming. Existing conditional undefinedDivision policy at6175 explicitly reused and observed once in eight runs (equal nonzero operands57088); not strict native execution of this undefined division. No override for8131. No physical qualification or natural unseeded admission.

| ROM | Profile | phase dispatches | closed windows | FDIV8131 | RTI checks |
|---|---|---:|---:|---:|---:|
|5007033|accel|128|6|6|612|
|5007033|decel|128|5|4|694|
|5007033|CKP omitted|123|6|5|779|
|5007033|CMP omitted|120|6|6|780|
|5007033|gap/resume|128|7|6|1046|
|5269718|accel|128|7|6|611|
|5269718|decel|128|5|4|679|
|5269718|CKP omitted|123|6|6|779|
|5269718|CMP omitted|120|6|6|780|
|5269718|gap/resume|128|7|6|1046|

10 complete runs,1254 phase dispatches,7806 RTI register/stack checks with no mismatch,61 closed capture windows, no open window,55 observed defined FDIV8131 pairs,2 active wraps/accepted PAOV IRQ (one per decel). Last two cycles each32 phase dispatches correct (320 total); no claim of no transient phase loss, no physical timing or actual restart after stop. Gap: each46 Main samples, RPM word min559/max6926/last559 (raw, not rpm); did not establish zero RPM or stopped state. Gap recovery is not shutdown/rekey qualification. Earlier720 synthetic FDIV blockers remain open globally. No new confirmed firmware defect.

[Saved SHA256-gated runner](https://github.com/DDex89/ECU-Test-Bench/commit/82e267202251ef37beb30cb96156db492de69d68) same function executed in-session; standalone CLI not launched. Next: bounded longer quiet gap and actual stopped-state/recovery observation; unseeded diagnostic admission remains separate; then CCD/DRB, Link/DTC and natural shutdown. F01–F03 separate. No firmware, ASM, calibration, XDF, CI or hardware changes. S01 OPEN.
