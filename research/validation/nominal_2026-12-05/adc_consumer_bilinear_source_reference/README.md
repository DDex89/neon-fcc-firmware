# FCC nominal bilinear source-derived arithmetic reference
2026-12-06. Static source-derived mathematical reference, not execution of HC11. Preflight 309 registry deltas. Follow-up to [rounding sensitivity](../adc_consumer_bilinear_integer/README.md). FCC pin 69cebe5d65e113567a6f4571d387de5dc44c3cce; calibration blobs 5350e098bdc446bac4be744a656431bd654d4e51 and e57ec8e4e7d16e15c44d218b1077f9995866ba1a. [Lookup source](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/src/code/29_egr.asm) blob b6de0d88ae86c9086856efe99eb5da0d8b263ea8; [rounding helper](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/src/code/30_math_rpm.asm) blob cb8c7548b47d1e8cada8dc96013c5ca02b54c846.

Normal unsigned calibration math: uniform coordinate scaling uses the integer product of the input and interval count in units of 1/256, rather than 1/255. Custom column knots retain endpoint holding and fractional interval scaling. Interpolate columns, then rows, with nearest rounding of increment magnitude. Two equivalent arithmetic formulations (rounded numerator versus integer quotient/remainder) were evaluated over the normal 256x256 coordinate grid for each of eight map instances. Compare against the prior /255 normalization, retaining the other mathematical conventions. This is source-derived arithmetic only for valid documented calibration geometry, not an instruction interpreter or a qualification of peripheral state or native execution.

| Map | Variant | Changed relative to /255 reference | Maximum absolute delta, raw | Changed pairs with either coordinate 255 |
|---|---|---:|---:|---:|
| CURV3D | 5007033 | 16905 | 1 | 9 |
| CURV3D | 5269718 | 16551 | 2 | 159 |
| CLDLDP | 5007033 | 478 | 1 | 0 |
| CLDLDP | 5269718 | 117 | 1 | 0 |
| CLDLDI | 5007033 | 736 | 1 | 0 |
| CLDLDI | 5269718 | 622 | 1 | 0 |
| TABLEc690 | 5007033 | 2808 | 1 | 16 |
| TABLEc690 | 5269718 | 255 | 1 | 0 |
| Total | | 38472 | 2 | 184 |

524288 formula comparisons, zero mismatches; zero modeled outputs outside the corresponding map cell min/max. 38472 differences (7.33795%) from the earlier /255 convention. The previous ideal model remains valid as an ideal reference but should not be used as the source-derived integer oracle. All results remain raw coordinate/value units. In-session JavaScript executed; no standalone runner preserved. Cumulative mathematical comparisons including earlier passes: 1589248, not native ECU execution assertions.

Native execution, comparison against independent target traces, full consumer composition, and physical calibration remain OPEN. No changes to original source, firmware, calibration, model, CI or hardware; S01 OPEN.
