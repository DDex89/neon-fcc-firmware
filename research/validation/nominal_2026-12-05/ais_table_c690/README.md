# FCC TABLEc690 — AIS off-idle speed/RPM map
2026-12-05. Static source and mathematical reference evidence. Preflight unified registry 292 deltas; follow-up to [byte-span attribution](../adc_consumer_bytes/README.md). FCC snapshot 69cebe5d65e113567a6f4571d387de5dc44c3cce.

## Semantic ownership
The direct source reference in CalculateAISPosition3 identifies TABLEc690 as the unsigned two-coordinate base AIS position map used from AisState12_ThrottleOpen and AisState4_ThrottleOpen. Vehicle speed is transformed by MPHPOS and engine speed by RPMPOS before lookup. The result is then compared against the coolant-temperature and throttle-derived position candidates. Thus it is not the barometric correction BARAIS. The same nominal selection and lookup sequence was found in each of the four code families, one direct symbolic reference per inspected idle-speed source.

| Family | Source path | Blob |
|---|---|---|
| B4CC | src/code/10_idle_speed.asm | 8e60953bac69c94ec01845ea09db1fbdee5f1084 |
| B4C2 | src_b4c2/code/10_idle_speed.asm | e957c84744bc5ec76443b58928f6b961892d4972 |
| B4F3 | src_b4f3/code/10_idle_speed.asm | 38c58eda51e30b375f68a81fdf7673f5784c7fe7 |
| B559 | src_b559/code/10_idle_speed.asm | cd525608f7dda836c5d22de57d05dc85a70f9a37 |

## Calibration reuse
All 17 declarations returned by the scoped source search were fetched from the pinned revision and checked as 28-byte maps: header 5,5,0 and 25 unsigned cells. Eight distinct byte-identical groups:
- 5269718
- 5007033
- 4874162
- 4874159
- 5269738, 4874165, 4874158, 4874156, 5269712 (constant map)
- 5269709, 4874154, 4874157, 4874155, 5269646
- 4874161, 4874160
- 5013113

These are exact map identity groups only, not claims of identical upstream axis curves or complete AIS behavior. No blanket claim of repository-wide search completeness.

## Ideal reference
For 5007033 and 5269718, the previously reported 12 changed bytes are 12 of 25 data cells. Raw cell ranges respectively 5–48 and 5–18. In-session JavaScript compared two bilinear formulations over all 256x256 normalized coordinate pairs for both maps using equal intervals spanning 0–255. 131072 formula comparisons, maximum numerical discrepancy 1.4210854715202004e-14, zero above 1e-9. Between maps 48960/65536 modeled pairs differ, maximum absolute ideal delta 31 raw units. This is a reference on transformed coordinates only, not a complete speed/RPM-to-actuator prediction, measured valve displacement or native fixed-point verification. No standalone runner preserved.

Disposition: static semantic ownership CLOSED for this map; geometry and ideal reference completed for the two selected variants. Actual fixed-point arithmetic, axis composition, physical AIS behavior and S01 OPEN. Original source, firmware, calibrations, model, CI and hardware unchanged. No native execution count added.
