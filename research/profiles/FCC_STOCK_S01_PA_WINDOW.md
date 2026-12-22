# FCC Stock S01 F04 — active pulse accumulator windows

2026-12-04 · FCC-stock/S01/PA-WINDOW-19. Preflight JSON registry d0ba26334442f55c722294debf7ef72da8f5e59b. Reuse PAOV-IRQ-18, CRANK-CORRELATED-17 and PA-GATED-MODEL-16. New C4 COMBINED-IRQ-19 is independent. Prior isolated matrices not repeated.

## Method and identity
Existing engineProbe, HC11 core 5deee35867b573713d004d5bf9b0b1e1b2bebb41 and timing core fdb18c3466f397e31def111b95d47602c165d0b9. Both 60928-byte B4CC reconstructed from checked connector blob IDs 992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac; no fresh SHA256. Same conditional RAM admission seeds as CRANK-CORRELATED-17 (six locations at 8059 after300000 E); no operand or queue injection. Eight candidate waveform cycles plus6000 E drain, chronological clearWins/wordBus, gatedPulseAccumulator enabled. Existing engineProbe conditional handling at FDIV6175 unchanged. Instrument mask transition, tick/overflow counter deltas and accepted vector FFDC at each instruction/interrupt boundary, assigning deltas by pre-instruction PAOVI (consistent with model boundary write convention, not hardware sub-cycle proof). Open at 8400, close at 7B1E capture or 81D3 cancel. No physical or unseeded admission claim.

## Results
Per-ROM rows are ordered 850/start0,850/119,850/500,1500/119,3000/500,600/0,625/0,650/0,700/0.
5007033: windows 7,7,7,7,3,7,7,7,7; FDIV 6,7,7,7,3,0,7,6,7; active wraps 0,0,0,0,0,2,7,5,0; accepted IRQ 0,0,0,0,0,2,7,0,0; background wraps 58,56,56,26,9,74,68,70,68.
5269718: windows 7,7,7,7,3,7,7,7,7; FDIV 6,7,7,7,2,0,7,6,6; active wraps 0,0,0,0,0,2,7,5,0; accepted IRQ 0,0,0,0,0,2,7,0,0; background wraps 58,56,56,26,9,74,68,70,68.

18 completed runs, 2284 phase dispatches, zero reported wrong steady dispatches, zero model errors or unmatched window transitions. 118 closed windows (107 capture,11 cancel), no remaining open. 98 observed FDIV8131 pairs all divisor>0 and dividend<divisor. 28 active wraps,18 accepted PAOV IRQ,970 background wraps. First two 850/start0 runs are instrumented repetitions of previous traces, not independent new profiles; all 18 counted once in this study, not added to earlier unique profile totals.

- At 625 RPM, 14/14 windows have one overflow and accepted PAOV ISR, raw258/259, period24000, dividend8256/8288. This connects native measurement, IRQ and FDIV under conditional admission.
- At 650 RPM, ten active wraps but no accepted PAOV IRQ; raw248/249, observed defined FDIV. A possible late wrap between PACNT read and mask clear must be examined using exact instruction trace; do not assume missed IRQ is a firmware defect.
- At 600 RPM, 11 of14 close at cancel 81D3, three at capture 7B1E; four accepted IRQ, zero FDIV. Gate/cadence explanation requires further work.
- All 62 windows at 850/1500/3000 RPM have zero active wraps. All410 wraps in these ten runs are outside armed interval, resolving the earlier background-overflow observation within those profiles.

[Saved SHA256-gated CLI](https://github.com/DDex89/ECU-Test-Bench/commit/d161694803860719cc4fc6ef420cedbd4e5695ff) prints detailed windows and operand samples; same function executed in session, standalone not launched. Earlier720 FDIV blockers remain globally unresolved. Next: exact 650RPM late-wrap chronology and 600RPM admission cancellation, irregular/start-stop waveform, unseeded admission, CCD/DRB, Link and shutdown. F01–F03 separate. No firmware/calibration/ASM/XDF/CI/hardware changes, no new confirmed firmware defect. S01 OPEN.
