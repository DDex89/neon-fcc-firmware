# FCC Stock S01 F04 — continuous runtime boundary to heater admission

2026-12-05 · FCC-stock/S01/RUNTIME-HEATER-30. Preflight registry blob 3cd898b30e6a9e9677953e9f2b1a9af211bf9c0d. Reuse CRANK-CORRELATED-17 through RUNTIME-29, especially RESET-ADMISSION-10 selected predecessor composition, RUNNING-KEYOFF-28 unseeded ordinary reject/save/rekey, RUNTIME-29 counter matrix and actual first increment. Preserve parallel C4 RAWREF-28 (3 residual domains, no allocation). No repeated isolated matrix.

Two B4CC reconstructed ROMs, length60928, prior pinned connector blobs verified (5007033 992d67d6f33a66fef6a0727c5088f18ee46cb94a; 5269718 66d49c86761ae0ad75c61a48c911023e74962fac), no fresh SHA256. Core blob 5deee35867b573713d004d5bf9b0b1e1b2bebb41, timing blob a30cabead19ac4fc55d1756657acc53db28f42d8. Existing RUNNING-KEYOFF-28 runner adapted: native RESET, eight 850rpm candidate cycles, chronological clearWins/wordBus/gated PA, synthetic AN1=190 and key input, EEPROM write trap. Exactly once, at first non-IRQ F88C after E1000000 with 71.7 clear, seed B2=FF and runtime38=110 or111. No direct heater gate/status seed. At seed both ROMs flags71=01, cam-overflow5D=0, runtime0, B2=36, status80/80, raw RPM6800. Actual native increment and continued ordinary Main/IRQ execution until key-off and first admission decision 94CA or reject return97D8. No clock or heater-counter compression. Stop before heater progression; not full save/rekey proof.

| ROM | seed E | runtime seed -> gate | key-off E | gate PC | gate E | matched RTI |
|---|---:|---|---:|---|---:|---:|
|5007033|1023648|110 ->111|2358826|97D8|2827314|904|
|5007033|1023648|111 ->112|2358826|94CA|2827311|904|
|5269718|1023448|110 ->111|2358824|97D8|2844330|909|
|5269718|1023448|111 ->112|2358824|94CA|2844327|909|

Four complete,512 dispatches,128 correct tail phases,3626 matched full RTI contexts,6284 modeled ADC conversions,20 aborts,zero early reads,zero EEPROM writes. Each gate runtime exactly seed+1, battery190, heater80/80, countdown1, flags71=21h, raw RPM1445. Both reject below112 and admit at112, consistent with CC96=70h. One existing conditional FDIV6175 equal-operand57088 override per run; not strict full FDIV qualification. No new confirmed defect. This is a conditional continuous runtime-to-admission witness, not natural accumulation of 112 wraps or physical engine/ADC/time qualification. Earlier standalone heater-positive and ordinary save/rekey evidence remain distinct.

[Saved SHA-gated CLI](https://github.com/DDex89/ECU-Test-Bench/commit/f99bf4694c682e4eea106b5eb911c25622425bd1); same function executed in session; standalone CLI not launched. Next compose admitted path through heater OC1/ADC/companion ACK, ordinary retained checksum and rekey in a single CPU trace; full natural 112-wrap execution remains separate. CCD/DRB publication and unseeded crank diagnosis/720 earlier FDIV model blockers open. F01–F03 and C4/SBEC3 lanes unchanged. No production ROM, ASM, calibration, XDF, CI or hardware changes. S01 OPEN.
