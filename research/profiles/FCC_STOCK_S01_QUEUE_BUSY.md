# FCC Stock S01 F04 — busy queue under continuous Main/IRQ

2026-12-04 · FCC-stock/S01/QUEUE-BUSY-24. Preflight register c00f457f84f04dec20130a9f62919748d2cd6adb. Reuse QUEUE-ORDER-23 passive control, EEPROM-COMPETITION-11 admission fixtures and existing EEPROM byte programming model; no repeat of prior isolated matrices. No newer research delta at preflight.

Two reconstructed B4CC images 5007033/5269718, checked connector blob IDs 992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac; length60928, no fresh SHA256. Existing engineProbe with chronological clearWins/wordBus/gated PA model, eight candidate waveform cycles plus6000 E drain, phase119. At fourth Main entry seed one synthetic pending byte in emulator memory, continuation clear; synthetic successful EEPROM erase FF/program AND on enable, no physical programming delay. No diagnostic messages or actual ECU access. Monitor queue projection during all instructions until pending clears, including actual accepted IRQ/RTI. No failure injection in this matrix; existing failure studies reused. Existing engineProbe conditional FDIV policy unchanged.

Initial 12 runs completed but four erase-to-FF checks had incorrect expected operation count (erase alone suffices); corrected oracle, added erase+program case, repeated final matrix only counted once.

| ROM | cases | grouped predicates incl repeated per-instruction payload checks | IRQ entries while pending | synthetic enable operations | writer entries |
|---|---:|---:|---:|---:|---:|
|5007033|8|148115|259|8|32|
|5269718|8|148676|263|8|32|
|Total|16|296791|522|16|64|

Two speeds850/3000, four synthetic byte transitions per speed: equal, program only, erase only, erase+program. All16 completed, zero mismatch, no IRQ queue projection change, matching target readback, continuation clear. Completion delay22185..131273 E from synthetic seed, model observation not WCET or physical programming time. All runs reported125 phase dispatches and zero wrong steady dispatches. No new confirmed defect. Active pending lifetime observed after atomic synthetic seed; actual CCD/DRB publication window and protocol reachability not established. Distinguish queue consumption from request publication; do not claim full concurrency qualification.

[Saved hash-gated runner](https://github.com/DDex89/ECU-Test-Bench/commit/484e83e3816a3d21f6d399eacb5f385f8e36446c) same function executed in-session; standalone Node CLI not launched. Next reconcile remaining active publication boundary, Link/DTC cadence and natural shutdown. F01–F03 separate. No firmware, ASM, calibration, XDF, CI or hardware changes. S01 OPEN.
