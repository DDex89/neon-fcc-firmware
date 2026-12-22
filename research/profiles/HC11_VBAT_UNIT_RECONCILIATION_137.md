# HC11-137 — VBAT nominal unit and evidence reconciliation

2026-12-06. Register preflight 380 researchDeltas. Following HC11-136. Read-only documentation and arithmetic review.

## Sources
- SBEC3 docs/en/calibration.md, blob 98ad38ad6fc4a1f1779467d064f047869ff2d1be.
- ReCore docs/en/calibration.md, blob 14203617d483d1ee2cdec164b6661452d086ce53.
- FCC docs/en/ccd_and_link.md, blob e06424a777deabea8fb43cb63ddcec83c5ce79d5.
- Bench validation/nominal_2026-12-05/S02_passive_loading_thermal_budget.md, blob 51df88e913e29d1faab44b2373b3c4c2a33044d6.

SBEC3 and ReCore documentation agree on nominal voltage unit names volt16 (count/16.19 V) and volt51 (count/51 V). The corresponding nominal resolutions are 61.7665225448 and 19.6078431373 mV/count; eight-bit endpoints are 15.7504632489 and 5 V. The nominal scale ratio is 3.15009264978. These are arithmetic representations, not a physical divider measurement, ADC accuracy claim, or confirmation of a particular live producer. The shared documentation is not independent hardware evidence. FCC documentation identifies battery and target charging voltage telemetry but the retrieved evidence does not independently establish its exact voltage scaling. Do not promote the SBEC3 coefficient to all FCC variants by analogy.

Reuse BENCH-VBAT-ESTIMATOR-20261205 (3993 historical synthetic distributions, 10359 assertions), existing passive network and ADC consumer evidence. None establishes absolute ECU voltage transfer. CAL-UNITS-15 and CAL-SCALARS-16 retained with their original scope; no repeat or recount. Targeted searches were not exhaustive.

## Disposition
SBEC3/ReCore nominal unit definitions agree; FCC absolute VBAT scale, per-variant source provenance, and physical transfer remain OPEN. No change to any controls or telemetry. F02/G8 OPEN; G6/G7 PARTIAL; G9 DEFERRED. Historical HC11 77 leaf paths / 513371415 assertions unchanged. Zero new runtime or native coverage. No firmware, model, calibration, core, CI or hardware changes.
