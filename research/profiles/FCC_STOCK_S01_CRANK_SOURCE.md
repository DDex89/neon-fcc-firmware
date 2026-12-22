# FCC Stock S01 F04 — crank producer source comparison

2026-12-04 · FCC-stock/S01/CRANK-SOURCE-12 · static evidence only. Reuses EEPROM-COMPETITION-11; no rerun of 630 fixtures.

Compared lines 1117–1304 (inclusive) of four 20_crank_cam_fuel.asm files, starting CODE8059_MM and extending 34 lines after L8182. Strip semicolon comments, trim, collapse whitespace and discard empty lines. All four yielded 181 identical normalized nonempty lines (724 total, zero differences). Source blobs:

- B4CC `a4f77b3ea1144fc0422951f88042b59d3d9d8305`
- B4C2 `06c2f152b6bc4eec089d8f9f18aaf83fa5ef30f0`
- B4F3 `69ed6735ac15e730bc6c70df95a0c371665b8992`
- B559 `67829c848ce074e88fd3d65bfb29ca2a65114019`

Direct source shows selected L8182 publication follows SEI and pending-bit check, with CLI after publication, unlike selected CCD/DRB windows documented in EEPROM-COMPETITION-11. This establishes a local source distinction only, not complete IRQ or runtime reachability. Shared symbolic RAM address $0477 confirmed in four ram.inc files. Calibration operands/values, actual caller cadence and native continuous execution are not qualified by this comparison.

Next: reconcile existing CCD/DRB source and dynamic evidence before testing new publication-window reachability. F04 remains open. F01–F03 and parallel Enhanced/SBEC3 lanes unchanged. No new execution, defect count, firmware, calibration, XDF, CI or hardware changes.
