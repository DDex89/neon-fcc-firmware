# FCC C4 O2 Link/rekey and conditional COP reset — 2026-12-04

Research ID FCC-C4/5007033/O2-LINK-COP-02. Preflight registry blob 1bd12cf8804c2bedeb2ed6201a45931b74c2fe0b; bench tree 792e26c24266187b414aa83935450e049a75421a; FCC tree 9f8f8b8f2f490ca5034790ec36bafc52b7be4041. Owner explicitly requested this complementary O2 slice; Stock-first S01 work remains separately owned. EEPROM deferred for this slice.

## Identity and execution
Fetched C3 blob f17b24f3143d2059c68738b288a9c0f76b04d8e5 (60928 bytes), applied 22 C4 and 3 DTC old-byte-checked patch tuples, then existing sentinel and ISO-Y overlays, checksum 33 hex. Previously verified composite SHA256 81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13; no fresh SHA256. Existing CPU blob 3241b45cd916e8f2bf5071e557d1d1a8d2634ccc, timed device blob 1dbe5c5ee7c8571aa7a4afafcc1cf5f8ee39d0e8, fixture 3b6d458bcb719d64a33d398e96f8f989c1e6a24e. Actual JS cores executed in session with clearWins/wordBus. No separate new runner saved or standalone CLI launched. No firmware/calibration/CI/hardware changes.

## COP conditional expiry and reset
Direct sample entry 97D9; synthetic caller, qualified flags 84/84, retained marker AAA5 and cells 70..7C. CCF read stuck low on one of four ADCTL conversions; ADC completes internally. COP watchdog assumed enabled, CR01; synthetic last successful feed at cycle 0, subsequent 55/AA pair updates timestamp. Instruction-boundary expiration at 131072 E without IRQ acceptance, 163840 E with timer arbitration. These are paired extreme fixtures, not independent full factorial. On expiry copy RAM 0000..04FF to fresh CPU/device, enter actual FFFA vector at SP04FF/I=1, execute to first 9280; no IRQ acceptance during boot. Peripheral reset is synthetic, not physical electrical or cycle-exact hardware reset.
 
| conversion | expiry E no IRQ | expiry E with IRQ | accepted OC1 | post-stall COP writes |
|---|---:|---:|---:|---:|
|1|131075|163840|43|0|
|2|131072|163845|43|0|
|3|131733|164772|43|0|
|4|131734|164773|43|0|

8/8 reached Main in 12202 boot instructions, cause byte 04, SP04FF I=0, cells retained, heater statuses 80/80. No instruction errors. First two conversions have no feed since synthetic entry; third/fourth one feed before stall. This adds modeled reset and native vector execution to O2-OC1-ADC-01, does not duplicate its original stall count as new evidence. CONFIG.NOCOP, physical clock/power/heartbeat and actual peripheral reset semantics remain unqualified.

## Qualified shutdown rekey with Link responses
Entry FB30, both channels enabled, battery/time FF, adaptive 70..7C. Seed count50 at second 9543 entry; no natural duration claim. Rekey drops IO0400.6 during selected ADC/Link wait. ACK explicitly supplied at existing polling boundaries; stuck-high holds F0.3 after set request, no physical serial transport. Timer arbitration allowed until FB8B, no accepted IRQ during boot. Record COP pair intervals relative to synthetic entry, not independently inject expiration here. Protect scratch F4..F8,010C, ADCTL low7, mux and registers across accepted IRQ in direct sample address range.

| Link | rekey PC | IRQ enabled | accepted OC1 | visits 9512/981B/9862 | E to Main | min SP |
|---|---|---|---:|---|---:|---|
|ACK|97E7|yes|0|1/1/1|618494|04F4|
|no ACK|981B|yes|67|15/15/1|902136|04EF|
|stuck high|9862|yes|32|1/1/15|764926|04EB|
|stuck high|9862|no|0|1/1/15|751610|04F4|

4/4 reached Main SP04FF I=0, retained cells 70..7C, independent sum=2183, 11 ADC conversions, zero early reads/aborts, zero observed protected-state mismatches in selected sample interleavings. 99 accepted OC1 total. ACK path accepted zero despite enabled arbitration; not an accepted-IRQ coverage claim. Link stuck-high clear-load loop 15 visits (14 body attempts plus terminal check); no infinite wait in this fixture. Max observed completed-feed gap 24934 E (~12.467 ms at 2MHz), conditional on supplied fixture; not a worst-case or independent COP expiry test. Rekey completes current sample before qualified exit. Full natural counter duration, all state/channel/rekey/IRQ boundary combinations and physical transport still open.

## Reconciliation
O2-NO-CAVE-04 already includes corrected composite selected fixtures (22400) and C3 ABI/TOF tests. No duplicate numerical matrix. C4 stack/DTC/sentinel/ISO-Y patch windows do not overwrite the proposed 4D06..4D1C, 4C44 and 4C65 corrections; checksum byte FF50 must be recomputed. This is placement compatibility only, not whole-path qualification. Both original working-image P0 live-target defects remain uncorrected; separate candidate integration, accepted TIC1/OC1 near adaptive timer/readback, dynamic pressure guard and full fuel/spark consumers remain open. No firmware/calibration or EEPROM changes. Stock-first sequencing preserved for other agents.
