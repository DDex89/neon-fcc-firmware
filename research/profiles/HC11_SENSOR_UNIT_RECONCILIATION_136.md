# HC11-136 — sensor unit reference reconciliation

2026-12-06. Register preflight 378 researchDeltas. Following HC11-135. Read-only documentation and arithmetic review.

Sources: FCC docs/en/engine_control.md blob aed17eb319546ce80c6ebeb7f6fa975654810947; SBEC3 docs/en/calibration.md blob 98ad38ad6fc4a1f1779467d064f047869ff2d1be; SBEC3 CAL-UNITS-15 docs/en/05269854-calibration-units.md blob 856afeeef9680563e2d197b2449b15347fcc007e. Existing CAL-UNITS-15 already compares all 256 rounded pressure codes (52 differences, maximum 1 kPa); do not repeat or recount. Existing bench sensor electrical, VBAT estimator, MAP uncertainty and FCC ADC consumer work retained in separate scopes.

The documented FCC diagnostic pressure coefficient 105/256 is 0.41015625 kPa/count, and the SBEC3 nominal calibration coefficient 1/2.428 is approximately 0.4118616145 kPa/count. The first is 0.4140625 percent lower relative to the second. Evaluated 256 abstract raw coordinates in session: continuous nominal difference increases linearly from zero to 0.4348679469 kPa at code 255; endpoint representations 104.58984375 and 105.0247116969 kPa. These are nominal unit arithmetic, not an independent device oracle or measured sensor error. Diagnostic and live acquisition variables must not be treated as interchangeable.

Temperature convention raw minus 128 degrees C is documented in both architectures and previously covered; no repeat. Retain voltage and TPS provenance and physical transfer as separate requirements rather than infer identical electrical scaling. Latest parallel ADC consumer start/run selection evidence retained separately, no new native coverage claimed.

G6/G7 PARTIAL, F02/G8 OPEN, G9 DEFERRED. Historical HC11 77 leaf paths / 513371415 assertions unchanged. No new emulator or firmware execution. No core, model, calibration, CI or hardware changes.
