# F02 — nominal temperature and voltage unit reconciliation
Date 2026-12-06. Bench preflight 21e823d7a3582cbb0f31e02b8931f9b8902fcf76..8c8ac9ca4b825223b97af6cddd5813fa334be8ab: 11 commits, seven changed paths. Register blob 8624aa2ca95fcd491c0733701225eb821b83f82f. HC11-131, B04 temperature-source work and CPU16 accounting retained without rerun. Targeted indexed searches across eight automotive-related repositories, not exhaustive. Existing SBEC3 CAL-UNITS-15 and MAIN-65, FCC F02 sensor representation and analog budget reused.

## Nominal voltage representation
SBEC3 docs/en/calibration.md blob 98ad38ad6fc4a1f1779467d064f047869ff2d1be and ReCore corresponding blob 14203617d483d1ee2cdec164b6661452d086ce53 give identical nominal unit definitions: volt16=x/16.19 V, volt51=x/51 V, tempc=x-128 C. Both describe these units as shared with FCC 1995. This is a documentary nominal convention, not proof of an exact FCC battery acquisition coefficient or physical voltage. FCC calibration comments include an approximate Battery 0..16.2 V axis; the axis label does not establish byte conversion. CAL-UNITS-15 blob 856afeeef9680563e2d197b2449b15347fcc007e keeps corrected voltage and raw acquisition distinct and physical volts unverified.

| Domain | Nominal conversion | Step | Mathematical endpoint for unsigned byte |
|---|---|---:|---:|
| volt16 | x/16.19 V | 61.766523 mV | 15.750463 V |
| volt51 | x/51 V | 19.607843 mV | 5 V |
| Bench VBAT | nominal input-referred ADC conversion, 4.9 divider | .6125 mV | not an 8-bit ECU domain |

Bench source analog_config.h blob 3dafa161fad189e8ddba7c0fab7ad4192d0f49f7. Steps are not accuracy specifications. Per-family FCC physical voltage transfer OPEN.

## Temperature display convention
FCC docs/en/engine_control.md blob aed17eb319546ce80c6ebeb7f6fa975654810947 documents internal x-128 C and approximate MP Tune display 1.797*x-200 F. Exact Fahrenheit is 1.8*x-198.4. Legacy minus exact is -1.6-.003*x F. At x=0..255 the legacy display is lower by 1.6..2.365 F (0.888889..1.313889 C). 122 codes differ by more than 2 F. Examples: x=88 gives -40 vs -41.864 F; x=128 gives 32 vs 30.016; x=148 gives 68 vs 65.956; x=218 gives 194 vs 191.746; x=255 gives 260.6 vs 258.235. These are representation differences, not measured sensor errors.

Isolated JS enumerated 256 codes, three predicates per code: difference identity, negative sign, exact Celsius round trip (tolerance 1e-10). 768/768 arithmetic predicates PASS, zero failures. No repeat of SBEC3 MAIN-65 inverse display sweep.

## Temperature table applicability
FCC engine-control documentation identifies two coolant/intake pull-up-range lookup tables TMPTL1/TMPTL2 and separate ambient/battery TMPAMB. Indexed search finds corresponding references across the four FCC source families, not proof of identical payloads. Existing 17-image calibration comparison retained. SBEC3 CAL-UNITS-15 documents identical cold/hot curve payloads for selected 05269854 and 04887050 only; no transfer to FCC or other SBEC3/ReCore variants by name. Actual thermistor characteristics, range identity and family-specific calibration applicability remain OPEN.

## Disposition
DOCUMENTARY_NOMINAL_UNITS_AND_CONDITIONAL_TEMPERATURE_ARITHMETIC_PASS. F02/S01 OPEN; physical deferred. No firmware, model, calibration, XDF, CI or hardware changes. Zero new native coverage. Further work should use actual family-specific calibration evidence or measurements rather than arbitrary display formula sweeps.
