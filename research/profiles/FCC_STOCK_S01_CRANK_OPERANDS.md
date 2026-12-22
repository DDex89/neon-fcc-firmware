# FCC Stock S01 F04 — crank operand producer qualification

2026-12-04 · FCC-stock/S01/CRANK-OPERANDS-15. Preflight JSON registry blob 062878fbc3f4ce51982e32f093e395f3295d8e40. Reuse CRANK-PUBLISH-13 and CRANK-PREDECESSOR-14 (including 720 model blockers); no rerun. New C4 SNAPSHOT-15 and SBEC3 CAL-UNITS-15, SHUTDOWN-REKEY-04, SHUTDOWN-BRANCHES-05 reviewed in register; CPU16 shutdown methods potentially reusable later, not evidence for HC11.

## Source comparison
Four selected inclusive line ranges of 20_crank_cam_fuel.asm: 99–106 (8 normalized lines), 351–425 (74), 1587–1604 (17), 1738–1778 (38). Strip semicolon comments, trim, collapse whitespace, discard empty lines. All 137 lines identical per family, 548 total. Blobs B4CC a4f77b3ea1144fc0422951f88042b59d3d9d8305, B4C2 06c2f152b6bc4eec089d8f9f18aaf83fa5ef30f0, B4F3 69ed6735ac15e730bc6c70df95a0c371665b8992, B559 67829c848ce074e88fd3d65bfb29ca2a65114019. Caller SubLoopB confirmed by source. Existing direct symbol inventory and timer candidate replay are reused; no complete indirect ownership claim. B4CC addresses below, not transferable to relocated families.

## Native selected tests
Existing HC11 machine and restoreStock code executed in-session on both 60928-byte reconstructed B4CC images from checked connector blob IDs 992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac. No fresh SHA256. Same cores as predecessor. Independent seeded states and simple register model, no accepted IRQ, actual pulse train or continuous caller.

Per ROM:
- 8 arm cases at 83ED–8403 (F3.4, high byte 00/01/FE/FF). Arm clears high byte and PACNT, leaves low byte unchanged, clears pending PAOV flag and enables mask. 32 checks.
- 960 falling-edge cases at 7AED–7B21 (mask/pending 0/20, high 0/1/127/254/255, PACNT 0/1/127/255, elapsed 0/1/15/16/17/65535, prior capture 0/65520). When enabled, raw = ((high + pending) mod 256)*256 + PACNT, result = (raw - floor(elapsed/16)) mod 65536; mask cleared, pending acknowledged. 1920 checks.
- 30 direct period cases at 7B54 and 30 scaled period cases at 8528 (15 boundary deltas x two previous captures, see runner). Direct subtraction modulo 65536; scaled result = min(65535, ((2*delta) mod 65536) + delta). 60 checks. Stops before divide. Addresses located by byte anchors. No timing/physical inference.

Both ROMs: 1028 cases, 2012 checks, zero mismatch each. Combined 2056 cases and 4024 checks. 96 selected enabled measurement cases with subtraction underflow, 4 direct period zero cases, 12 scaled cases with lost preliminary ASLD carry and no subsequent addition carry. These are conditional arithmetic witnesses, not naturally reachable failures or new defect counts. In particular, seeded equal timestamps and independent high/PACNT may be unreachable under real cadence; no assertion all 720 predecessor blockers are reachable or unreachable.

[Saved SHA256-gated CLI](https://github.com/DDex89/ECU-Test-Bench/blob/ee68cbb9cb204f436707663df0bc7a361c9e9e97/tools/probe_fcc_stock_s01_crank_operands.mjs). Same function executed in-session; standalone Node CLI not launched. Remaining F04: correlated arm, accumulator/PAOV, falling capture, period writer and actual SubLoopB cadence; classify FDIV blockers using correlated state, then CCD/DRB, Link cadence and natural shutdown. F01–F03 separate. No firmware/calibration/XDF/CI/hardware changes.
