# Spark16 stage 3 — B4CC experimental, bench only

## Scope

Stage 3 extends the main ignition map selection for 5007033 and 5269718. It builds on MAP16 and Fuel16. The original stock source and calibration files are unchanged. This is not a boost-ready ignition strategy.

### Original map selection

- CalculateIdleAdvance ($A7AC): HOTMRP, signed 17x17.
- LookupNormalAdvance ($A8C8): WOTMRP, signed 9x17; its result is stored in MaxAdvanceLookup. Part throttle also looks up HOTMRP.
- Existing BASADV, temperature, ADOTFN, ADVNGM, adaptive retard, TPS/speed/delta-RPM retard, idle scatter, and knock correction paths are not changed.

Only the three main HOTMRP/WOTMRP JSR operands are redirected. Their original instruction lengths and surrounding code are preserved. The other 3D lookups are not redirected.

## Pressure-based dispatcher

EnhancedSparkLookup receives the original A=row, B=RPM column, X=table pointer. Below or at 255 legacy pressure counts (nominal 104.6 kPa absolute), it restores the original A/B/X arguments and tail-jumps to the original 3D interpolator. Above 255 it selects a single independent signed 9x17 boost map for all three call sites. This saves one additional table and avoids selecting a different main map solely because of the throttle-state flag. The original corrections may still produce different final timing.

The boost row coordinate uses the same formula as Fuel16:

    min(255, floor((MAP16 - 255) * 256 / (MapPressureMax - 255)))

The actual FDIV is used only below the configured maximum and above 255; at/above the maximum the routine uses 255 directly. No permanent RAM is added. The dispatcher saves two bytes on the stack temporarily. The new table has 153 signed cells + 3 header bytes. It is appended after the Fuel16 table in the existing DA0C-DFFF gap. Exact assembled footprint and timing are not yet confirmed.

A single boost table is a ROM-saving design choice, not a requirement. Its boundary is an absolute pressure threshold, not a true gauge-boost threshold based on ambient pressure. The transition from the stock tables may be discontinuous and must be calibrated. The OEM interpolator does not reach the exact last row at coordinate 255 because its fractional denominator is 256.

## Calibration and build

The default synthetic table contains zeros solely for exercising selection and address calculations on a bench. It is not a recommended spark map, and final advance is not necessarily zero. An explicit JSON table can be provided with --spark-table PATH, for one part number. It must contain 9 arrays of 17 signed raw values (-128..127); the output ROM stores their two's-complement bytes. Do not use arbitrary raw values as degrees.

    python3 enhanced/build_map16.py --base B4CC 5007033 --spark16 --profile example-300 --bench-only

--spark16 implies --fuel16. The stock pressure profile remains available. Example sensor profiles are synthetic; no actual sensor or engine-specific ignition calibration is supplied.

## Verification and open issues

The source replacement was checked against exactly three original call sites. Independent host models passed 12,528 selector vectors and all 256 signed-byte encodings. Existing MAP and fuel tests remain included. The builder checks the original SHA-256, permitted ROM ranges, original call signatures, all three shared jump destinations, preserved JSR opcodes and checksum. None of these binary checks has yet run on a newly assembled image in this session. No CPU-level or hardware tests have been performed.

Important audit finding: the RAM cross-reference lists only one reader of MaxAdvanceLookup (LookupNormalAdvance itself). It is NOT proven to be an enforced final ignition ceiling. Do not treat it as protection. The original comparison is unsigned; signed boost behavior and the final scheduled timing path need a separate audit. Stock correction code still sees clipped 8-bit MAP, so neither temperature compensation nor retard thresholds are fully boost-aware. BARO, overboost protection, knock, WOT enrichment, transients, and engine validity safeguards remain pending. Do not flash to an engine ECU.

## CI policy

Enhanced CI is manual only, with smoke (one B4CC example-300 Spark16 build, including its stock baseline and host tests) or full regression. Stock CI runs only when original build inputs change. Development-only commits do not trigger a full stock build. The current development commits use [skip ci]. A manual smoke run should be completed before expanding to additional bases or relying on the binary.
