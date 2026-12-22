# FCC Stock S01 — continuous O2 heater progression

2026-12-04 · FCC-stock/S01/HEATER-NATURAL-06. Source pin df5bb8aa08ecf2f834db75961ed59ccb6db88100; central preflight 694618ca8aa281a741a95211385f0fbb216049cf. Reused previous stock restoration of same published Enhanced-255 inputs, independently hash-verified in SHUTDOWN-01, no fresh SHA calculation this session. 5007033 stock SHA256 12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6; 5269718 db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7. Separate EEPROM window excluded from ROM chunks. No firmware/calibration/CI/hardware changes.

## Method and stock-specific calibration

Adapted existing C4 natural runner (0aa5ad499ba03c0ed21b6502329c4df2e767aded) without duplicating C4 evidence counts. Existing machine and irqDevice, wordBus/clearWins, pendingVector arbitration, actual OC1 ISR and RTI. All 20 raw heater calibration bytes CC95..CCA8 match both stock images: A2 70 00 32 0A C8 08 98 1E 4D 4D 19 19 00 00 08 08 0A 0A E6. Entry 947B with synthetic caller SP04FD, enabled channel status90, battery and runtime FF, B5=1, key-off held; flags and admission seeded, not natural startup/producer trajectory. Explicit synthetic companion ACK at polling boundaries and read-side ADC values from existing fixture. No injected heater counter progression, external crank/cam/serial events, COP expiry, or EEPROM transactions. Exit at 97D2 before retained checksum/restart, disabled exits synthetic caller0300. Strict instruction execution; no FDIV override.

## Results

Five trajectories per ROM; exact matching observations on both, not assumed from source equality.

| Channels/mode | status0113/14 | exit PC | final count | E cycles | accepted OC1 | ADC conversions | COP pairs | max observed feed gap E |
|---|---|---|---:|---:|---:|---:|---:|---:|
|both pass|D4/D4|97D2|96|19614552|5040|16|1830|12048|
|up pass|D4/04|97D2|96|19614432|5040|16|1830|12018|
|down pass|04/D4|97D2|96|19614432|5040|16|1830|12018|
|neither enabled|00/00|0300|0|109|0|0|0|0|
|both baseline reject|94/94|97D2|51|10436116|2650|4|975|11815|

Both pass: 6304382 loop iterations incl IRQ entry; states0..5 at E0/100/10660/10412427/13087720/16351086. Sample counts51/64/80/96, 96 OC2 compares, cooling1, I=0, only expected counter FFFF->0 wrap. Single pass: 6304351 iterations, states0..5 at E0/98/10658/10412425/13087688/16351054, same sample counts and compares. Reject: 3356025 iterations, states0..3, sample51, 51 compares, cooling0, I=0. Disabled: 22 iterations, I=1 on return, no ADC or interrupts. All 10 complete expected selected trajectory. Totals 35540 accepted OC1,104 ADC conversions,12930 COP pairs, zero observed protected-state mismatch, early ADC reads or conversion aborts. Selected protection covers F4..F8,010C,ADCTL low7,mux and A/B/X/Y/CCR across sample-site IRQ return in 97D9..9890, not whole RAM or every ISR site. Minimum observed SP04F2. Maximum observed completed COP feed gap12048 E (6.024ms at2MHz), not worst-case or verified watchdog timeout. Natural dual-pass model 9.807276s, not measured physical heater time. Synthetic battery/O2 readings and ACK are not physical sensor model.

## Reproduction and residual

[Saved stock wrapper](../tools/probe_fcc_stock_s01_heater_natural.mjs), 59b10730a5f6aa906c1415f3f7fe8f6c65de06d5; two hash-checked restored inputs, expected result contracts, no generated BIN. Core executed in session, standalone Node CLI not independently launched. S01 remains OPEN: full heater shutdown-to-Main retained result, natural overall timeout (2208), stock rekey during ADC/Link and COP expiry model, physical device validation, native active-family EMR replay. C4 natural passing result separate; no claim firmware equivalence beyond selected trajectories. Stock-first preserved.
