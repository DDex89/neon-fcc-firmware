# Pressure16 — Stage 4: BARO and overboost (B4CC, experimental)

## Scope

Opt-in extended-range bench build, for B4CC 5007033 and 5269718. It includes MAP16, Fuel16 and Spark16. Stock profile and stock build inputs remain unchanged. This is not an engine-ready calibration.

## BARO

Atmospheric pressure remains in the original 8-bit BaroPressure ($0033), in nominal stock counts (105/256 kPa/count). There is no benefit to extending this variable for ordinary atmospheric pressures. Manifold pressure remains the separate MapPressure16 ($0464-$0465). BaroValid16 ($0466) is a new candidate RAM flag.

The original running estimator (BARCMP + MapValue, increment/decrement BARO) is replaced in the original $E85D-$E8D1 slot. Reset calls the new ADC/converted-pressure plausibility check before taking its normal/fault branch, and a reset-only BARO initializer. Only a sample within the configured raw ADC and existing BAROLO/BAROHI range can establish valid BARO. Failed samples use the existing BARDFT fallback and clear validity. The fallback ADC is derived from the selected sensor transfer function rather than using the original D4. The main-loop handler marks the original key-on attempt complete but does not adapt BARO from running MAP. SaveBaroPressure at E8D2 and the MAP conversion entry at E8DF remain at their original addresses.

Limitations: key-on plausibility does not establish that a warm reset or cranking sample is actually atmospheric. No automatic altitude tracking or retry after an invalid initial reading is implemented. A separate atmospheric sensor or verified engine-off resampling could be a subsequent enhancement. Check the original BitFlags67 bit 6 consumers and the candidate RAM in bench testing.

## Overboost

The original assembly at 7086/70A3 and 71C3/71D2 implements:

    gauge = MAP - BARO
    if gauge < MPSHFT: reload countdown
    else if gauge - MPSHFT > MPSHFA: cut immediately
    else: decrement countdown; cut when already zero

Thus the instantaneous threshold is MPSHFT + MPSHFA, not MPSHFA alone. The original comments referring to MAP + BARO are misleading. The two original paths handle the normal fuel state and re-enable/hysteresis logic separately; Enhanced moves the shared checker to the common running-engine entry at $705E, before both paths; the old branches bypass the redundant pressure checks. The stopped-engine early return remains unchanged. Existing fault-code 45 and shutdown/recovery branches are retained. RPM, speed and deceleration limiter code is not rewritten.

The new extended-range checker uses:

- Invalid raw MAP sample (last MapVolts outside electrical limits) or existing MAP limp-in flag -> immediate cut in these paths.
- Absolute MAP at or above the independent absolute limit -> immediate cut, even if BARO is invalid.
- Negative gauge pressure -> reset countdown.
- Invalid BARO and positive gauge relative to the fallback -> cut; otherwise reset.
- Valid BARO: gauge above the instantaneous threshold -> cut; below the timed threshold -> reset; otherwise decrement the countdown and cut when already zero.

The invalid-sensor behavior is deliberately fail-closed in this experimental bench mode; real-vehicle behavior must be validated and designed to avoid hazardous unexpected loss of power. This is not a guarantee of protection at all operating states: the common running-engine gate now precedes deceleration/re-enable branches, but the original stopped-engine early return, main-loop latency, and sampling/fault states remain to be validated. MapVolts and MapPressure16 may reflect different crank samples. Sensor fault simulation still needs a dedicated audit. No fuel-cut bypass is provided.

## Calibration and memory

Three independent unsigned 16-bit thresholds and one fallback ADC byte use 7 bytes in extension ROM. Existing MAPLOW/MAPHIG and TRNTIM bytes are changed only in the temporary Enhanced source overlay. ADC bounds are inclusive in JSON; MAPHIG is stored as adc_max+1 because the original comparison rejects equality. No new timer is allocated. Absolute threshold is inclusive; gauge instantaneous is strict greater-than, as in the original difference test. Delay retains the stock loop counter semantics (not a proven elapsed time).

Default synthetic fixture for example-200/250/255 has ADC 26..230, absolute limit 255 counts (~104.6 kPa), timed gauge 255, instantaneous gauge 264, delay 46. It deliberately does not authorize operation under boost. Custom MAP profiles require explicit pressure configuration. Absolute limit must be reachable within the configured ADC range and below sensor saturation. Configuration fields: adc_min, adc_max, absolute_limit, gauge_timed, gauge_instant, delay. All pressure limits use legacy counts, not kPa or psi.

The in-place BARO block occupies the original 117 bytes. The common gate replaces four bytes at $705E, and the former normal and restore entry blocks each use an eight-byte branch/padding footprint. Shared checker and calibration are appended after Spark16 in DA0C-DFFF. One new permanent RAM byte. Assembly and isolated instruction checks passed; full worst-case cycle cost is not confirmed.

## Build and verification

    python3 enhanced/build_map16.py --base B4CC 5007033 --pressure16 --profile example-255 --bench-only

--pressure16 implies --spark16 and --fuel16 and requires an extended MAP profile. --pressure-config PATH accepts explicit JSON. Default stock builds do not include this stage.

Independent host model passed 23,424 combinations and 12 boundary cases; source anchors were checked for both B4CC calibrations. Binary placement, ROM checksums and selected actual-ROM pressure gate cases passed. Actual CPU timing, timer semantics and sensor validity still require hardware bench verification. Manual smoke scope now targets the most recent cumulative stage. Do not flash to an engine ECU.

## Next

Audit the entire fuel scheduling and final ignition paths, MAP validity/simulated-pressure handling, WOT enrichment, MAPFAC, and transient fuel. Validate protective response and recovery under all engine states before any engine operation.
