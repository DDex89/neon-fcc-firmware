# FCC C4 O2 natural heater progression — 2026-12-04

Research ID FCC-C4/5007033/O2-NATURAL-03. Preflight registry MD eea802f0949ac914dda320965fe943921aa0d818, JSON 9db00163e3f37fbe57021f4342c5e19109d8e5dd. Complementary to O2-LINK-COP-02 and O2-HEATER-STATES-01. Stock-first S01 work remains separate; EEPROM deferred.

## Exact scope
Existing CPU and timed device cores executed in session on C3 plus 22 C4 and 3 DTC checked patch tuples, then sentinel and ISO-Y overlays, checksum 33. Prior composite SHA256 81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13 not independently rehashed this run. Existing source blobs as in O2-LINK-COP-02. Entry 947B, SP04FD, synthetic caller and both heater status90, battery/time FF, key off held. Synthetic read-side ADC values and explicit companion ACK at polling boundaries match prior passing heater fixture. clearWins/wordBus timer model, pendingVector arbitration, actual OC1 ISR/RTI. No artificial write to heater count010A/B, no external CKP/CMP/serial events or COP reset injection. Stop at 97D2 before final save/RESET, not full shutdown-to-Main. Regression wrapper saved in commit 0aa5ad499ba03c0ed21b6502329c4df2e767aded; requires prior exact SHA, standalone CLI not independently launched.

## Results
6304382 loop iterations (instructions and IRQ entry dispatches), 19614552 E cycles, 5040 accepted OC1, 96 OC2 compare events, 97 visits to 9543. Counter sequence at visits FFFF -> 0 -> ... -> 95; only recorded non-integer-increment transition is expected 16-bit wrap FFFF->0, then exit count96. No counter compression. State 0/1/2/3/4/5 entered at E 0/100/10660/10412427/13087720/16351086. Four sample calls:

| state | count | E-cycle |
|---|---:|---:|
|3|51|10412433|
|3|64|13063752|
|4|80|16327268|
|5|96|19590637|

Exit 97D2, status D4/D4, state byte35, cooling count1, I=0. Minimum observed SP04F2. 16 conversions, zero early reads and aborts, zero observed register or protected F4..F8/010C/ADCTL low7/mux changes across accepted IRQ at selected sample PC range 97D9..9890. Not an exhaustive whole-RAM or all-IRQ-site assertion. 1830 observed completed COP pairs, max gap12048 E including entry-to-first feed, tail11491 E; at 2 MHz 6.024 ms maximum observed, not worst case. COP modeled expiry not injected here; see O2-LINK-COP-02. Model time 9.807276 s, not measured heater thermal time.

## Remaining
This closes one natural successful dual-channel state trajectory, not all channels/failures or natural timeout (count2208). Retain previously compressed boundary tests without adding their counts. Full natural shutdown/rekey/retained trajectory, single-channel and negative controls, hardware ADC/Link/COP remain open. Next accepted TIC1/OC1 adaptive timer/readback and MAP/BARO guard with separate in-memory no-cave candidate; both working-image P0 defects remain open. No ROM, calibration, CI, hardware or EEPROM changes.
