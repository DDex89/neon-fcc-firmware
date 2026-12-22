# FCC nominal compensation factor composition — BARO and charge temperature
2026-12-06. Source-derived mathematical study only. Preflight 316 registry entries; prior 19-table ideal references, integer point-slope and bilinear studies retained. FCC pin 69cebe5d65e113567a6f4571d387de5dc44c3cce, calibration blobs 5350e098bdc446bac4be744a656431bd654d4e51 and e57ec8e4e7d16e15c44d218b1077f9995866ba1a. [Fuel modifier source](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/src/code/19_fuel_modifiers.asm), blob 9fddf3a2ee241ca620f9ef8c274b67dfbf5d71af; [engine control documentation](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/docs/en/engine_control.md), blob aed17eb319546ce80c6ebeb7f6fa975654810947.

## Source reconciliation
BARO enrichment combines BARENR, BARMAP and BARRPM; charge-temperature enrichment combines AIRTMP, AIRMAP and AIRRPM. Source uses the normal table outputs with rounded fractional multiplication at each stage. Scope stops at the individual compensation factors, not final injector pulse width or actuator output.

Upstream cold-load coordinate curves MAPHIP, MAPHII and after-start time coordinate TIMESC have equal modeled outputs at all 256 inputs in the two variants; BAROCP also matches (constant raw 128). MAPHIP and MAPHII source consumers take MapValue, consistent with the engine-control documentation, while the calibration source's x-axis description says RPM. This is a documentation mismatch, not a proven runtime defect. Physical mapping and upstream acquisition remain unqualified.

## Executed mathematical comparison
Use the previous nominal point-slope mathematical reference for each curve. Exhaustively enumerate the independent byte-coordinate triples (256^3 per variant per group); compare equivalent staged rounded-product formulations (rounded numerator versus integer quotient/remainder), and contrast against rounding only once after the full product. Inputs are abstract independent coordinates, not a claim of physically realizable trajectories. All results in raw factor units; no calibration or control recommendations.

| Chain | Variant | Modeled factor range | Cases changed by single rounding | Max rounding delta |
|---|---|---:|---:|---:|
| BARO | 5007033 | 0–40 | 345088 | 1 |
| BARO | 5269718 | 0–32 | 422144 | 1 |
| Charge temp | 5007033 | 13–95 | 5707359 | 1 |
| Charge temp | 5269718 | 22–73 | 8060928 | 1 |

Each chain has 33554432 equivalent-expression comparisons across both variants, zero mismatches; total 67108864. Between variants, BARO differs at 15047168/16777216 paired inputs (max raw delta 10), charge temperature at 16496650/16777216 (max raw delta 27). These are mathematical comparisons, not native instructions, hardware cases or unique physical operating states. No standalone runner or per-point trace preserved.

Disposition: documented normal factor composition and mathematical reference for two chains complete within the stated scope; final combination, cold-load and after-start composition, native traces, physical transfer and S01 remain OPEN. No source firmware, calibration, emulator, CI or hardware modification. Previous mathematical total 1589248 plus 67108864 composition comparisons = 68698112, not native test assertions.
