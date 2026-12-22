# FCC cold-load and after-start coordinate composition
2026-12-06. Static source-derived mathematical reference, not native HC11 execution. Companion to [factor composition](../adc_consumer_factor_composition/README.md) and [bilinear reference](../adc_consumer_bilinear_source_reference/README.md). FCC snapshot 69cebe5d65e113567a6f4571d387de5dc44c3cce, calibration blobs 5350e098bdc446bac4be744a656431bd654d4e51 and e57ec8e4e7d16e15c44d218b1077f9995866ba1a; fuel-modifier source blob 9fddf3a2ee241ca620f9ef8c274b67dfbf5d71af.

Source reconciliation: off-idle path pairs MAPHIP with CLDLDP, idle path pairs MAPHII with CLDLDI; both use the nominal MAP input and coolant temperature. TIMESC transforms TimeEngineRunningAlt before CURV3D, whose temperature coordinate is the effective coolant temperature returned by the heat-soak correction. The RPM axis descriptions in MAPHIP/MAPHII calibration comments conflict with the source consumer and engine-control documentation; retain source-derived MAP semantic attribution. No change to stock source.

Method: compose previously established nominal point-slope and source-derived unsigned bilinear mathematical reference models. Evaluate every pair of independent raw byte coordinates (65536 per chain per variant). Effective coolant temperature is supplied independently; no heat-soak model or full base fuel modifier composed. No physical transfer, actual pulse width, native or closed-loop test. Results in raw units.

| Chain | 5007033 modeled range | 5269718 modeled range | Differing paired inputs / 65536 | Max raw delta |
|---|---:|---:|---:|---:|
| MAPHIP / CLDLDP | 0–53 | 0–41 | 51188 | 22 |
| MAPHII / CLDLDI | 0–54 | 0–46 | 50285 | 14 |
| TIMESC / CURV3D | 0–255 | 0–253 | 55299 | 160 |

393216 modeled outputs and 196608 paired variant comparisons. These are new composed reference outputs, not additional native assertions or independent formula-equivalence comparisons; keep counts distinct. In-session JS only, no standalone runner or trace preserved. Three nominal coordinate compositions documented and modeled; heat-soak producer, final combined factor and native trace comparison remain OPEN. No firmware, model, calibration, CI or hardware changes. S01 OPEN.
