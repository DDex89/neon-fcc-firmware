# FCC joint nominal BARO and charge-temperature compensation envelope
2026-12-06. Static source-derived mathematical analysis only. Registry preflight 326 entries. FCC source pin 69cebe5d65e113567a6f4571d387de5dc44c3cce; calibration blobs 5350e098bdc446bac4be744a656431bd654d4e51 and e57ec8e4e7d16e15c44d218b1077f9995866ba1a. Prior [individual chains](../../nominal_2026-12-05/adc_consumer_factor_composition/README.md) and [thermal reference](../../nominal_2026-12-05/adc_consumer_thermal_start_reference/README.md) retained.

## Semantic reconciliation
The normal BARO and charge-temperature factors are joined before subsequent corrections, while BaseFuelModifier is separately published. Do not identify this intermediate product with the complete SumOfFuelModifiers or final injector pulse width. The same symbolic source sequence for the two-factor join is present in all four inspected families:
- B4CC src/code/19_fuel_modifiers.asm blob 9fddf3a2ee241ca620f9ef8c274b67dfbf5d71af
- B4C2 src_b4c2/code/19_fuel_modifiers.asm blob 0367de112ea3d1632cc879b9fb9862b83c3d767f
- B4F3 src_b4f3/code/19_fuel_modifiers.asm blob 9ba11fa4ce0af8b9cecab68238211af6dd55a378
- B559 src_b559/code/19_fuel_modifiers.asm blob 2e67ce40aa61eb38a4654c3cbdf80be99d37e064

## Shared-coordinate envelope
Use the previously established integer curve and staged factor reference. Both chains share MAP and RPM inputs: independent extrema of individual factors need not be jointly reachable even in the abstract raw-coordinate model. Group the 65536 MAP/RPM pairs by their identical four multiplier outputs. For each group enumerate distinct outputs of the BARO and charge-temperature chains, with independent raw BARO and temperature coordinates. Compare the rounded product of the two unit-offset factors with its algebraically expanded expression; independently compare enumerated extrema with the monotonic endpoint bound. No physical sensor correlation or operating trajectory is assumed.

| Quantity | 5007033 | 5269718 |
|---|---:|---:|
| Unique multiplier groups | 1276 | 64 |
| Distinct combined raw outputs | 110 | 93 |
| Joint modeled minimum | 269 | 278 |
| Joint modeled maximum | 378 | 370 |
| Maximum from independently combined extrema | 406 | 370 |
| Compressed arithmetic comparisons | 1429331 | 78884 |
| Endpoint bound comparisons | 2552 | 128 |
| Mismatches | 0 | 0 |

1508215 arithmetic comparisons plus 2680 bound comparisons = 1510895 new comparisons, zero mismatches. Counts refer to compressed mathematical cases, not 256^4 independent tests. In 5007033 the independent-extrema approach overestimates the joint bound by 28 raw; in 5269718 it does not. All quantities are abstract factor units, not vehicle operating limits. The intermediate model is not an actual measured fuel delivery estimate.

## Starting calibration source inventory
Four pinned start-fuel source files examined:
- B4CC blob 3b75a07fc2ede18c2369fea0eb4f953710ef5e0f
- B4C2 blob 6de08ae7633465d3877c697be7de73c085c45ca4
- B4F3 blob ffa8117bd4ce45bf79d4d9ea5961efb68585a780
- B559 blob 224cf82f6f264c3c97c81adfac07bb72b5d1ad57

Identical direct-reference counts across four families: STRTFL 1, STRLMT 2, STFBAR 1, STFTMP 1, STFTM2 1, EPPMUL 1, STFLID 1, STFLOI 1, SFDCAY 1, BATOFF 0 in the inspected start-fuel file. The shared heat-soak call appears once in each. BATOFF has a separate documented normal latency consumer in the fuel-modifier source in all four families. Absence of a direct reference in this file is not proof that voltage compensation is absent from starting operation. The inventory is static, not a complete dependency proof.

Disposition: joint two-factor reference and four-family direct-reference inventory complete within scope. Subsequent corrections, complete start and run composition, native HC11 outputs, physical qualification and S01 remain OPEN. Cumulative arithmetic/model comparison count 70366097 (prior 68855202 plus 1510895); not unique native tests. In-session calculations only; no standalone runner preserved. Original firmware, calibration, emulator, CI and hardware unchanged.
