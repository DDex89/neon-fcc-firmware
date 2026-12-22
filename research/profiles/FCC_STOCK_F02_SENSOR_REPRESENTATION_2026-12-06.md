# F02 — ordinary sensor measurement and display representation reconciliation
Date 2026-12-06. Bench preflight 1ed1b7ad56b7cdd906bba0e6d76bfd428f496e22..d95911d1b3d95dff40130efa980951693e52ec9b: four commits, four changed paths. Register blob cbeab78e8e6ea930abfa0482882ba2e208017e25. Targeted indexed searches in eight automotive repositories; not exhaustive. HC11-129/130, F02 O2 display, FCC ADC reference suite, TCC-18/19 and SBEC3 MAIN-65 reused without rerun. Parallel measurement evidence v2 remains separate.

## Evidence and representation
FCC documentation: [diagnostic reference](https://github.com/DDex89/neon-fcc-firmware/blob/main/docs/en/diagnostics.md) blob a97520b107406cb4ad4e023689cdf88e134e32fb; [routine annotations](https://github.com/DDex89/neon-fcc-firmware/blob/main/annotations/routines.md) blob 4a8f84a9a6b5ad393f0354fd6e9eade27d3ea9b9; [family differences](https://github.com/DDex89/neon-fcc-firmware/blob/main/docs/en/code_bases.md) blob 5d103594dd486fde5081fb1504edff550624a670. Indexed search found named diagnostic entries for coolant, MAP, intake temperature and throttle in all four family source trees. This verifies indexed presence only, not identical bodies, support on every variant, or execution. B4CC documentation supplies the following nominal semantics.

| Quantity | Bench external observation | FCC documented nominal representation | Remaining boundary |
|---|---|---|---|
| MAP | voltage in mV; pressure via measured sensor curve | internal pressure count distinct from diagnostic integer kPa; nominal scale 105/256 kPa/count | family-specific rounding and sensor curve unverified |
| BARO | no dedicated Rev A acquisition channel | nominal pressure count; separate atmospheric pressure quantity, not live manifold voltage | independent pressure reference and exact variant semantics OPEN |
| TPS | voltage in mV | diagnostic uses last throttle voltage code | actual angle, learned closed position, normalization and family lifecycle OPEN |
| ECT | voltage in mV | diagnostic uses unfiltered coolant temperature representation, not ADC voltage | thermistor transfer and native boundaries OPEN |
| IAT | voltage in mV | diagnostic uses unfiltered charge-air temperature representation, not ADC voltage | thermistor transfer and native boundaries OPEN |
| VBAT | external voltage in mV with nominal divider | battery acquisition code documented, absolute voltage conversion not established by inspected material | exact per-family conversion and calibration OPEN |
| O2 | separate upstream/downstream voltage in mV | B4C2 raw versus scaled other families | previous F02 display model retained; physical voltage OPEN |

Bench MAP reference: validation/nominal_2026-12-05/map_uncertainty/README.md blob 4ef21cf3c3254bad884bf9ddbbad543c78d0822d, including no dedicated BARO channel. FCC enhanced documentation map16.md and pressure16.md describe nominal pressure units; this is supporting documentation, not proof of stock execution. Bench synthetic curve is not a real sensor transfer curve. SBEC3 MAIN-65 blob 24b2e49816837f72d1168188d1e4d674d5f62947 supplies prior temperature inverse-domain evidence, not FCC proof. Do not repeat its 66048-input suite or transfer its endpoint behavior by assumption. The FCC B4F3 separate routines annotation path was not found; indexed named entries supply limited presence evidence.

## Nominal pressure display rounding ambiguity
For the documented pressure count basis alone, compare rounding down and nearest integer (ties upward) for 256 abstract input counts, not a claim about either actual implementation. Isolated JS enumeration: 128 differing display values, difference at most 1 kPa; rounding-down maximum loss 0.99609375 kPa, nearest maximum absolute error 0.5 kPa; 105 versus 106 distinct outputs. Nominal endpoint 104.58984375 kPa is a representation endpoint, not physical sensor range. No previous pressure suite rerun and no native or physical checks. This is a conditional representation comparison, not a new verified firmware behavior.

## Disposition
Documentary six-domain reconciliation plus reused O2; seven rows. Four named diagnostic items have indexed presence across four families (16 presence records, not full body comparisons). Keep external voltage, internal engineering count, displayed engineering value and sensor transfer identity separate. No guessed battery or TPS physical scale, no assumption of identical family semantics. F02 OPEN, S01 OPEN; physical deferred. No changes to firmware, emulator, calibration, XDF, CI or hardware.
