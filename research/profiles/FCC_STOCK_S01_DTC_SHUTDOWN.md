# FCC Stock S01 — DTC aging, EEPROM and actual key-off lifecycle

2026-12-04 · FCC-stock/S01/DTC-SHUTDOWN-04 · FCC source pin 9f8f8b8f2f490ca5034790ec36bafc52b7be4041, central preflight 792e26c24266187b414aa83935450e049a75421a. Independent FCC slice; SBEC3 05269854 stock evidence preserved. Same fetched inputs and restoreStock as SHUTDOWN-01, previously independently verified exact stock B4CC hashes (5007033 12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6; 5269718 db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7). No fresh full SHA calculation this session. No executable changes, CI, hardware or Enhanced investigation.

## Selected sequential composition: 60 fixtures

Stock actual instructions 69AF (writer), FB10 (shutdown admission until FB30 or RTS), 5DF0 (DTC age), F88C (actual main counter update) in source order. Both images: slot IDs2/3, both counts0/1/2/10/255, initial B2=0/1/255, continuation0/1. Pending B680 FF->00, persistent program failure, initial countdown2, stopped71.7, key-off read overlay, no other producers or interrupts. Synthetic EEPROM latch and enable, no byte change. Actual MainCounter increment rather than external modulo counter. Stop at FB30 (do not count as completed shutdown). 30 paired traces identical across ROMs. All mature DTC63, abandon failed byte, reach FB30. No assumption of normal reachability of count0 occupied slot, or elapsed time.

| Initial slot count (B2=0) | first free pass | DTC63 and pending clear | FB30 continuation=0 | FB30 continuation=1 | enables |
|---:|---:|---:|---:|---:|---:|
|0|65281|65303|65303|65305|32651|
|1|1|23|23|25|11|
|2|257|279|279|281|139|
|10|2305|2327|2327|2329|1163|
|255|65025|65047|65047|65049|32523|

Maximum observed FB30=65560 for count0/B2=1/continuation=1, 32778 enables. Count0 decrements to FF. If continuation remains after failure, FB30 occurs two selected passes later with 72.1 still set; no producer called in this composition. No unconditional bound in actual Main if competing faults replenish slots. No claim of physical wear or duration. This extends older Enhanced-only DTC-EEPROM-LIFECYCLE-01 with actual stock shutdown admission and counter increment.

## Whole Main and ordinary shutdown/rekey: 12 fixtures

Both exact stock B4CC images; actual cold FFFE vector, fixed ADC fixture and instruction-count TCNT, no IRQ or FDIV override. EEPROM mapped as mutable separate window, dump bytes seeded; program AND / erase FF on enable, persistent failure as configured. At third actual 9280 Main entry set key-off, B2=0, countdown2, clear selected slot/fault bits, and seed one request. Cases success/empty/occupied/preflag: B680 FF->00, fail except success; occupied sets IDs2/3,count1 each; preflag sets59.2. Marker/invalidate failure seeds F8DD request6B mask04/08 and B616/B617/B613=FF FF 03 or 4A B5 03, refuses B616 only; no manually called EMR. Actual full Main and subloop scheduler, actual FB30/ROM checksum/retained checksum/final IO/FBB6, then external key-on after30 wait iterations and real software reset to first Main. Initial counter/queue/fault state deliberately seeded, not natural producer reachability.

| Case | Main entry ordinal at FB30 | EEPROM enables | DTC63 at FB30 and reboot | persisted target |
|---|---:|---:|---|---|
|success|5|1|no|B680=00|
|persistent empty|25|11|yes|B680=FF|
|occupied count1|25|11|yes|B680=FF|
|preflag|5|1|no|B680=FF|
|marker first byte fails|33|13|yes|B616/17/13=FF B5 00|
|invalidate first byte fails|31|13|yes|B616/17/13=4A EE 03|

12/12 reach rekey Main, no emulator error, all saved RAM sums match independent sums, warm marker AAA5, SP04FF, queue bits0/1 and CF/D0 cleared, PPROG0 at FB30. Actual DTC63 bit13C.1 survives warm reset in eight cases (four failure modes per ROM); no new code63 in preflag case. Occupied slots released by first pass with B2=0, confirmed by next Main. RAM sums 5007033 2958(success/preflag) or3011(DTC); 5269718 2832 or2886. Same EEPROM outcomes and pass counts, not necessarily equal all RAM. This demonstrates ordinary shutdown with persistent failures, not hardware power hold or qualified heater. Long-duration composition above was not executed through full Main.

## Correction and residual S01

Prior EMR-03 report corrected actual TIC2 vector target FFEC->AFFA (decimal45050), not BFFA; correction commit 26395c55b37cc699b734933e88f2d6c5ba93927b, no change to witness or classification. Both tests here actually executed in session; no new standalone runner saved. S01 remains open: torn-ring recovery and active-family native EMR replay, qualified stock heater shutdown, reset cause/device timing and physical persistence. Do not promote selected failure tests to proof of all possible diagnostics/IRQ. No firmware/calibration/CI/hardware changes.
