# FCC Stock S01 F04 — correlated crank operand execution

2026-12-04 · FCC-stock/S01/CRANK-CORRELATED-17. Preflight JSON registry blob 18282458fb011c2e19d10ea858a3c7e816601083. Reuse CRANK-OPERANDS-15 and PA-GATED-MODEL-16; C4 O2-SPARK-ROW0-17 independent. No rerun of previous isolated matrices.

## Model and execution scope

Two reconstructed 60928-byte B4CC images from checked connector blobs 992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac; no fresh SHA256. Actual existing engineProbe with chronological clearWins, wordBus, gatedPulseAccumulator enabled; candidate CKP/CMP waveform (not physical qualification), start phase0, eight 720-degree cycles plus6000 E drain. Two unconditioned 1500-rpm cold RESET runs complete with128 phase dispatches and zero wrong steady dispatches per ROM; 15 CODE8059 entries per ROM, no FDIV8131, no gated ticks. At 8059 after300000 E, conditional runs set six RAM locations (7D from twice7A,65 clear81,83=8B,90=206,B1=23,01E6=0). Other producer RAM and timer state are evolved by execution; no direct FDIV operand/queue injection. Existing engineProbe includes prior conditional handling of undefined FDIV at6175; this pass is not strict unseeded RESET proof.

Initial six conditional runs stop at unsupported opcode18:E0 at B3FB (SUBB indexed Y, EGR source). [Core fix](https://github.com/DDex89/ECU-Test-Bench/commit/bd9fe6e479b1659c0dea81e4dbf134c89c705d09) uses existing arithmetic helper, 5 E timing already defined. Exhaustive regression: 256*256*2=131072 selected arithmetic scenarios, zero grouped mismatch (B,A,X,Y,CCR,PC,cycle). First test setup without required dispatch fixture failed before execution; corrected fixture used for reported matrix. [Saved opcode CLI](https://github.com/DDex89/ECU-Test-Bench/commit/e6fe8f5c6388909f2b97bde72dfbb58b67dd36d7).

## After core extension

| ROM | RPM | phase dispatches | FDIV8131 | 8182 publications | gated ticks | model overflows | admission seeds |
|---|---:|---:|---:|---:|---:|---:|---:|
|5007033|850|128|6|1|16010|58|23|
|5007033|1500|128|5|1|7947|25|12|
|5007033|3000|128|3|1|2946|9|4|
|5269718|850|128|6|1|16013|58|23|
|5269718|1500|128|5|1|7947|25|12|
|5269718|3000|128|3|1|3001|9|4|

All six complete with zero wrong steady dispatches; 768 total phase dispatches, 28 observed FDIV operands with nonzero divisor and dividend<divisor, six publication entries. Operand pairs per RPM: 850: dividend6080/6112, divisor17646/17647;1500:3424/3456,9999/10000;3000:1760,5000/5001. Ratio roughly34.24–35.20%. Gated peripheral overflow count is not an IRQ acceptance count; instrumentation did not observe PC7956, so PAOV ISR continuity remains unqualified. No proof of EEPROM programming completion or all natural states. Earlier720 FDIV blockers remain unclassified globally; these correlated runs only establish defined operands under selected profiles. No new confirmed firmware defect.

[Saved SHA-gated correlated CLI](https://github.com/DDex89/ECU-Test-Bench/commit/922c09754b5bc2de2a9acefa87ce338f7a2d2738) reproduces six post-fix conditional runs; both standalone CLIs not launched, same functions executed in-session. Next: verify actual PAOV vector/pending arbitration and correlated irregular/start-stop inputs, unseeded diagnostic admission, then CCD/DRB and Link/shutdown. F01–F03 and other lanes separate. Only bench emulator/test/docs modified; no firmware, calibration, XDF, CI or hardware changes. S01 OPEN.
