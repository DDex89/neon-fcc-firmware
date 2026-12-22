# FCC Stock S01 — heater result, retained RAM and rekey

2026-12-04 · FCC-stock/S01/HEATER-RETENTION-07. Source pin 77c1b9c3fbaced670aa87e640456d090a6d66f1b; preflight central 215a06e2d934b3b01b372c096a29252e42b9dea1. Both exact stock B4CC images 5007033 and 5269718 reconstructed in memory with same previously independently SHA256-verified Enhanced-255 inputs and restoreStock as SHUTDOWN-01. No fresh full hash computed this run. Reused existing HC11 and irqDevice; EEPROM dump bytes seeded in mutable separate window. No firmware/calibration/CI/hardware changes. Parallel SBEC3 source recovery untouched.

## Continuous heater shutdown and rekey

Four actual native instruction trajectories: both stock ROMs x dual-channel pass/baseline reject. Entry FB30 with synthetic caller, status90/90, battery/time FF, countdown1 and 13 adaptive cells70..7C. Synthetic sensor read-side values and explicit companion ACK at polling boundaries as HEATER-NATURAL-06. Existing timed wordBus/clearWins device, pendingVector arbitration and actual ISR/RTI, no counter compression. Stop heater sample override at97D2, run ROM checksum/retained checksum and output sequence to FBB6. Hold key off until 30 subsequent loop iterations, then external key-on and actual software reset to Main9280. Seeded admission not naturally generated from running engine; no physical power cycle.

| Mode | 97D2 status/count | saved & boot status | RAM sum | E at97D2 | total E 5007033 / 5269718 | IRQ accepted per ROM | ADC total per ROM |
|---|---|---|---|---:|---|---:|---:|
|pass|D4/D4,96|D0/D0|2642 (0A52)|19614558|19997690 /19997693|5041|24|
|baseline reject|94/94,51|90/90|2154 (086A)|10436122|10819057 /10819039|2651|12|

All four reach Main with SP04FF, I=0, AAA5 warm marker, adaptive cells unchanged, independent sum equals saved sum, E8EA entered once, status unchanged through init for enabled channels. Fault bytes0135..0148 all zero at save and first Main. All 15384 accepted IRQ entries across four fixtures, zero observed protected-state mismatch in selected sample-site IRQ returns, zero early ADC reads/aborts. 72 total ADC conversions (includes reset initialization). Not all IRQ vectors/sites or whole-RAM comparison. No physical COP expiry, ADC/Link model synthetic. Full natural heater through retained restart is qualified for these four seeded trajectories, not cold boot to natural heater admission. No new standalone runner for these four continuous fixtures.

## Compressed timeout/status matrix

48 cases: 2 stock ROMs x 3 enabled channel masks (1/2/3) x 2 initial pending bit values x4 modes. Adapted C4 retained wrapper, not counted as new Enhanced evidence. Actual FB30->97D2->FB8B/FBB6->Reset/E8EA->first Main; key-on stimulated at97D2 and FBB6. Counter intervals compressed at selected 9543 visits (initial50, next multiple16, heat-timeout2207); cooling timeout still executes each sample decision. No accepted IRQ in this matrix. Synthetic ADC/ACK as existing fixture. All 48 complete, 672 grouped predicates checked, zero mismatch.

| Mode | after heater, active status pending0/1 | saved & boot active status pending0/1 | final count | ADC per case including reset |
|---|---|---|---:|---:|
|pass|C4/D4|C0/D0|96|23|
|cool timeout|CC/DD|C8/D9|560|139|
|baseline reject|84/94|80/90|51|11|
|heat timeout no heated channel|84/94|80/90|2208|19|

Inactive channel04 after test, clears bit2 at save ->00, E8EA enables descriptor ->80. Active bit2 cleared before checksum. E8EA preserves completed/fail and pending as expected. All SP04FF/I=0, independent retained sum matches, E8EA exactly once with saved status, no ADC early/abort, fault bytes0135..0148 zero at save and first Main. D9 retains pending/failure reporting request without evidence of actual new P0135/P0141 record. No assertion about every DTC storage region or later passes. B4CC OBD scheduler dormant. Compressed heat/cool timeout results do not establish actual natural timeout duration.

[Saved hash-gated compressed matrix](../tools/probe_fcc_stock_s01_heater_retained.mjs), commit 2f803db694d75f964d2c42ef5fd4edb1c607e985. Test core executed in-session, standalone CLI not independently launched. Total 52 fixtures this delta, separate from earlier heater-entry-only trajectories. S01 OPEN: stock rekey during ADC/Link, conditional COP expiry, full uncompressed timeout, actual physical validation, native scheduled-family EMR. Keep Enhanced deferred.
