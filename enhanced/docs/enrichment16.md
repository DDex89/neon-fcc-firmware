# Enrichment16 — stage 5 (B4CC, experimental)

## Stock semantics confirmed from code

- WOTENR ($C0CA) and PTEADJ ($BFED) are unsigned 9x17 tables, MAPWOT/MAPPTE and RPMSCL supply the coordinates.
- MAPWOT is also used by WOTMRP ignition. Do not globally alter that axis.
- WOTMUL ($C27D) is not an independent positive enrichment multiplier. Running fuel subtracts round(E*WOTMUL/256) from BaseFuelModifier, then multiplies by (256+E)/256, where E is ThrottleEnrichmentFactor. WOTMUL is zero for both B4CC calibrations; retain its stock value and arithmetic.
- MAPFAC ($BEBA) uses max(BARO-MAP,0) as its input, returns unsigned Q8 FuelPressureFactor ($0452), and is applied before injector latency. Both the running injection and main-loop auxiliary pulse path use ScaleYbyA. The stock factor cannot exceed 255/256. Under boost its vacuum input is zero.

Corrected documentation and authoritative annotations are in docs/en, docs/ru and annotations. Generated source comments may retain their older wording until regeneration; executable stock instructions are unchanged.

## Implementation

The original four-byte branch at $7402 is replaced by JMP plus NOP. For MAP16 <=255 the dispatcher restores the stock choice (WOT bit selects WOTENR, otherwise the existing PTE result). For higher pressure it selects a separate unsigned 9x17 table independent of throttle flag. Both WOT paths rejoin the original WOT post-lookup correction, O2 counter handling and storage. The WOT flag itself is not forced; other WOT-dependent algorithms remain to be audited. This avoids compressing the vacuum area and avoids changing MAPWOT globally.

The boost coordinate uses the same normalized MAP16 axis as previous stages. It is shared by WOT and the boost pressure-factor curve. No new arithmetic is inserted in the legacy axis routine.

MAPFAC's original lookup continues to update FuelPressureFactor. A three-point unsigned curve (coordinates 0,128,255) yields a fractional Q8 correction above unity. BoostFuelPressureMode at $0467 (candidate RAM) is 0 for legacy mode or 1..255 for Q8 factors 256..510. Both known consumers dispatch to the original ScaleYbyA or to the saturating stock ScaleYbyD_resultD. The legacy factor is published before the mode; the mode is a single byte. It is updated on the existing main-loop schedule, not on every crank sample. A transition can therefore use the prior factor until the next main-loop pass. This requires timing/transition verification.

Default WOT table repeats the last OEM row. Default pressure_fraction [0,0,0] gives unity. Neither constitutes a real boost calibration. Actual injector differential pressure depends on fuel rail/regulator architecture and must be measured. A manifold-referenced regulator and a fixed-pressure rail require different treatment; do not assume a specific regulator. Existing Pressure16 default absolute limit remains restrictive.

## Memory

One permanent byte at $0467, completing the four-byte candidate region $0464-$0467. Extension table data: 156 bytes WOT plus 11 bytes curve, 167 bytes total. Additional machine code shares the DA0C-DFFF extension; original WOT and MAPFAC call-site footprints are unchanged. Exact code length and stack/cycle overhead require assembly and bench tests.

## Build

    python3 enhanced/build_map16.py --base B4CC 5007033 --enrichment16 --profile example-300 --bench-only

Implies Pressure16, Spark16 and Fuel16. Optional --enrichment-table PATH supplies JSON with wot (9x17 unsigned raw bytes) and pressure_fraction (three nondecreasing integers 0..254). The factor in boost is (256+fraction)/256. This is a calibration interface, not a recommended calibration. No hardware pressure model or specific enrichment targets are supplied.

## Verification and next work

Independent host models passed 8,192 pressure-factor scale vectors and 1,464 selection vectors. Source anchors: one WOT branch, one WOT lookup, one MAPFAC lookup, two factor consumers; WOTENR shape confirmed for both B4CC variants. Actual assembled binary, instruction-level results, fuel pressure compensation timing, stock vs boost boundary continuity, fuel modifier arithmetic and injector scheduling remain unvalidated. CI not run; manual smoke targets the cumulative stage. Do not flash to an engine ECU.

Next: knock control and final scheduled ignition audit, transient pressure/delta-MAP, diagnostics, and full regression. Recheck all protective paths before any engine use.
