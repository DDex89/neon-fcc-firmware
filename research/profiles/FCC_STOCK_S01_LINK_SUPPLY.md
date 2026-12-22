# FCC Stock S01 F04 — ADC supply threshold and Link reporter observation

2026-12-04 · FCC-stock/S01/LINK-SUPPLY-27. Preflight JSON registry f062e8c066f6ac0460036a70e638dcf76cf64ce3. Reuse LINK-RETRY-26, QUEUE-LINK-CADENCE-25, and previous shutdown/heater studies. No newer research delta at preflight.

Source 31_sensor_inputs.asm blob 8c9545b59d52e2b26fe4567298bee765c8ea2824: native E229 writes ADCTL=10, reads ADR2/3, stores BatteryVolts at008C and adjacent byte. Existing timed peripheral low channels [81,147,112,56] fixed AN1 below diagnostic gate A2. Added opt-in unsigned-byte batteryAdcRaw, default147 unchanged; [model commit](https://github.com/DDex89/ECU-Test-Bench/commit/d1ce5d39a2269508ed868d2107b0019606c90787). No direct RAM or diagnostic flag injection. All other channel values and timer settings unchanged. Raw ADC values, not physically calibrated VBAT.

Two B4CC images reconstructed length60928, connector blob pins checked, no fresh SHA256. Native engineProbe, candidate phase119 at850rpm, eight cycles plus6000E drain; chronological clearWins/wordBus/gated PA. Existing conditional FDIV policy unchanged. Eight continuous runs, default controls are instrumented repetitions of previously observed profiles. Each ROM has identical aggregate:
| AN1 | gate checks | rejected low supply | admitted | CODE5A0C | ADC conversions | aborts |
|---:|---:|---:|---:|---:|---:|---:|
|default147|106|106|0|0|1316|6|
|161|106|106|0|0|1316|6|
|162|106|0|106|0|1318|4|
|190|106|0|106|0|1318|4|

Total eight completed,1000 phase dispatches,zero reported wrong steady dispatches,848 gate checks,424 admitted,424 rejected,10536 completed conversions,40 aborted conversions,zero early ADC reads. Native RAM BatteryVolts equals selected AN1 at every gate sample. All eight runs 107 Main entries,590 LinkError,7 reload,2 aging admission opportunities per run. Admitted traces each visit 5924/5945/597E 106 times, 59B7 13 times; no observed EB.2 transition or CODE5A0C entry. Existing synthetic companion limitations remain. No new confirmed firmware defect. Default control matches previously observed 850/phase119 counts, not exhaustive legacy regression. Invalid parameter validation implemented but not independently swept.

[Saved SHA-gated runner](https://github.com/DDex89/ECU-Test-Bench/commit/a7a7ea832205856356d126798c365bc65d91255f), same observation function executed in-session; standalone CLI not launched. Prior raw address scan and observed absence strengthen dormant candidate classification, not exhaustive reachability proof. Conditional reporter matrices must remain conditional. Next reconcile existing ordinary shutdown, heater natural/retention/Link-COP/timeout evidence before continuous running-to-key-off. Native CCD/DRB publication and unseeded crank diagnostic admission remain open. F01-F03 separate; no firmware/ASM/calibration/XDF/CI/hardware changes. S01 OPEN.
