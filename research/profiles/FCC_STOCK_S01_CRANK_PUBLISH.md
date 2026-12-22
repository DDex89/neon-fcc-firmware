# FCC Stock S01 F04 — selected crank publication execution

2026-12-04 · FCC-stock/S01/CRANK-PUBLISH-13. Preflight JSON registry blob e5539a6de26062da8f17105ac687e5d505ea7161; CRANK-SOURCE-12 reused. Prior 630 EEPROM-COMPETITION-11 fixtures not repeated.

## Identity and method
Actual existing JS HC11 machine core blob 3241b45cd916e8f2bf5071e557d1d1a8d2634ccc executed in session; restoreStock blob 82df010a2bdef0dec04d8921a27708e7f56d0393. Fetched Enhanced-255 blobs 992d67d6f33a66fef6a0727c5088f18ee46cb94a (5007033) and 66d49c86761ae0ad75c61a48c911023e74962fac (5269718), checked blob IDs and restored length 60928, using previously SHA256-qualified restore procedure. No fresh SHA256 in this execution. Both reconstructed images had identical selected 813A..81C4 bytes and CC86..CC94 calibration bytes (20 E0 6A 02 02 02 CD 16 12). Direct seeded entry 813A; synthetic EEPROM byte B61D; no peripheral timing, no IRQ injection. Stop before 81B4 diagnostic body or at 81C5. No actual EEPROM write or full caller execution.

Matrix per ROM: ten A inputs (0,22,23,24,80,100,158,159,160,182), four queue flags, three counter seeds (0,106,107), two throttle flags, two speed values, five clamped EEPROM deltas (-5,-4,0,4,5). Independent oracle floor(A*360/256), inclusive 32..224, counter <=106, idle, speed zero, free queue, absolute difference >4. Six grouped checks per case plus I-mask check at each 8182 publication.

| ROM | cases | checks | publish | increment only | other | diagnostic entry | masked | max E | mismatch |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|5007033|2400|14424|24|36|2340|960|24|135|0|
|5269718|2400|14424|24|36|2340|960|24|135|0|

4800 cases, 28848 checks, no mismatch. Diagnostic entry counts overlap other/no-publish counts. All 48 publication entries have I set. This is local selected suffix evidence, not proof of continuous reachability or complete DTC handling, IRQ behavior, hardware cycles or programming. No new defect.

[Saved CLI](https://github.com/DDex89/ECU-Test-Bench/blob/35579d2b235c6169a91c67e359fbfbeb831e9948/tools/probe_fcc_stock_s01_crank_publish.mjs) checks input and restored SHA256; standalone Node CLI not launched. Local Node present but GitHub DNS unavailable; in-session JS executed same run function on connector-fetched bytes. Remaining F04: upstream crank predecessor and continuous producer/IRQ lifetime, CCD/DRB publication, Link cadence, natural shutdown. F01–F03 separate; no firmware, calibration, XDF, CI or hardware changes.
