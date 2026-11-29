# Fuel16 stage 2 — experimental B4CC

## Scope

The first implementation targets B4CC part numbers 5007033 and 5269718. Stage 1 remains available for all 17 stock variants. No stock source is changed. Other code bases, fuel modifiers, ignition, BARO, transient fueling and safety thresholds remain pending. All output is BENCH-ONLY; the boost table is not an engine calibration.

## Corrected original arithmetic

Instruction-level inspection at 8A95 shows that the original routine pushes the full 16-bit product before LSRD, and pulls that full product into Y for ScaleYbyA. Therefore:

    T = max(MAP - MAPMIN, 0) * DFPART
    BasePW = min(65535, floor(T/2) + round(T * PRTTBL / 256))

This corrects the earlier interpretation of the PRTTBL contribution (it is based on T, not T/2). The same unsigned rounding is retained by reusing ScaleYbyA. The stage 2 calculation extends T to 24 bits and saturates only the final 16-bit base pulse width; if T >= 131072 the half term alone already saturates. High-word contribution to the correction is handled separately. Subsequent stock enrichment and latency code begins at the unchanged L8AD3.

## ROM placement

The 62-byte original region 8A95-8AD2 now includes 16-bit load-axis selection, the original shared MAPHI coordinate calculation (first 10 bytes unchanged), and a JMP into DA0C. No stock addresses are relocated. The extended arithmetic and 156-byte table occupy part of the existing DA0C-DFFF filler. No extra permanent RAM. The precise assembled footprint and interrupt timing remain to be measured.

## Separate boost axis

The original 17x17 PRTTBL and MAPHI are unchanged. For MAP16 <= 255 (nominal 104.6 kPa), the original table is selected. For MAP16 > 255, the separate 9x17 table is selected:

    axis = min(255, floor((MAP16-255)*256/(MapPressureMax-255)))

FDIV computes the fraction only when MAP16 is strictly below MapPressureMax, so its numerator is less than its positive denominator. At full range the code returns 255 directly. The existing RPM coordinate and 3D bilinear interpolator are reused. There are effectively 25 distinct load rows, counting the duplicated boundary row once, rather than compressing the 17 existing rows into a wider axis. The shared MAPRescaledfor3D remains legacy for ignition and idle.

The default bench table duplicates the stock final row in all nine rows. It is only a structural placeholder, not a boost-ready VE table. The optional JSON table has 9 rows of 17 unsigned byte values; row 0 must equal the stock final row. Because the OEM interpolator uses 0..255 coordinates with a denominator of 256, the legacy endpoint is near, not exactly at, its last row, so a small rounding/interpolation discontinuity at the table switch is possible. This needs measured evaluation. No real fuel or spark calibration is supplied.

## Commands

    python3 enhanced/build_map16.py --self-test
    python3 enhanced/build_map16.py --base B4CC 5007033 --fuel16 --bench-only
    python3 enhanced/build_map16.py --base B4CC 5007033 --fuel16 --profile example-250 --bench-only
    python3 enhanced/build_map16.py --base B4CC 5007033 --fuel16 --profile example-300 --bench-only

Optional: --boost-table PATH (requires one part number). Example sensor profiles use synthetic endpoints, not actual sensor data.

## Verification status

Independent host arithmetic model: 19,800 fuel vectors and 33,576 boost-axis inputs passed. The original source table shape and blank filler declaration were checked for both B4CC variants. Build validation checks the original SHA-256, allowed ROM diff, fixed original entry size, jump target, table area and final checksum. Assembler output and CPU-level behavior have not yet been verified in the current session. Stack high-water mark and interrupt duration remain unmeasured. Do not flash to an engine ECU.

## Next stages

1. Confirm assembled bytes, CPU-level arithmetic and stock-profile regression for actual lookup and pulse-width routines.
2. Separate extended spark maps from the original shared MAPHI coordinate, preserving vacuum map resolution. Audit maximum advance and knock corrections.
3. Correct BARO estimation and MAP fault/limp-in handling for boosted operation.
4. Migrate absolute/gauge overboost protection, WOT enrichment, MAPFAC, start fuel and transients; preserve protective limits.
5. Expose MAP16 and base pulse width through diagnostics, then validate using a controlled pressure/voltage source on the bench.
