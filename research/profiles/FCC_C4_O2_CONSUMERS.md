# FCC C4 O2 consumers — 2026-12-04

Research ID FCC-C4/5007033/O2-CONSUMERS-06. Preflight register MD b90ee455cfc40b1e5184aa36edd9faa4c2e03741, JSON a02cad0c2294bc9eecd99452f625b5d24151e9ba. FCC tree 87265698bda780e3912afed9cca78cbd8d540182. Complement to O2-FEEDBACK-01, O2-ADAPTIVE-IRQ-04 and O2-PHASE3-05; no duplicate signed-update or IRQ counts.

Existing CPU blob 3241b45cd916e8f2bf5071e557d1d1a8d2634ccc, fixture 3b6d458bcb719d64a33d398e96f8f989c1e6a24e. C3 blob f17b24f3143d2059c68738b288a9c0f76b04d8e5, old-byte-checked C4/DTC/sentinel/ISO-Y reconstruction and existing in-memory no-cave patch; checksum33. Prior composite SHA256 81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13 not freshly computed. [Regression runner](../tools/probe_fcc_c4_o2_consumers.mjs), commit 33984cc5dcf1d2a75ec860f31b572543612dfdb0; core executed in session, standalone CLI not independently launched. No new firmware patch or calibration changes.

## Full selected fuel modifier routine

Actual 76A1 through RTS, synthetic return1200, prior published 98/99=1357. BARO200, MAP word/low180 valid, invalid flag0, boost220, held198/A1, release196/A1, MAP or TPS fault masks80/20. 7 modes x3 throttle flag states (0,80,81) x2 off-throttle timer values x8 AF x6 BA =2016. Closed-loop bit seeded, no active crank waveform. 0474 composed from BA before FeedbackConsume; AF/BA retained in these fixtures. Actual guard DF00 and FF51/FF72 commit/discard executed.

| mode | cases | adaptive entry | AF entry | published new 98/99 | scratch F4/F5 range (raw decimal) |
|---|---:|---:|---:|---:|---|
|valid|288|192|288|288|185..511|
|invalid|288|0|0|0|329|
|boost|288|0|0|0|342|
|held|288|0|0|288|334|
|release|288|192|288|288|188..518|
|MAP fault|288|0|0|0|329|
|TPS fault|288|0|0|0|329|

All return SP04FF I=0. 1440 blocked consumer cases have trim-independent scratch result within each mode; 1152 discard old publication preserved, 864 commit. Held hysteresis may publish a new untrimmed vacuum modifier. Valid/release WOT bypasses adaptive entry; selected off-throttle gates remain intact. No physical injector or AFR claim.

## Late pressure publication

48 selected cases: invalid or positive MAP transition, at 77C4 (before guard),77C8,77E0,77EC (after guard), AF=BA 0/64/128, with/without dirty helper. Invalid flag transition always discards at FF51/FF72; late raw MAP change without producer dirty flag yields 9 commits, e.g. AF=BA64 yields new modifier416 rather than prior1357. **Not a proven native race**: raw injection omits producer CheckRegime. In 9 corresponding helper-composed tests actual DEDA instructions run separately on cloned CPU/RAM, resulting 0466 copied back to interrupted foreground fixture. Helper sets dirty bit20, all 9 discard old publication preserved. All 24 helper calls return SP04FF; not continuous IRQ or actual atomicity proof. At guard entry both variants discard. Need actual crank producer/call ordering and all intervening publication windows before concluding native reachability.

## Idle spark residual AF

Actual A833..A874 segment with initial base advance10, closed loop65.4=1,66.6=0,B7=0. 7 pressure modes x2 AIS states x256 AF=3584; 3072 additional matched valid reference executions for comparison not counted as new scenarios. Spark branch does not call DF00 and does not read MAP16/BARO validity/fault flags in this segment. ADO2CL=26, ADO2CH=-26, signed AF -25..25 admitted (51 of256). AIS.3 clear: 44 nonzero AF table results, signed raw increment -2..2; set:48 nonzero results,-4..4. Across seven modes 714 admitted,644 nonzero. Identical output to valid reference for each AF/AIS even when BARO invalid, boost, held or MAP/TPS fault forced. 120 separate negative controls with closed loop cleared,66.6 set, or B7 nonzero all zero 018D and retain base10. No calibration scaling or physical degrees claimed.

Potential uncovered consumer: stale AF can influence idle spark if invalid pressure and stock admission flags coexist. Stock Main computes spark before normal O2 processing, but full C4 continuous predecessor/lifetime and final spark composition not yet qualified. Do not classify as confirmed natural P0, do not apply patch without proving reachability and ABI/entry ownership.

Final matrix 5768 primary fixtures (2016+3584+48+120),23592 grouped assertions, zero final mismatch. Earlier exploratory segment calls omitted caller stack setup, and a helper assertion incorrectly read SP from runSlice return instead of state(); corrected fixture, reran final matrix, no ROM changes and exploratory counts excluded. No full continuous O2→fuel→spark main trajectory, no IRQ in final matrix, no hardware, CI, firmware/calibration/EEPROM changes. Both working-image P0 live-target defects remain. Next actual dirty producer interleaving, O2 force-open vs idle spark ordering, B8 wrap before read, natural negative heater/timeout and candidate integration. Stock-first work separate.
