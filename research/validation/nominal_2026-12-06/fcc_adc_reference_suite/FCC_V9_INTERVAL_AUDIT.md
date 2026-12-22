# FCC V9 — recorded MAIN interval occupancy audit (Group07)

2026-12-16. **RETROSPECTIVE_PARTITION_PASS; regression 12/12 PASS.** Historical FCC nominal model observation export, separate from SBEC3. Owner group02 retains functional qualification. No new ECU/model execution, no new unique coverage. Bench inspection 6524c4f67acf042c9469b98c63e03ebb6ac6ec51.

Primary archive originals/fcc_s01_native_v9_20261207_113215.zip, SHA-256 85bfa9672d7435d1be1307926cf2fbe201a043d3498f5fb39704f0af14b4cedd. Actual mounted ZIP read locally in Python, CRC PASS, archive digest pinned, results.json SHA-256 802529f2e3c368717c0e85cdf7e77ea364bcd69a55a0091d1b27fc5efa5dddc8. Source revision reported 677cfc6fd3cdcd6f2d5881db71835e096e718ab1. Read observer-v9.mjs and runner-v9.mjs as text, not executed. The observer records sensor snapshots at the selected MAIN entry with empty interrupt stack; RPM snapshots additionally gated by wave.begin, loopCycles records differences after that boundary. Export does not prove retirement or completed foreground iterations. Prior V5/V9/V10 and group07 recovery REVIEW reused without recount.

Each part has 312 sensor snapshots, 309 RPM snapshots matching the exact last 309 sensor clocks, and 308 loop intervals matching adjacent RPM differences. Partition completed ADC group observation clocks, abort clocks and phase dispatch observation clocks into half-open intervals [left,right) between successive MAIN snapshots, retaining before-first and at/after-last records. No boundary ties in either actual row. All phase labels match expected and reference is true; repeated historical observation, not new phase coverage.

| Part (original label) | MAIN intervals | ADC before / inside / after | Aborts inside | Phase before / inside / after |
|---|---:|---|---:|---|
|5007033|311|8 / 3860 / 12|7|0 / 380 / 1|
|5269718|311|8 / 3865 / 5|11|0 / 381 / 0|

One interval in 5007033 (ordinal264, clocks5824468 to5825178) is only 710 model cycles and contains one observed ADC completion, no abort or phase dispatch. All other 621 intervals across both profiles contain 9–15 completions. Shortest 5269718 interval 17669 cycles, nine completions. These are observed counts and clocks, not a guaranteed loop period, independent acquisition-to-consumer identity, anomaly diagnosis or physical deadline. The observer records entry snapshots, not instruction retirement history. No evidence identifies a cause for the short interval; preserve rather than discard it. The <9 threshold merely describes the outlier, not a fault threshold.

## Reproduce from this directory
```
python audit_fcc_v9.py originals/fcc_s01_native_v9_20261207_113215.zip
python test_fcc_v9.py originals/fcc_s01_native_v9_20261207_113215.zip
```
Executed on actual mounted archive, Python standard library only. Initial UTF-8-only JSON decoding failed because results.json is UTF-16; corrected to json.loads(bytes) and reran successfully. Regression includes synthetic half-open boundary ties, reordered/missing records, changed durations and labels, altered temporary ZIP, preservation of scope and exact repeated result. Negative mutations only in memory or disposable temporary copy. Results and source published with identical Git blobs. Original archive untouched. No archived runner or model executed.

Lifecycle and physical qualification remain false, S01 OPEN. Group03 and group05 HEADs unchanged at inspection (41076aa1abf737339d49bcb5e78d49bd5d54b8df and 695cd15631ad7a252e3e1252c38cada8da057434). No other branch, calibration, firmware, CI, common emulator, hardware or registry changes.
