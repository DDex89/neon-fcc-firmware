# F02 — nominal O2 diagnostic display representation across FCC families
Date 2026-12-06. Preflight ECU-Test-Bench 55001fc6f92b8fdc680c7ad616b2dfa052894ce8..d96e6dbbdaa4e8b9149e144f66c6ddf4ca8deb99: 14 commits, nine changed paths; registry blob 513a8822d5c4669aa9229e8c7ef22df74d7f1c7e. HC11-129/130 reused, not rerun. Targeted indexed searches across eight automotive repositories and narrower FCC/SBEC3/ReCore searches. Existing family feature documentation establishes the representation distinction; no equivalent complete mathematical display sweep found in returned results. Search is not exhaustive.

## Documented basis and scope
FCC docs/en/code_bases.md blob 5d103594dd486fde5081fb1504edff550624a670 and annotations/bases/B4C2/routines.md blob 0123d43dee3ca44e7e7c99b4872b361830a780ab describe diagnostic display voltage as raw in B4C2, scaled in B559/B4F3/B4CC. This report concerns read-only offline interpretation of nominal display values only, not oxygen feedback, actuator or emissions behavior, live diagnostic access, sensor transfer calibration or firmware changes.

For a synthetic raw code x in [0,255], compare the two documented representation models. For scaled model assume nearest rounding with upward tie convention, coefficient 1005/256 and documented saturation from 65. The reported physical display unit is 5 mV/code. This is a conditional documentation-derived model, not native execution or independently established physical voltage. Tie convention is an explicit assumption. Equal raw codes across families need not mean equal physical voltage.

## Arithmetic result
Executed isolated JavaScript across 256 raw codes. Checked two equivalent quotient/rounding expressions, byte range, scaled >= raw, monotonicity (255 adjacent pairs), nearest-rounding error for 65 unsaturated codes. 1088/1088 predicates PASS, zero failures. The two expression forms share assumptions and are not an independent target oracle.
- 65 unsaturated raw codes; 191 saturated codes in the scaled model.
- Maximum modeled display difference 950 mV at raw code 65. At raw code 40, modeled displays 200 versus 785 mV; not a measured sensor voltage difference.
- Saturated scaled display is many-to-one and cannot uniquely recover the original code. Preserve native code, family, representation and measurement unit separately in offline records. No automatic correction of existing logs or reinterpretation of unknown-family data.

## Disposition
PASS_CONDITIONAL_DOCUMENTED_DISPLAY_ARITHMETIC. Native rounding, actual diagnostic data, sensor physical voltage and calibration remain unqualified. No new native/physical coverage; no firmware, model, calibration, XDF, CI or hardware changes. F02 OPEN; S01 OPEN. Prior feature and family reports remain authoritative for their respective scopes.
