# Knock16 — stage 6 (B4CC, experimental bench-only)

## Stock audit

The names MAXRTD_MaximumKnockRetardPerCylinder and KnockRetardSum_AllCyls are retained for source compatibility. They do not demonstrate independent per-cylinder knock control. In the inspected B4CC code, one shared byte at $00C9 is incremented in the crank interrupt and decremented in the main loop. $00CA stores a separate applied-retard ceiling. The crank scheduler subtracts min($00C9,$00CA) from CalculatedSparkAdvance, then runs idle spark scatter.

- KNKMAP and KNKRPM are strict lower gates in the crank knock update, plus throttle-open and fault gates. The main-loop RPM gate uses a different equality comparison.
- DLTKNK is indexed by RPM, then added to AverageKnockVolts with unsigned saturation. RTRDRT is indexed by the excess of KnockVolts above that resulting threshold, not by MAP or RPM.
- INNBNK/INNBSK scale retard increments; MAXRTD caps the shared accumulator. INCSRT is a main-loop counter mask: recovery decrements the accumulator by one when the masked counter is zero.
- RETMAX is one path to the applied ceiling at $00CA. The alternate KNKLIM branch and low-RPM zero branch still exist.
- ARMAP is added to ARRPM in adaptive-retard arithmetic. ARMPIC is a minimum MAP gate, not an unconditional disable flag.
- KNNRCH/MAXKNR govern the fuel enrichment from the accumulated/adaptive retard; no new values are inferred from their names.

### Actual calibration findings

| Raw value | 5007033 | 5269718 |
|---|---:|---:|
| KNKMAP | FE | FE |
| KNKRPM | 26 | 26 |
| MAXRTD high endpoint | 0C | 00 |
| RETMAX high endpoint | 0C | 00 |
| ARMAP high endpoint | 04 | 00 |
| KNKLIM | 00 | 00 |
| KNNRCH | 00 | 4D |
| MAXKNR | 80 | 33 |

5007033 uses a constant FE DLTKNK threshold increment; adding background noise can saturate it to FF, at which point no ADC sample can exceed it. 5269718 has zero MAXRTD/RETMAX endpoints and zero ARMAP. Neither calibration is evidence of effective knock protection throughout the operating envelope. Do not blindly enable or tune knock using guessed raw values.

## Final scheduling path

B4CC: CalculatedSparkAdvance ($00C8) -> subtract min($00C9,$00CA) -> signed overflow handling -> HandleSparkScatter -> ScheduleIgnitionCoils ($7B7A) -> DebugMode_SparkOverride diagnostic override -> signed D8..6C clamp -> AdvanceTemporary ($018E) -> timing calculation and OC3/OC5 dwell/fire scheduling.

CheckAndSetMinSparkAdvance ($AB82) performs signed-byte saturation, not a documented physical minimum angle. MaxAdvanceLookup ($0195) is not the final ceiling. The scheduler has a real signed clamp (raw -40..108, nominal -20..54 degrees on the half-degree scale); timer/coil behavior remains unchanged.

## Stage 6 implementation

- Three same-length JSR operand changes dispatch MAXRTD, RETMAX and ARMAP to independent three-point boost curves when MAP16 >255 and relevant fault flags are clear. Otherwise the original A/X inputs and lookup path are restored. No extra permanent RAM. Reuses EnhancedEnrichmentAxis.
- One same-length JSR change at $7B7C wraps the original diagnostic override. Above the legacy boundary, a signed upper ceiling is applied before the stock D8..6C clamp. The added operation cannot increase the advance requested by the original path, and has no effect below/equal to the boundary. No change to coil dwell, synchronization, output compares, or stock cutoff paths.
- KNKMAP/KNKRPM, DLTKNK/RTRDRT, INCSRT, KNNRCH/MAXKNR, KNKLIM and the sensor/background logic retain their original values and behavior. The new curves do not guarantee actual knock detection; the stock gating and alternative ceiling paths are still limitations.
- Default curves repeat each variant's OEM high endpoint, preserving its clipped high-load behavior rather than inventing a calibration. The default signed ceiling is zero solely as a synthetic bench fixture; it is not a recommended angle. Prior restrictive absolute pressure cutoff remains in place.
- Optional --knock-config PATH accepts maxrtd, retmax, armap (three raw bytes each, 0..127), and advance_ceiling (signed raw -40..108). No engine-specific calibration is supplied. Table bytes: 3 x 11 + 1 = 34. Exact code size, timing, stack depth and available ROM must be confirmed by assembly.

## Build and validation

    python3 enhanced/build_map16.py --base B4CC 5007033 --knock16 --profile example-300 --bench-only

Implies all earlier stages. Source anchors were checked for all four hooks and both variants' endpoint extraction. An independent host model passed 76,288 signed ceiling vectors (all 256 input bytes, all 149 legal ceilings, both pressure modes). This does not execute the actual 68HC11 instructions.

No local VASM was found; GitHub cloning was unavailable in the session and the connector has no workflow-dispatch action. No CI run was initiated. The manual smoke target is the cumulative stage 6. Assembled ROM, cycle/stack timing, actual ADC/knock response and safe operating behavior are not yet verified. Do not flash to an engine ECU.

Next: transient fueling/delta-MAP audit, diagnostic readout and assembly/instruction-level regression. Until an assembled baseline is available, treat new source as experimental only.
