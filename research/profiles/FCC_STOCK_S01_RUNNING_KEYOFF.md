# FCC Stock S01 F04 — running to ordinary key-off and retained rekey

2026-12-04 · FCC-stock/S01/RUNNING-KEYOFF-28. Preflight JSON registry 50a20d484df6a1eb26398a7dd455dcc087c7fd4c. Reuse SHUTDOWN-01, DTC-SHUTDOWN-04, HEATER-NATURAL-06, HEATER-RETENTION-07, HEATER-LINK-COP-08, HEATER-TIMEOUT-09, CRANK-STOP-22 and LINK-SUPPLY-27; no repeat of isolated heater matrices.

Two B4CC reconstructed from prior pinned connector blobs, length60928, no fresh SHA256. Existing machine and chronological clearWins/wordBus/gated PA timer, opt-in AN1=190, eight candidate 850rpm cycles beginning100000E; stop CKP/CMP event stream then assert simulated key-off immediately or1000000E later. No direct admission/RPM/heater/runtime RAM seeding; EEPROM window initialized to zero by core, trap on any write. Existing conditional undefined FDIV6175 policy used once per run (equal operands57088); no strict FDIV claim. Actual RESET, interrupt arbitration, RTI, native FB10 countdown, FB30/947B heater entry, 94C7 admission reject, 97D8 return, ROM checksum path and FB8B/FBB6 retained save. After30 polling-loop iterations release synthetic key-off, native rekey to Main9280 in same CPU, not physical power cycle. No synthetic heater ACK/ADC overrides needed because heater rejected.

| ROM | delay E | main entries before reboot | RTI checks | key-off E | FB30 E | saved E | rekey Main E | saved sum |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|5007033|0|129|913|2358825|2848395|3178580|3232081|3084|
|5007033|1000000|175|1172|3358825|3837370|4167555|4220939|3075|
|5269718|0|129|911|2358829|2841164|3171347|3224828|2963|
|5269718|1000000|176|1177|3358825|3851784|4181967|4235385|2948|

Four complete,512 phase dispatches,128 correct tail phases,4173 matched RTI checks. All 4 saved checksums equal independent sum; warm AAA5 marker, SP04FF at first reboot Main; adaptive cells all zero at save/boot (not a nonzero retention test, already covered in SHUTDOWN-01). No EEPROM writes. All four have enabled heater status80/80, BatteryVolts190, EngineRunningTimeMaxFF=0 at admission, reject at94C7, never94CA. Initial key-off at raw6926/71=21h or delayed raw559/71=B3h; immediate traces can enter FB30 before sampled logical not-running state. Countdown observed starting22 after initial decrement, reaches1 then FB30. No physical running or shutdown timing claim. 7410 ADC conversions,22 aborted,zero early reads. Earlier seeded full heater and save/RESET evidence remains separate; no claim continuous qualified heater. No new confirmed firmware defect.

[Saved SHA-gated runner](https://github.com/DDex89/ECU-Test-Bench/commit/6de3f3b550fb680c30287a2dc8b11d6ee0412da1), same function executed in-session, standalone CLI not launched. Next establish actual runtime accumulation and heater admission, then compose qualified running-to-key-off with existing heater sensor/ACK model. Full uncompressed timeout remains F03 separate. F01–F03 parallel lanes untouched. Native CCD/DRB publication, unseeded crank diagnostic admission and earlier720 FDIV blockers remain open. No firmware/ASM/calibration/XDF/CI/hardware changes. S01 OPEN.
