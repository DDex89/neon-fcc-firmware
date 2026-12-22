# Nominal TPS and ECT/IAT network arithmetic — 2026-12-05

Source pin: ECU-Test-Bench 29b0bafdedb2365eed29d79c12f6b2f0677fc002. Reviewed firmware/WIRING.md, hardware/REFERENCE_CIRCUITS.md, studio/Studio/SensorProfile.cs, studio/Studio/AnalogCalibration.cs, studio/Studio/MapAnalogCalibration.cs, studio/README.md, studio/tests/ProtocolChecks/Program.cs and validation/REV_A_READINESS_62.md. FCC main inspected at df00d3591c12704d6bc3779eacc268f9ab744c80 for named sensor reports, not exhaustive source review. Register contained 264 entries at initial review.

## Executed independent ideal-network calculation
TPS documented series chain: 560 ohm, 5 kohm potentiometer, 560 ohm. 101 wiper positions; illustrative references 4.75, 5.00 and 5.25 V; hypothetical purely resistive loads 100 kohm, 1 Mohm and unloaded. These are sensitivity inputs, not verified ECU characteristics or approved operating limits. Thevenin equivalent compared with independent nodal conductance equation; monotonic and loaded-versus-unloaded checks. 909 TPS points and 101 nominal rheostat resistance points; 2928 assertions; zero mismatches. Maximum numerical difference 1.7763568394002505e-15 V. Maximum Thevenin resistance 1530 ohm. At ideal unloaded 5 V, endpoints 0.45751633986928103 / 4.542483660130719 V; maximum 1 Mohm loading error 4.526821244083656 mV; maximum 100 kohm loading error 44.72225961159948 mV. ECT/IAT documented nominal range 220..100220 ohm (shared circuit, not two independent measured channels).
Raw points: [results.json](results.json). Reproducible arithmetic: [calculate.mjs](calculate.mjs), run using Node.js. This script was evaluated using JavaScript in the current session, not a native FCC emulator or Studio runtime.

## Reuse and remaining evidence
Existing ProtocolChecks source already covers ascending MAP/TPS and descending ECT/IAT interpolation, inverse, missing/out-of-range data, draft profiles and curve provenance. No .NET compiler/runtime available in current execution environment; those tests were inspected, not rerun. No factory FCC curves supplied in Studio documentation. Resistance-to-temperature conversion requires actual thermistor curve, pull-up and reference; physical MAP requires measured sensor transfer curve. No inferred stock sensor calibration. Actual input impedance, protection leakage, tolerance, ADC/DAC accuracy and physical voltage conditions remain unmeasured. No FCC algorithm, firmware, calibration, hardware or CI change. BENCH-READINESS-62 and BENCH-NOMINAL-ANALOG-20261205 retained; no global unique-test total claim.

## TPS end-stop resistor tolerance arithmetic

