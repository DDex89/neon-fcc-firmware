# FCC Stock S01 F04 — PAOV capture boundary and low-RPM cancellation

2026-12-04 · FCC-stock/S01/PA-BOUNDARY-20. Preflight register blob b720eee66d8cf1b0e09ac80e594b2878b5beee5d. Reuse PA-WINDOW-19, PAOV-IRQ-18, CRANK-CORRELATED-17. New C4 CALLER-20/HORIZON-21/PHASE0-22 independent. Four instrumented repetitions of existing profiles, not four new independent profiles.

Two reconstructed B4CC images, 5007033 and 5269718, length60928, connector blob IDs checked against 992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac; no fresh SHA256. Existing core 5deee35867b573713d004d5bf9b0b1e1b2bebb41, peripheral fdb18c3466f397e31def111b95d47602c165d0b9, same conditional admission as PA-WINDOW-19. Eight waveform cycles plus6000 E drain, phase0, chronological clearWins/wordBus, gated time. Instrument instruction-boundary state before/after tick and accepted IRQ, including PACNT, PAOVF, PAOVI, high byte, A/B and PC. Four runs complete, 512 phase dispatches, zero reported wrong steady dispatches, 28 closed windows, no open window. No physical qualification or unseeded diagnosis.

## 650 RPM
10 active wraps without accepted PAOV IRQ explained at instruction boundary:
- 5007033: 5 pending wraps before capture flag test; 5269718: 4. CPU I set, flag present at 7AFB. Native INC at 7AFF advances high byte, PACNT read repeated at 7B02, snapshot correction at 7B15 and STD at 7B17; W1C at 7B1C, mask cleared 7B1E. No separate IRQ needed.
- One 5269718 window: PACNT=255 read at 7AF9, flag clear at 7AFB; wrap during 7B08 (1911230..1911235 E), after snapshot. No 7AFF executed; stored raw248 is consistent with 255 minus7, not a lost carry in that snapshot. W1C at 7B1C clears subsequent flag. This is an observed model ordering, not a guarantee for every relative phase or hardware bus timing.
- Both ROMs: 6 defined FDIV pairs each, raw248/249, no divide exception. No new confirmed defect.

## 600 RPM
5/6 cancellations per ROM respectively, all originating at 8097 BLS, after comparison at 8094 against CC90=0x12. EngineRpm_HB=18 at branch, equality rejected, 809E jumps to 81CC; F3.4 clear, PAOVF W1C and PAOVI clear at 81D3. Remaining 2/1 windows close at capture. Zero FDIV at600 in these conditional profiles; no claim about all possible start-stop trajectories.

Saved [SHA-gated boundary runner](https://github.com/DDex89/ECU-Test-Bench/commit/307dbddbcdfcc5a69b583075b4e8d74c26159dfa). In-session trace executed; saved runner is a distilled reproduction and not independently launched. The 720 earlier synthetic FDIV blockers are not globally resolved. Next: correlated irregular/start-stop input and unseeded admission, then CCD/DRB, Link/DTC and natural shutdown. F01–F03 separate. No firmware, ASM, calibration, XDF, CI or hardware changes. S01 OPEN.
