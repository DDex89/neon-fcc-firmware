# MAP16 stage 1: design and migration plan

## Data contract

The original entry at E8DF accepts ADC in A and returns the clipped legacy MAP count in A. The new internal function accepts A and returns D (big-endian unsigned pressure count). It uses two 8x8 multiplies, a signed 24-bit offset, carry propagation, and clamping. X and Y are preserved; B and CCR at the legacy entry are scratch. The known direct callers consume A, not B or carry. Any additional callers must be audited before integration. Stack use increases by six saved bytes plus the nested call return address; worst-case interrupt stack depth and cycle budget remain unmeasured.

Formula:

    P16 = clamp(floor((ADC * slope_q8 + offset_q8)/256), 0, max_counts)
    legacy_MAP = min(P16, 255)

The nominal scale is 105/256 kPa per count based on the stock OBD conversion. MP Tune annotations use a slightly different approximate scale. Actual sensor calibration must be measured/derived from its datasheet. The 16-bit variable does not increase the resolution of the 8-bit ADC. RAM 0464-0465 is a candidate from the documented four-byte unused region; do not use the DRB download buffer as permanent RAM.

The stock profile (244, 5596, 255) reproduces the original A result for all 256 ADC inputs. The conversion also receives simulated ADC values in the existing limp-in path: the new variable therefore represents an estimated pressure, not necessarily a physically valid sensor reading. Extended sensor limp-in logic and validity status are still to be implemented.

## ROM layout

| Code base | Extension start | Available before B600 |
|---|---:|---:|
| B4CC | B4CD | 307 |
| B559 | B55A | 166 |
| B4F3 | B4F4 | 268 |
| B4C2 | B4C3 | 317 |

The replacement occupies the same 11-byte slot E8DF-E8E9. E8DF jumps to EnhancedMapLive; E8E2 jumps to EnhancedMapBaro. Only the live entry writes MapPressure16. The existing reset and crank callers keep their original call addresses. The two BARO calls remain short BSRs and change only their destination. No relocation of stock code or calibration tables. The helper occupies part of the existing filler; the exact assembled byte count is reported by the builder. FF50 is reserved for checksum adjustment. The stock B4CC and other base builds are unchanged.

## Calibration

Example JSON (synthetic 0..250 kPa at ADC 26..230):

```json
{"slope_q8": 766, "offset_q8": -19916, "max_counts": 610}
```

For a measured pair (ADC1, P1_count), (ADC2, P2_count):

    slope_q8 = round(256 * (P2_count - P1_count) / (ADC2 - ADC1))
    offset_q8 = round(256 * P1_count - ADC1 * slope_q8)

Use the sensor's actual endpoints, reference voltage and pressure units. A signed offset permits positive and negative intercepts. Supported arithmetic bounds: slope 1..8192, offset -1048576..1048576, upper limit 1..32767. Sensor electrical diagnostics still require separate calibration; numeric clamping does not establish sensor validity.

## Migration priorities

1. **Fuel mass calculation:** in B4CC, CalculateInjectorPulsewidthForEngineRunning (8A95) subtracts MAPMIN from the byte MapValue, multiplies by DFPART and divides by two. Move this pressure term to 16 bits, use a wider intermediate and check saturation at each subsequent pulse-width multiplication. Preserve the stock 1-bar calculation exactly as a regression target. Review starting fuel (CalculateInjectorPulsewidthForStarting_MM), injector differential-pressure compensation MAPFAC and latency.
2. **Load axis:** MAPHI (CEEB) takes a byte and returns a normalized byte; its output is shared by PRTTBL and some ignition maps. Add a 16-bit-pressure input transfer curve that still returns a byte row coordinate. Keep the existing 3D bilinear interpolator B437 where possible. Review MAPWOT, MAPPTE, MAPHIP, MAPHII, MAPMOD separately. Existing PRTTBL (BEC9) is 17x17; changing the pressure axis is not the same as increasing the number of rows. Preserve sufficient vacuum resolution and allocate additional boost cells explicitly.
3. **Spark:** HOTMRP, WOTMRP, BASADV, knock thresholds/retard and adaptive retard must all operate on correct pressure. Audit maximum advance clamps. Do not run boosted until the full pressure range has a validated ignition calibration.
4. **BARO and pressure plausibility:** HandleBaroReadRequirement_MM can update atmospheric pressure using running MAP and BARCMP. Review that logic to avoid treating boost as ambient pressure. Keep a separate ambient pressure variable or a valid key-on measurement; review BAROHI/BAROLO/BARDFT, raw voltage MAPHIG/MAPLOW, simulated MAP, and failure flags. Add explicit sensor validity and a conservative fault response. The split BARO entry in stage 1 prevents overwrite, but does not yet correct the estimation logic.
5. **Protection:** preserve and migrate MPSHFT/MPSHFA/TRNTIM overboost cut, MAP-related limiter and diagnostic logic; use physically meaningful absolute/gauge pressure thresholds with overflow-safe arithmetic. Do not bypass protections.
6. **Transient fueling:** audit MAP delta filtering, tip-in/tip-out and deceleration cut. Prefer a signed pressure difference large enough for the full sensor range.
7. **Logging/diagnostics:** keep legacy DRB/OBD behavior compatible when possible and expose full pressure via a separate enhanced diagnostic field; check standard PID range separately.

All 106 direct MapValue read instructions in the B4CC RAM map need classification. Existing stack depth and interrupt timing are also outstanding. The stock profile does not prove engine safety: assembly, ROM integrity and bench tests must precede any live engine test.

## Verification

Arithmetic model includes 24,064 split-multiplication vectors (all ADC values for 94 profiles), 256 original-A regression vectors, and endpoint checks for synthetic 2/2.5/3-bar calibrations. This is not a CPU emulation test. The separate builder checks original image SHA-256, fixed ROM size, exact old entry signature, replacement jumps, branch retargets, permitted modified regions and final checksum. It does not yet execute the machine code. Further work: disassembly/listing inspection, 68HC11 instruction-level test, stack/cycle measurements and bench validation with controlled input voltage.
