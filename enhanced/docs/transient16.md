# Transient16 — stage 7 (B4CC, experimental bench-only)

## Original data flow

MapPrevious ($0083-$0084) is not merely the last raw sample: the original stores a Q8.8 filtered pressure state. The main-loop delta at $6D93 compares MapValue with the integer byte of this state. MAPTRG/MAPMAX and AESLOP generate additive enrichment; the decrease path uses LMAPTC, DECHYS, DECTRG, DTRG2, NEGSL2 and existing speed/RPM/temperature gates. TPS enrichment, TPS leanout and AIS pulse logic are separate. The crank path updates rising MAP or WOT at $89FF; the main loop updates falling history every eighth pass at $6E30. Throttle tip-in at $E611 biases the history using OCTAE; both reset paths write MapPrevious. The stability monitor at $80CB uses an 8-bit subtraction and signed absolute-value test, which aliases large differences.

## Extended representation

Reuse the complete existing word at $0083-$0084 in the opt-in extended stage; no new persistent RAM and no use of the DRB download buffer. The new format is unsigned Q11.5 in nominal legacy pressure counts:
 
    history = pressure_counts * 32
    max integer pressure = 2047 counts (~839.65 kPa nominal)
    fractional step = 1/32 count (~0.0128 kPa nominal)
 
The builder rejects profiles with max_counts >2047 for this stage. This does not increase physical ADC resolution. Unlike the stock Q8.8 representation, Q11.5 permits the full configured 2/2.5/3-bar sensor range; it reduces fractional filter resolution. Stock and earlier Enhanced stages retain their original history representation.

    delta = MAP16 - floor(history / 32)
    magnitude = min(abs(delta),255)
 
The original downstream byte interface is retained: B contains the magnitude for a rise, or its two's-complement byte for a fall; carry indicates direction independently of the byte's sign. This prevents large positive deltas from being interpreted as negative or wrapping. Main-loop read uses a short interrupt-masked snapshot; the crank monitor receives unsigned absolute magnitude. DECHYS addition saturates at 255.

The updated filter computes:
 
    target = MAP16 * 32
    history_next = target                     if factor == 0
    history_next = history +/- round(abs(target-history)*factor/256) otherwise
 
It reuses ScaleYbyA and retains the original update schedule (rising/WOT in crank, falling main-loop path every eighth pass). Rounding of the delta rather than separately rounded terms is an intentional numerical change; exact stock regression is not claimed for this opt-in stage. Near convergence a fractional difference may remain when the rounded step is zero. Both reset branches converge through EnhancedBaroInit, now wrapped by EnhancedTransientReset, which initializes the full history. The original OCTAE tip-in bias is converted using full pressure, with the existing 6-count fallback on underflow.

## ROM changes

| Original location | Change |
|---|---|
| $6D95-$6D98 | MAP delta helper call + NOP |
| DECHYS addition | same-length call to saturating addition |
| $6E30-$6E58 | original counter mask and falling-filter update replaced in place |
| $89FF-$8A29 | crank filter call, branch to unchanged RPM calculation |
| $80CB-$80D2 | magnitude call and NOPs |
| $E611-$E61B | full-pressure tip-in history update |
| reset BARO hook | wrapper initializes history after BARO |

The helper is appended after Knock16 in the existing DA0C-DFFF extension. No additional calibration tables. Exact ROM footprint and relative branch encoding remain subject to actual assembly. No original source file is modified; source overlay only.

## Calibration and limits

Original MAPTRG/MAPMAX, AETIME/LMAPTC, AESLOP, DECTRG/DTRG2 and NEGSL2 retain their raw units and values. The full delta is used before clipping, but downstream enrichment remains bounded by the stock byte interface and MAPMAX. TPS and AIS paths are not rewritten. This does not establish a suitable turbo transient calibration, and earlier bench-only pressure cutoff and placeholder maps are retained.

Build:

    python3 enhanced/build_map16.py --base B4CC 5007033 --transient16 --profile example-300 --bench-only

Implies all previous stages. Source-level anchors checked, and independent mathematical model passed 25,344 filter combinations plus 65,536 hysteresis combinations. No actual assembled binary, CPU-emulator run or hardware validation. In particular, indirect references to the reused RAM word, carry/register preservation, interrupt-disabled time, stack high-water mark, transition behavior and interaction with simulated MAP/limp-in must still be audited. Earlier unverified stages can block assembly. CI remains manual and was not run. Do not flash to an engine ECU.

Next: Enhanced Diagnostics (passive readout of MAP16, BARO validity, filtered pressure, final spark and base pulse width), then cumulative build and instruction-level verification before any further engine-control changes.
