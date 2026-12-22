# FCC nominal heat-soak, warmup and starting calibration references
2026-12-06. Static source-derived mathematical reference, not native execution. Registry preflight 320 entries. Follow-up to [coordinate composition](../adc_consumer_coldload_coordinates/README.md) and [factor composition](../adc_consumer_factor_composition/README.md). FCC snapshot 69cebe5d65e113567a6f4571d387de5dc44c3cce; calibration blobs 5350e098bdc446bac4be744a656431bd654d4e51 and e57ec8e4e7d16e15c44d218b1077f9995866ba1a; [fuel modifier source](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/src/code/19_fuel_modifiers.asm), blob 9fddf3a2ee241ca620f9ef8c274b67dfbf5d71af.

## Heat soak
RUNTMP and RUNLMT match between variants. Source uses EngineRunningTimeBeforeStall as curve coordinate; retain that variable name rather than treating the approximate calibration label as a verified physical duration. Model: unchanged coolant if already at or above limit; otherwise add nonnegative curve increment capped at the limit. Compare conditional cap against bounded increment for all 65536 pairs per variant. Both variants: limit 160 raw, maximum increment 67 raw, 40800 changed outputs, 24736 unchanged, 16670 cases reaching the cap from below (subset of changed). 131072 formula comparisons, zero mismatches. Entire modeled transfer is identical across variants. Producer timing and measured thermal response unqualified.

## Warmup base factor
Source combines cold-load and after-start contributions and applies BAROCP; both variants have BAROCP constant raw 128. Within the map-cell value envelopes, the two equal halves recombine exactly, before adding the unit baseline. Compare the documented staged expression to the simplified sum over all integer cold-load and after-start values bounded by the actual map cells. These are independent abstract values, not physically reachable state counts.

| Variant | Cold-load cell max | After-start cell max | Combined modeled factor upper bound (raw) | Formula comparisons |
|---|---:|---:|---:|---:|
| 5007033 | 54 | 255 | 982 | 14080 |
| 5269718 | 46 | 253 | 946 | 11938 |

26018 comparisons, zero differences. No claim of attainable joint maxima or complete SumOfFuelModifiers qualification.

## Additional starting reference curves
Extracted source calibration point-slope curves and evaluated the previously established integer reference at 256 input values per variant. Distinguish this from actual starting pulse-width qualification.

| Name | 5007033 raw range | 5269718 raw range | Different paired inputs / 256 | Max raw delta |
|---|---:|---:|---:|---:|
| RUNTMP | 0–67 | 0–67 | 0 | 0 |
| STFTM2 | 255–255 | 255–255 | 0 | 0 |
| STFLID | 179–255 | 205–255 | 218 | 26 |
| STFLOI | 179–255 | 205–255 | 218 | 26 |
| SFDCAY | 2–7 | 2–2 | 199 | 5 |
| STRTFL | 28–116 | 28–121 | 142 | 11 |

STFLID and STFLOI modeled curves match within each variant. STRLMT differs: 105 versus 106 raw. RUNTMP and STRTFL are repeated reference curves, not new unique coverage. The other four names add 2048 modeled reference values (1024 paired comparisons), separate from the 157090 new formula-equivalence comparisons above. Cumulative formula comparisons 68855202. In-session JavaScript only, no standalone runner preserved.

Disposition: heat-soak transfer and bounded warmup base-factor mathematical reference complete for two variants; four additional starting curves evaluated. Native target comparison, producer timing, full running and starting pulse composition, physical qualification and S01 OPEN. No original source, calibration, model, CI, hardware or firmware modifications.
