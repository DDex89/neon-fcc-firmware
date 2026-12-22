# FCC Stock S01 — uncompressed heater timeout prefix and reconciliation

2026-12-04 · FCC-stock/S01/HEATER-TIMEOUT-09. Source pin 9412355c05634fd8aa646274122a0a8f168efa4c; central preflight fab3d29663be7e1623955cedb95ac7a6c03d0765. Both B4CC stock images 5007033/5269718 reconstructed with the same previously SHA256-verified inputs and restoreStock; no fresh full hash here. Existing HC11 machine/irqDevice, explicit synthetic sensor/Link values, clearWins/wordBus, actual OC1 arbitration. No new firmware, calibration, CI or hardware changes.

## Full run attempt and confirmed prefix

Attempted an uncompressed dual-channel heat-timeout trajectory on 5007033 with 160000000-step budget; execution environment terminated the tool for timeout before returning results. No completed count/cycles from that attempt credited. Then ran both images separately with 10000000-step limits, no counter injection or compression, entry947B with synthetic caller, channels90/90, battery/runtime FF, key-off held. Same natural fixture as HEATER-NATURAL-06, except loaded raw samples in state3 held at50 (unloaded40) so neither channel reaches heating delta. Synthetic admission/ADC/ACK, not a physical thermal model.

| Measured field | 5007033 | 5269718 |
|---|---:|---:|
|loop iterations including IRQ entry|10000000|10000000|
|E cycles|31118665|31118665|
|PC at step budget|977D|977D|
|OC2 compare events|152|152|
|9543 visits|153|153|
|last observed pre-increment count|151|151|
|accepted OC1|8036|8036|
|ADC conversions|28|28|
|completed COP pairs|2902|2902|
|max observed COP gap E|11815|11815|
|min SP|04F2|04F2|
|observed protected-state mismatch/ADC early/abort|0/0/0|0/0/0|

Both reach states0,1,2,3, remain in state3 at budget, sample counts51,64,80,96,112,128,144. Only recorded count discontinuity FFFF->0 expected. No emulator exception. No final exit. 152 compares out of target2208; about 6.88% of count, not a progress prediction or complete timeout qualification. 15.5593325 seconds modeled at 2MHz. Two bounded prefixes, not two successful full timeout cases. Prior 48 compressed HEATER-RETENTION-07 cases already establish final branch and retained statuses, not rerun or recounted here.

Source: count compared to CC9B=0898 (2200 decimal) in state3, after sample cadence every16 counts, hence first qualifying timeout check2208. With neither heated flag set, branch L969B->97D2 without completed bit. General bound CC99=0AC8 (2760) separate; do not conflate. Cooling sample bound CC9D=30 and previous compressed cooling timeout count560. No complete natural cooling timeout measured here.

[Hash-gated long-run wrapper](../tools/probe_fcc_stock_s01_heater_timeout.mjs), commit b12b54372e32e24e3e33f65f54f4002616ba07f5, --prefix checks observed trace exactly; default runs heat/cool modes to completion with 160M budget each. Full final assertions derived from source and existing compressed outcomes, not yet verified by uncompressed run. Actual prefix core executed in session, standalone Node CLI not independently launched. No generated BIN. The prior full attempt timed out; this is an execution-capacity blocker, not evidence of firmware failure.

## S01 reconciliation — FCC stock only

Use evidence IDs below as canonical, do not sum heterogeneous assertions or repeat Enhanced cases. Existing baseline source analysis in FCC reset-retention-audit and common S01-STOCK-RECONCILIATION records remains applicable within scope.

| Subsystem | Evidence ID suffix | Selected B4CC status | Remaining boundary |
|---|---|---|---|
|reset / ordinary key-off / retained RAM|SHUTDOWN-01|24 whole selected paths, 192 predicates; ordinary shutdown and warm/cold|physical brownout/hold, all reset timing and causes|
|EEPROM writer|EEPROM-02|212992 success, 96 failure,144 cut/reset fixtures; exact separate synthetic erase/program|real programming voltage/time/endurance and power-loss behavior|
|multi-byte / EMR continuation|EMR-03|254 fixtures; partial marker, conditional TIC2 conflict documented|native scheduled-family reachability|
|DTC / writer / shutdown|DTC-SHUTDOWN-04|60 composed and12 whole selected Main paths; long retry conditional on no competing producers|natural extreme slot occupancy, real elapsed bounds|
|EMR damaged ring|EMR-RECOVERY-05|22538 scan +832 next-write fixtures; wrong count and non-atomicity characterized|native scheduled-family EMR, not hardware fault probability|
|heater natural positive/initial reject|HEATER-NATURAL-06|10 continuous selected trajectories|physical thermal and natural admission|
|heater retained lifecycle|HEATER-RETENTION-07|4 uncompressed full FB30->Main, 48 compressed status/timeouts|uncompressed long timeout|
|ADC/Link/COP|HEATER-LINK-COP-08|24 rekey and16 conditional COP-vector recovery|actual watchdog enable/expiry/reset, physical Link/ADC|
|heater max timeout|HEATER-TIMEOUT-09|two matched 10M-step prefixes, no complete long run|local uncompressed runner full pass|

S01 FCC status: selected B4CC program paths substantially characterized; **OPEN, not closed**. Native B559/B4F3/B4C2 exact binaries remain unbuilt/unretrieved in this environment; 15 expected hashes and routine addresses recorded in EMR-RECOVERY-05. No inference of B4CC dynamic coverage for other families. Existing SBEC3 parallel S01 status remains independently owned; do not globally change stock-first active stage or declare S01 complete. Recommended next executable work: obtain/build three exact representative active-family images and run EMR/RESET/Shutdown native regression, or run the saved long heater test on local runtime with no new CI. When blocked on these prerequisites, prepare independent S02 source/evidence inventory without changing order, awaiting S01 reconciliation. Enhanced/ReCore and dedicated Test-Bench development stay deferred; no changes to experimental work. Physical tests are separate gates.