The [pinned BOM](https://github.com/DDex89/ECU-Test-Bench/blob/4cc688b19133276ad1f5eaa3cbc7bddf3e2c93ae/firmware/BOM.csv) specifies two 560-ohm end-stop resistors at 1% and a nominal 5-kohm potentiometer without a tolerance. Evaluate all four independent resistor extrema at an ideal unloaded 5 V reference and fixed nominal track resistance. Lower end is Vref times lower resistance divided by total series resistance; upper end adds the track resistance to the numerator. The extrema are monotonic in the end-stop resistor values.

| Quantity | Nominal V | Minimum V | Maximum V |
|---|---:|---:|---:|
| Lower endpoint | 0.457516340 | 0.452941176 | 0.462091503 |
| Upper endpoint | 4.542483660 | 4.537908497 | 4.547058824 |
| Span | 4.084967320 | 4.077505219 | 4.092456784 |

Maximum absolute endpoint deviation from nominal is 4.575163399 mV. Four corner evaluations in JavaScript; no physical measurements. This is a partial ideal resistor-tolerance bound, not an acceptance limit or total uncertainty. Track tolerance, taper, loading, reference uncertainty, ADC error and physical component identity remain unresolved. Prior ideal-network results retained without rerun; no hardware, calibration, firmware or CI changes.

## Combined TPS resistor tolerance and illustrative loading

Reuse the preceding nominal network, documented end-stop tolerance and illustrative loads/references. With fixed 5-kohm ideal linear track, evaluate four independent 554.4/565.6-ohm end-stop corners, 101 equally spaced wiper positions, references 4.75/5.00/5.25 V, and hypothetical resistive loads of 100 kohm and 1 Mohm to return. A Thevenin calculation and direct nodal conductance calculation agreed on all 2,424 points (maximum absolute numerical difference 1.7763568394002505e-15 V; zero mismatches at 1e-12 V tolerance). All sampled characteristics were monotonic and did not exceed their corresponding unloaded value.

| Reference V | Load ohm | Maximum sampled absolute deviation from nominal unloaded characteristic, mV |
|---:|---:|---:|
| 4.75 | 100000 | 46.834097013 |
| 4.75 | 1000000 | 8.646794833 |
| 5.00 | 100000 | 49.299049487 |
| 5.00 | 1000000 | 9.101889298 |
| 5.25 | 100000 | 51.764001961 |
| 5.25 | 1000000 | 9.556983763 |

At 5 V the sampled lower/upper endpoint ranges are 0.450669003–0.459731571 / 4.514733098–4.524248563 V for 100 kohm and 0.452712929–0.461854420 / 4.535580255–4.544767452 V for 1 Mohm. Deviations compare to nominal unloaded voltage at the same reference and wiper position, not a fixed 5 V characteristic at every reference. Sample maxima are not continuous certified bounds. Actual input impedance, track tolerance/taper, leakage, reference uncertainty and physical ADC accuracy remain unmeasured. These illustrative passive-network calculations are not ECU operating or acceptance limits. No new firmware or emulator execution, calibration, CI or hardware change.

## Nominal external ADC tap RC settling

Use the [pinned reference circuit](https://github.com/DDex89/ECU-Test-Bench/blob/8caaaeb38769d10f998bb2d1c2a9bf71c4c1e084/hardware/REFERENCE_CIRCUITS.md) and existing nominal TPS Thevenin resistance. For a first-order ideal external RC tap, tau = (Rsource + 1000 ohm) * 100 nF, fc = 1/(2*pi*tau), and time to residual fraction e is -tau*ln(e). Divider source resistance is the parallel combination of its two nominal resistors. Ideal low-impedance source is a reference example, not a measured channel. The four cases and three residual fractions were evaluated in JavaScript; all 12 exponential residual consistency checks agreed within 1e-14.

| Source | Rsource ohm | tau us | fc Hz | 1% ms | 0.1% ms | 0.01% ms |
|---|---:|---:|---:|---:|---:|---:|
| Ideal low-impedance source | 0.000000 | 100.000000 | 1591.549431 | 0.460517 | 0.690776 | 0.921034 |
| TPS nominal maximum source resistance | 1530.000000 | 253.000000 | 629.070921 | 1.165108 | 1.747662 | 2.330216 |
| VREF divider | 5000.000000 | 600.000000 | 265.258238 | 2.763102 | 4.144653 | 5.526204 |
| VBAT divider | 7959.183673 | 895.918367 | 177.644470 | 4.125857 | 6.188785 | 8.251713 |

These are nominal external passive-filter calculations, not ADS1115 conversion latency, acquisition behavior, measured channel accuracy, ECU input behavior or acceptance limits. ECT/IAT source impedance depends on an unqualified external network; no absolute settling time assigned. Capacitor tolerance, source dynamics, parasitics, protection leakage and ADC input loading are excluded. No new functional execution, calibration, firmware, CI or hardware changes.

## ADS1115 documented conversion cadence

The [pinned WIRING.md](https://github.com/DDex89/ECU-Test-Bench/blob/2e819335f0293eaf9adbc9c96d6bcca86c20f69b/firmware/WIRING.md) and [CHANGELOG.md](https://github.com/DDex89/ECU-Test-Bench/blob/2e819335f0293eaf9adbc9c96d6bcca86c20f69b/firmware/CHANGELOG.md) document two independent four-channel single-shot ADS1115 acquisition state machines at 128 SPS per chip and a 4 Hz log. [TI SBAS444E, sections 5.5 and 7.4.2.1](https://www.ti.com/lit/ds/symlink/ads1115.pdf) specifies data-rate variation of +/-10% and approximately 25 us single-shot power-up. The manufacturer pages 5 and 18 were visually checked.

| Rate SPS | Conversion-only ms | Four conversions ms | Ideal per-channel cadence Hz |
|---:|---:|---:|---:|
| 115.2 | 8.680556 | 34.722222 | 28.8 |
| 128.0 | 7.812500 | 31.250000 | 32.0 |
| 140.8 | 7.102273 | 28.409091 | 35.2 |

Conversion-only arithmetic excludes single-shot wake-up, I2C transfers, polling, task scheduling, retries and fault handling; no measured refresh rate, channel simultaneity or latency bound is established. A 4 Hz log snapshot is not an ADC acquisition timestamp. Internal digital filter settling does not establish external passive-network settling before a conversion begins. Keep external RC response, converter integration and application publication latency separate. No ECU execution, physical measurement, firmware change or calibration change.

## Ideal sequential ADC channel timing comparison

Reuse the documented sequential four-channel acquisition on each independent ADS1115 and the conversion-rate arithmetic above. An ideal uninterrupted sequence at a fixed rate f has adjacent start (or completion) separation 1/f, first-to-fourth separation 3/f, and four-conversion duration 4/f. These are conversion-only illustrative quantities.

| Rate SPS | Adjacent separation ms | First-to-fourth separation ms | Four-conversion duration ms |
|---:|---:|---:|---:|
| 115.2 | 8.680556 | 26.041667 | 34.722222 |
| 128 | 7.812500 | 23.437500 | 31.250000 |
| 140.8 | 7.102273 | 21.306818 | 28.409091 |

For hypothetical simultaneous initial starts and uninterrupted conversions at opposite specified rate extrema, completion-time difference is 1.578282828 ms after the first conversion and 6.313131313 ms after the fourth. This comparison is not a bound on actual inter-chip skew: initial start offset, wake-up, bus operations, polling, scheduling and retries are excluded. The reported 4 Hz snapshot does not imply simultaneous acquisition of eight channels or provide per-channel acquisition timestamps. Preserve physical inter-channel timing qualification as OPEN. No new functional execution, calibration, firmware, CI or hardware changes.

## ADC host acquisition and nominal I2C occupancy

Read-only inspection of [main.cpp, pinned source](https://github.com/DDex89/ECU-Test-Bench/blob/91f78165ec771bbb848465ff64f0d2babaacf86f/firmware/ECU_Test_Bench_Alpha/main.cpp#L104-L129), blob a136d1635c44f58e3e89d69430c57d78cb50b19e, and its setup/loop (lines 365 and 390) confirms 100 kHz I2C, a first readiness-poll threshold of nine elapsed millis() counts after configuration write, explicit readiness verification, and a nominal delay(1) in the main loop. A successful sample timestamp is assigned with millis() after reading the conversion register, not at acquisition start or the midpoint of conversion. The threshold is a quantized software time condition, not a precise elapsed 9 ms physical measurement.

Assuming ordinary acknowledged 7-bit I2C transfers, one successful readiness read, no extra transfers, and ideal 100 kHz SCL: configuration write has four 9-clock byte groups (36 clocks); each 16-bit register read has five 9-clock groups (45 clocks), including the final NACK clock. Total per sample is 126 clocks or 1.260 ms; four samples per chip are 504 clocks or 5.040 ms; eight samples on the shared bus are 1008 clocks or 10.080 ms. These are bus occupancy calculations, not acquisition cycle times. START/STOP timing, actual SCL, bus contention, clock stretching, driver processing, polling and scheduling are excluded. Chip conversions can overlap; do not add shared-bus occupancy to each chip's independent conversion time indiscriminately. The physical end-to-end delay and actual inter-channel skew remain unmeasured. No new firmware execution, changes to firmware, calibration, hardware or CI.

## ADC measurement validity versus temporal alignment

The documented [ADC diagnostics protocol](https://github.com/DDex89/ECU-Test-Bench/blob/67b33a69ad7fe42592bc0457b56295df6e617da7/firmware/COMMUNICATION.md), blob b43669f682f37a8953e9a6a5dda622d727c2e51d, and adc_diagnostics.h blob b192b86bcd43ca00aba00ed4f72873a1da5f250f distinguish missing, stale, digital-code-limit and valid readings. Invalid nominal telemetry is NaN; correction requires valid readings and an applicable calibration record. Validity is not simultaneous acquisition or analog accuracy. For a hypothetical linear voltage ramp, the absolute difference due solely to time separation is abs(slope)*delta_t. Reuse the ideal nominal first-to-fourth separation of 23.4375 ms from the preceding sequential-conversion calculation.

| Illustrative slope V/s | Difference mV |
|---:|---:|
| 0.1 | 2.343750 |
| 0.5 | 11.718750 |
| 1 | 23.437500 |
| 2 | 46.875000 |

These are illustrative metrology calculations, not actual sensor slopes, acceptance limits or measured timestamp error. Preserve the distinction between sample validity, publication cadence, temporal alignment and physical calibration. No new firmware execution, changes to firmware, calibration, hardware or CI.
