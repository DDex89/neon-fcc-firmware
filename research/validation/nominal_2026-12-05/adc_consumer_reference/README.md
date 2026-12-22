# FCC stock ADC compensation — ideal one-dimensional reference curves
2026-12-05. Independent mathematical reference only; no native firmware execution. Follow-up to [byte-span reconciliation](../adc_consumer_bytes/README.md). Source FCC snapshot 69cebe5d65e113567a6f4571d387de5dc44c3cce, 5007033 calibration blob 5350e098bdc446bac4be744a656431bd654d4e51 and 5269718 blob e57ec8e4e7d16e15c44d218b1077f9995866ba1a.
 
Preflight: registry contained 288 research deltas; prior SENSOR-CATALOG-RECON-20261205 is the original independent 11/19 documentary selection (see [report](../sensor_consumer_catalog/README.md)). The 13/19 catalogue grouping and 12/19 named-span comparison used a distinct selection. BENCH-VBAT-ESTIMATOR-20261205 qualifies an independent synthetic aggregation model, not the stock curves. No historical assertions added.

Method: extract the explicitly annotated one-dimensional knot lists from both calibration sources, using the declared number of breakpoints and ignoring padding. Validate integer knot coordinates and strictly ascending x. In-session JavaScript evaluated ideal piecewise-linear interpolation on all 256 integer raw input values, holding the first and last knot values outside their range. Two formulations compared: interpolation within the bracketing interval versus sum of clipped segment contributions. No use of encoded slopes, target integer rounding, execution timing, or physical sensor transfer. Clamp is an explicit reference-model convention rather than an independently verified firmware behavior.

| Table | Knot count 5007033/5269718 | Inputs with different ideal outputs / 256 | Maximum absolute delta, raw output units |
|---|---:|---:|---:|
| STFBAR | 2/2 | 0 | 0 |
| STFTMP | 2/2 | 0 | 0 |
| STRTFL | 10/10 | 144 | 11 |
| EPPMUL | 3/3 | 245 | 69.3 |
| BATOFF | 5/5 | 256 | 19 |
| MAPFAC | 4/4 | 0 | 0 |
| BAROCP | 1/1 | 0 | 0 |
| BARENR | 4/4 | 244 | 10.090909 |
| BARMAP | 4/4 | 48 | 51 |
| BARRPM | 1/1 | 0 | 0 |
| AIRTMP | 5/5 | 255 | 22 |
| AIRMAP | 3/1 | 227 | 89 |
| AIRRPM | 2/1 | 38 | 63 |
| BARAIS | 2/2 | 0 | 0 |
| BARFLR | 1/1 | 0 | 0 |

Result: 30 curve instances, 7680 formula comparisons at tolerance 1e-9, zero failures; maximum floating-point discrepancy 2.842170943040401e-14 raw units. 1457/3840 paired table/input combinations differ between variants; eight curves differ and seven match in the ideal model. AIRMAP and AIRRPM reduce to one knot in 5269718, not merely different coefficient values. BATOFF maximum difference 19 raw units corresponds to approximately 304 microseconds under the documented approximate display scale of 16 microseconds/raw unit; no measured injector latency or actual target output claim. No physical x-axis conversion inferred.

Excluded from this pass: CURV3D, CLDLDP, CLDLDI (multidimensional) and BASCHG (not explicitly annotated in the same knot format). Actual encoded slope semantics and rounding, physical units, stock consumer composition and TABLEc690 ownership remain open. No native execution, no new ROM hash verification, no changes to stock source, firmware, calibration, CI, model or hardware. S01 OPEN.
