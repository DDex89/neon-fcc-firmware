# FCC Stock S01 F04 — selected crank predecessor execution

2026-12-04 · FCC-stock/S01/CRANK-PREDECESSOR-14. Preflight JSON registry blob 4e1780a860a7804e4eb41be5baa5ebb1818fd308. CRANK-PUBLISH-13 (4800 suffix cases) and CRANK-SOURCE-12 reused, not repeated; concurrent C4 resource/reclaim and 854 selector work kept separate.

## Identity and scope
Existing HC11 machine core 3241b45cd916e8f2bf5071e557d1d1a8d2634ccc, restoreStock 82df010a2bdef0dec04d8921a27708e7f56d0393. Fetched Enhanced-255 blobs 992d67d6f33a66fef6a0727c5088f18ee46cb94a (5007033), 66d49c86761ae0ad75c61a48c911023e74962fac (5269718), checked connector blob IDs and reconstructed length 60928; no fresh SHA256. Seeded entry 8059, stop before 81B4 diagnostic body or at 81D6. No IRQ injection, timed peripheral, physical EEPROM write, whole Main or full caller proof.

17 single-factor gates per ROM including baseline, pulse seen, RPM/speed/WOT/stability/temperature/time/fault gates, arm and wait. 864 additional selected divider contexts: 9 measurement words (0,16,32,64,128,192,255,256,2048), 4 periods (0,2048,8192,16384), 4 queue flags, 3 EEPROM bytes (0,80,255), 2 counter seeds (106,107). Oracle uses 16-bit shifted dividend, integer quotient for defined FDIV, subsequent arithmetic and queue/counter expectations. Exploratory run encountered known FDIV indeterminate exceptions; repeated only this new matrix with explicit blocker classification and complete unexpected mismatch count. No earlier suffix matrix rerun; count final matrix once.

| ROM | attempted | completed | checks | publications | computed path | diagnostic entry | divide zero blocked | overflow blocked | max completed E | unexpected |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
|5007033|881|521|4219|51|457|221|216|144|427|0|
|5269718|881|521|4219|51|457|221|216|144|427|0|

Completed path distribution per ROM: 457 compute, 48 divide-result reject (defined quotient high > B6), 12 reject, 1 pulse, 1 arm, 2 wait. 51 I-masked publication entries per ROM. 1042 completed / 8438 checks; 720 model-blocked attempts at 8131 (432 zero divisor, 288 fractional overflow), not passes or firmware defects. Diagnostic entry is a subset of compute paths, not diagnostic execution. 427 E selected completed path, not WCET. Seeded input consistency and native cadence not established.

[Saved SHA-gated CLI](https://github.com/DDex89/ECU-Test-Bench/blob/61878368316f5a1c0ff9d4273d4fe8369ffed1a5/tools/probe_fcc_stock_s01_crank_predecessor.mjs). Same function executed in-session, standalone CLI not launched. Next F04: upstream caller and measurement producers, prove actual FDIV operand domains rather than change core to suppress blockers; CCD/DRB and Link cadence, natural shutdown remain open. F01–F03 separate. No firmware/calibration/XDF/CI/hardware changes or new confirmed defect.
