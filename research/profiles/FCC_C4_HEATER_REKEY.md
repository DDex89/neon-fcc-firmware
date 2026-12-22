# FCC C4 selected qualified O2 heater rekey — 2026-12-04

Research ID FCC-C4/5007033/O2-REKEY-01. Consulted six repos and common registry before work: new CPU16 spark trace and Q4 shadow records are already indexed, reuse mode/producer/publication/actual compare-write test method only. No transfer of CPU16 addresses or cycle assumptions. FCC source baseline dcac3ac698c6fd3b8bfbda81ac6965b9252e53f4. Extends [shutdown delta](FCC_C4_SHUTDOWN_DELTA.md) rather than repeats ordinary key-off or EEPROM fixtures.

## Method
[probe_fcc_c4_heater_rekey.mjs](../tools/probe_fcc_c4_heater_rekey.mjs), commit d17fc565472f8a2aa10a20a0503b4f23d7378fdd. JS cores of existing verify_fcc_binary_isr.mjs and probe_fcc_audited_timing.mjs irqDevice executed on reconstructed old-byte-checked C4+DTC+sentinel+ISO-Y, previously independently established SHA256 81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13. New wrapper requires that exact SHA; standalone Node CLI not independently launched, current in-memory reconstruction not separately rehashed. No output image or firmware changes.

Synthetic entry FB30, SP04FD with caller return0300, both heater bits80, battery/time FF, countdown1, seeded adaptive 70..7C. Timer prescale4 via existing device, clearWins W1C, ADC model 128 E conversion, no scheduled IRQ acceptance, no COP expiry or physical Link/SPI/power hold. For ack case explicit companion input F0 bit0/bit3 stimulus at polling-delay boundaries; no claim of serial transport. No-ack case no stimulus (clear-load bit already clear). For sample case seed counter010A=50 at second 9543 entry, then real state2->3 and actual O2LoadTestSample; not 51 natural intervals. Rekey stimulus at 9779 after at least one OC2 compare, in sample case after 95AE. No FDIV remainder override. Continue actual instructions through saved-sum RESET to first 9280.

| ack stimulus | sample | cycles to first main | rekey cycle | saved sum | ADC conversions total |
|---|---|---:|---:|---:|---:|
|yes|no|596988|213843|1985|7|
|yes|yes|618494|235142|2183|11|
|no|no|730104|347386|1985|7|
|no|yes|885755|502319|2183|11|

All 4 reach 9280, SP04FF I=0, adaptive cells retained, RAM sum matches independent sum. Zero ADC early reads/aborted conversions in this fixture. O2 sample routine executed once in each sample case, four extra conversions. Timer 9543 entry separation202959 E in all cases (polling overhead in addition to nominal200000 E); no physical deadline claim. Compare counts2/2/2/3 include device events outside selected poll; do not equate with complete state cadence.

## Shared conclusion and boundaries
Rekey at 9779 exits via97D2 with both 0113/0114 bit2 set, mask TMSK1=80/TMSK2=01, reaches FB8B with I=1, clears bit2, saves checksum, then FBC9 and 8DEB reset. This is the qualified heater path, not ordinary cancellation FB17. Four selected executions agree with existing canonical source analysis. Saved sums differ from ordinary shutdown 4458 because starting fixture differs; do not compare raw sums across different seeds. Link hold loop 9512 executes once with ack, 15 visits without ack (14 actual body attempts plus terminal check); sample set-load 981B same counts; clear-load 9862 once in both (no-ack bit already clear). No proof of full transport or timeout recovery. 97D2 reached129 E after rekey stimulus, FB8B327150 E later, but these are selected model instruction clocks, not worst-case or hardware guarantees. State3 complete progression through4/5, all channel combinations, rekey during ADC/Link delay, stuck ADC and COP expiry, actual accepted interrupts and electrical power loss remain open. EEPROM error/partial write boundary tests remain next. No CI, hardware, optimization or calibration changes.
