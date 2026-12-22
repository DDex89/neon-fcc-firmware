# FCC ADC compensation — point-slope integer reference
2026-12-05. Static arithmetic model, not native ECU execution. Preflight 301 registry deltas. Follow-up to [ideal curves](../adc_consumer_reference/README.md) and [remaining tables](../adc_consumer_reference_remaining/README.md). FCC snapshot 69cebe5d65e113567a6f4571d387de5dc44c3cce; calibration blobs 5350e098bdc446bac4be744a656431bd654d4e51 and e57ec8e4e7d16e15c44d218b1077f9995866ba1a. [Utility source](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/src/code/35_utilities.asm) blob 3aaf90146246e9da697e5889c302e88faa5c12a5; routine annotation blob 4a8f84a9a6b5ad393f0354fd6e9eade27d3ea9b9.

Method: extract literal knot and encoded slope bytes for 16 previously selected one-dimensional tables in both variants. Compare two in-session mathematical formulations of the reviewed normal point-slope operation: signed Q8 slope product with nearest rounding (half toward positive infinity), versus split-byte product and fractional rounding, with the same 8-bit result representation. Endpoints held, signed display interpretation for BASCHG only. No native instruction execution or physical unit claim. Compare with the ideal knot-interpolated curve and its simple nearest-integer rounding separately.

| Table | Points differing from rounded ideal / 512 | Max absolute deviation from continuous ideal, raw |
|---|---:|---:|
| STFBAR | 2 | 0.520000 |
| STFTMP | 6 | 0.540984 |
| STRTFL | 0 | 0.500000 |
| EPPMUL | 3 | 0.500000 |
| BATOFF | 6 | 0.551020 |
| MAPFAC | 32 | 0.624000 |
| BAROCP | 0 | 0 |
| BARENR | 4 | 0.545455 |
| BARMAP | 0 | 0.500000 |
| BARRPM | 0 | 0 |
| AIRTMP | 8 | 0.557377 |
| AIRMAP | 5 | 0.553846 |
| AIRRPM | 0 | 0.500000 |
| BASCHG | 6 | 0.600000 |
| BARAIS | 0 | 0.476190 |
| BARFLR | 0 | 0 |

32 curve instances, 69 encoded segments, 8192 paired formula comparisons, zero mismatches; 37 exact half-fraction products encountered (per instance/input count). 72 modeled values differ from simply rounding the ideal curve; none exceeds one raw unit from continuous ideal. Maximum error 0.624 raw, MAPFAC. Stored slopes and rounding can account for discrepancies relative to the ideal reference; not evidence of a firmware defect. Mathematical equivalence alone is not independent verification of execution. No standalone runner preserved. Multidimensional fixed-point model, native outputs, physical calibration, and consumer composition remain open. No changes to original source, ROM, calibration, model, CI, hardware; S01 OPEN.
