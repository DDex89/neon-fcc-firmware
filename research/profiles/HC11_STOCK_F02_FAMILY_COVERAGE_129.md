# HC11-129 — F02 family coverage and reuse boundaries

2026-12-06. Documentary review after HC11-128; common register preflight 356 researchDeltas. No new model or firmware execution.

## Evidence and accounting

Reviewed F01 rebuild verification (blob 9c185703080308000b5f55b836118b717392fa27) and F02 calibration comparison (286cec045e4c3b055863bb4aa8b913e9c6427a20; blob ea07c826b4de4312654c988f3a14f95205918d9f). The four-family build inventory is corroborated by neon-fcc-firmware README, docs/en/building.md and docs/en/code_bases.md.

| Family | Images | Within-family pairs | Changed annotated fields per pair |
|---|---:|---:|---:|
| B559 | 11 | 55 | 4–250 |
| B4F3 | 3 | 3 | 27–136 |
| B4CC | 2 | 1 | 138 |
| B4C2 | 1 | 0 | n/a |
| Total | 17 | 59 | |

Recomputed bookkeeping: 59 x 458 = 27022 historical within-family field-pair comparisons; three independent reference data spans x 11305 = 33915 bytes. Three selected cross-family comparisons total 1364 eligible field-pair comparisons (453+453+458). These are separate from the within-family count. All 17 choose 2 = 136 possible image pairs, of which 77 are cross-family. This combinatorial count is not a claim that every other pair lacks evidence or needs testing. No rerun of the original parser or independent fresh comparison of image bytes.

## Reuse boundaries

[Code-base documentation](https://github.com/DDex89/neon-fcc-firmware/blob/main/docs/en/code_bases.md) distinguishes shared program regions within each family from calibration data and describes ordinary feature and layout differences between families. [Build documentation](https://github.com/DDex89/neon-fcc-firmware/blob/main/docs/en/building.md) explains generated annotations and translations. Shared labels and program-region equivalence do not establish equivalent calibration, application or full device behavior. Use family-level evidence only within its documented scope. B559 has the broadest variant inventory and largest reported maximum field difference; differences include metadata and are not a functional defect count. B4C2 part identification remains a separate provenance item. Excluded edited/checksum-failing or other-generation images are not counted in the 17-image baseline.

Parallel FCC ADC joint-warmup entry reports 5664 aggregate checks and zero native coverage; retain its separate mathematical scope, without incorporating its weighted tuple totals into HC11. CPU16 work remains architecture-specific. Existing F02 ordinary functional qualification is OPEN; avoid a full pairwise retest matrix merely because pairs are combinatorially possible. Prioritize verified calibration and ordinary application requirements, and retain variant-specific evidence. F01 PASS scoped, G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No new functional assertions; historical 77 leaf paths / 513371415 assertions unchanged. No core, firmware, model, calibration, CI or hardware changes.
