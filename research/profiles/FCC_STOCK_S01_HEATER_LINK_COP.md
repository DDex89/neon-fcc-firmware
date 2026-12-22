# FCC Stock S01 — heater ADC/Link rekey and conditional COP reset

2026-12-04 · FCC-stock/S01/HEATER-LINK-COP-08. FCC source pin 87265698bda780e3912afed9cca78cbd8d540182; central preflight 62242c5f6fd53d77d634e3d36796138d9d9f040a. Both previously independently SHA256-verified B4CC stock images 5007033/5269718 restored from same published Enhanced-255 inputs, no fresh full SHA this run. Actual existing HC11 machine, irqDevice clearWins/wordBus, mutable separate EEPROM window seeded from dump. C4 O2-LINK-COP-02 reused as methodology, not counted as Stock. No firmware/calibration/CI/hardware changes.

## Rekey during ADC/Link: 24 cases

2 ROMs x 6 selected rekey sites x accept=false/true. Entry FB30, synthetic caller, both status80, battery/runtime FF, countdown1, adaptive cells70..7C. Compress initial counter by setting 50 at selected 9543 count0; not natural full timer duration. Key-off read overlay independent of output latch. ADC normal device values, companion ACK supplied explicitly at polling boundaries or deliberately withheld/stuck. Key-on at first selected PC, run actual sample, qualified exit 97D2, save FBB6 and software reset to first Main9280. Pending-vector arbitration before saved point for accept=true; no IRQ admission during boot.

| Link stimulus | Rekey PC | visits 9512/981B/9862 | accepted OC1 per ROM with arbitration | total E 5007033 (off/on arbitration) | total E 5269718 (off/on) |
|---|---|---|---:|---|---|
|ACK|97E7|1/1/1|0|617465/617465|617468/617468|
|ACK|9800|1/1/1|0|617465/617465|617468/617468|
|ACK|983D|1/1/1|0|617465/617465|617468/617468|
|ACK|9850|1/1/1|0|617465/617465|617468/617468|
|no ACK|981B|15/15/1|67|884733/901114|884729/901117|
|stuck high|9862|1/1/15|32|751610/763897|751613/763900|

All 24 complete, 97D2 count51/status84/84, save80/80, sum2183 (0887) matches independently computed sum, boot AAA5/SP04FF/I=0, status80/80, retained cells70..7C. 11 conversions per case incl boot, total264. Accepted198 OC1 (actual IRQ/RTI; ACK cases admitted none despite arbitration enabled), zero observed F4..F8/010C/ADCTL low7/mux/register changes across selected sample-site IRQ returns, no early ADC reads or aborts. Maximum observed feed gap24934 E, not worst case. 15 loop visits =14 attempts plus terminal check. No infinite Link retry in selected conditions. Physical companion transport and all fault/rekey timing combinations not covered.

## Conditional COP reset after CCF read stall: 16 cases

2 ROMs x4 conversion ordinals x paired (IRQ disabled, modeled watchdog interval131072 E) / (IRQ arbitration, interval163840 E). Direct 97D9 sample entry, synthetic caller, seed heater84/84, retained marker AAA5 and adaptive70..7C; TMSK1=80, TOC1=20, timer prescaler4. Force read-visible ADCTL.7 low on selected conversion; underlying ADC engine completes internally. Track actual COP writes and completed 55/AA pairs; assumed enabled watchdog expires at instruction boundary when interval from last feed (or synthetic entry clock0) reached. No independent factorial sweep of interval and IRQ enable. Fresh CPU/device on expiration, copy RAM0000..04FF and EEPROM window, actual FFFA vector, SP04FF/I=1; no IRQ acceptance during boot. This is conditional modeled reset, not electrical COP implementation or natural retention-marker reachability.

| conversion | first poll | expiration cycle no IRQ / with IRQ | accepted OC1 per ROM with arbitration | COP writes after stall |
|---|---|---|---:|---:|
|1|97E7|131075 /163840|43|0|
|2|9800|131072 /163845|43|0|
|3|983D|131733 /164772|43|0|
|4|9850|131734 /164773|43|0|

Both ROMs identical on these observed fields. First two have no feed after synthetic entry; last two last feed661 (no IRQ) or932 (IRQ). All 16 fail to complete sample before modeled expiry, then actual FFFA boot completes in12212 instructions to Main9280 with AAA5, SP04FF/I=0, heater80/80, retained cells70..7C. 344 accepted OC1; no instruction errors. Read at RAM0005 is zero, NOT the reset cause byte; do not infer cause04 from this read (actual cause register not separately asserted in this run). ADC code contains no local CCF timeout or COP feed in these loops. Physical enable/NOCOP, clock, brownout and peripheral reset semantics open. No claim real elapsed timeout guarantee.

## Remaining

40 selected new fixtures, 542 accepted OC1 total; no standalone runner saved for this slice, actual functions executed in session. Full natural long timeout remains (counter2208 without acceleration), native scheduled-family EMR blocked on exact ROM availability, physical validation and S01 reconciliation. No firmware/calibration/hardware/CI changes. Stock-first preserved.
