# FCC nominal calibration — staged bilinear integer sensitivity
2026-12-05. Mathematical sensitivity study, not native execution or bit-exact qualification. Registry preflight 304 deltas. Follow-up to [ideal multidimensional reference](../adc_consumer_reference_remaining/README.md), [AIS map](../ais_table_c690/README.md), [point-slope integer reference](../adc_consumer_integer_reference/README.md). FCC source pin 69cebe5d65e113567a6f4571d387de5dc44c3cce; calibration blobs 5350e098bdc446bac4be744a656431bd654d4e51 and e57ec8e4e7d16e15c44d218b1077f9995866ba1a. [Routine annotations](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/annotations/routines.md), blob 4a8f84a9a6b5ad393f0354fd6e9eade27d3ea9b9, describe unsigned interpolation and rounded products, column before row for the custom-axis lookup. Exact native fraction generation and rounding ties are not established by these annotations alone.

Model conventions: normalized equally spaced row nodes across 0–255; custom column knots for three 9x9 maps, evenly spaced columns for TABLEc690 (5x5). Clamp to endpoints. Quantize each fractional position down to multiples of 1/256. Baseline: interpolate columns first, rounding the magnitude of the increment to nearest with half away from zero, then interpolate rows with the same convention. Equivalent integer numerator and fractional-magnitude expressions compared in JavaScript. Sensitivity alternatives: reverse row/column order; round once after weighted four-corner interpolation on the same quantized coordinates; compare with the previous unquantized ideal nearest integer; change half-tie rule to toward positive infinity. These are mathematical alternatives, not claims about the actual HC11 tie rule or fraction generation. All 65536 pairs of raw normalized coordinates examined per map instance.

| Map | Calibration | Different from one rounding | Different if order reversed | Different from nearest ideal | Different with alternative half-tie | Max abs error vs quantized continuous ideal | Max abs error vs unquantized ideal |
|---|---|---:|---:|---:|---:|---:|---:|
| CURV3D | 5007033 | 4684 | 4585 | 6658 | 485 | 0.984375 | 1.222165 |
| CURV3D | 5269718 | 6721 | 5686 | 8278 | 832 | 1 | 1.420761 |
| CLDLDP | 5007033 | 3501 | 1103 | 3603 | 545 | 0.984375 | 1.028658 |
| CLDLDP | 5269718 | 4985 | 1101 | 4956 | 893 | 0.996094 | 1.005882 |
| CLDLDI | 5007033 | 2491 | 1310 | 2755 | 812 | 0.984375 | 0.982353 |
| CLDLDI | 5269718 | 5636 | 782 | 5619 | 973 | 0.996094 | 1.009804 |
| TABLEc690 | 5007033 | 3938 | 4504 | 4613 | 0 | 0.961731 | 1.035263 |
| TABLEc690 | 5269718 | 958 | 654 | 1178 | 0 | 0.911682 | 0.957509 |
| Total | | 32914 | 19725 | 37660 | 4540 | 1 | 1.420761 |

524288 equivalent-expression comparisons, zero mismatches. Maximum integer difference under reversal or one-rounding alternative is one raw unit, across all eight map instances. The four sensitivity counts overlap and must not be added as distinct cases. No native results recorded, no standalone runner preserved. Combined with earlier 540672 mathematical comparisons, this direction now records 1064960 formula comparisons, not native execution assertions. The choice of floor-quantized fractions and half-away increment rounding is explicitly a model convention; exact native interpolation, full consumer composition and physical qualification remain OPEN. No stock source, firmware, calibration, model, CI or hardware changes. S01 OPEN.
