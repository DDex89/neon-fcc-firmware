# FCC Enhanced Alpha 5007033 — six-point pre-engine audit

Audit target: exact published 60,928-byte 5007033-FCC-Enhanced-Alpha-PROVISIONAL-BENCH.bin, SHA-256 248750deaa471a466f95bb2b6dc68ac8573b293ca7693311614812809f9094f9. [Read-only CI run 46328323929](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46328323929) completed successfully without rebuilding the ROM. CI was restored to manual-only. No firmware or calibration change was made. A successful audit job means the experiments ran, not that all behaviors are acceptable.

## 1. Instruction timing

The [timing profiler](../tools/timing_verify.py) counts E-clock cycles for each supported opcode executed by the existing limited interpreter. Timing reference: Motorola M68HC11E Family Technical Data, instruction set; [instruction table](https://www.cs.uaf.edu/2007/fall/cs441/proj1notes/sawyer/inst.html). The 14,115 regression cases ran successfully. Actual observed ranges (not whole-ECU WCET), times at assumed 2 MHz E-clock:

| Entry | Function | Min/max cycles | Max us | Max masked cycles in trace | Isolated stack bytes |
|---|---|---:|---:|---:|---:|
| E8DF | MAP live | 127/141 | 70.5 | 0 | 10 |
| E8E2 | MAP BARO | 119/133 | 66.5 | 0 | 10 |
| 8A95 | Running fuel entry | 637/771 | 385.5 | 0 | 12 |
| DB03 | Spark lookup | 373/476 | 238 | 0 | 12 |
| 705E | Pressure gate | 37/125 | 62.5 | 92 | 2 |
| 7402 | WOT dispatcher | 29/471 | 235.5 | 0 | 12 |
| DC8D | MAPFAC update | 85/379 | 189.5 | 12 | 7 |
| DCB2 | MAPFAC scale | 69/211 | 105.5 | 0 | 14 |
| DD76 | Knock lookup | 66/259 | 129.5 | 0 | 8 |
| DDAA | Final spark ceiling | 53/64 | 32 | 0 | 5 |
| DE0A | Transient delta | 91/103 | 51.5 | 98 | 9 |
| DE5B | Transient main filter | 49/152 | 76 | 152 | 7 |
| 1412 | Diagnostic ADC conversion | 243/257 | 128.5 | 257 | 12 |
| FDDA | PID 0B handler | 14/14 | 7 | 0 | 0 |

The test starts at selected entries, sometimes without an artificial caller frame, and ends at the designated continuation. Masked cycles reflect initial test I flag and modeled instructions, not all surrounding critical sections. In particular, a trace with initial I=0 is not evidence that a real ISR is interruptible. ADC waiting, reset, actual nested interrupts, hardware timing, complete ISR deadlines, and untested paths are outside these results. Confirm actual oscillator/E-clock and memory wait states. FDIV costs 41 cycles and MUL 10 cycles. No whole-controller timing certification.

## 2. Stack

Stock reset loads SP=$04FF. Last named stock RAM byte DebugTemp4Counter is $04C4. Nominal region above it $04C5–$04FF: 59 bytes, subject to indirect access verification. Maximum isolated test depth 14 bytes, with entry conventions described above. A single standard HC11 interrupt hardware frame is 9 bytes; arithmetic 14+9=23 is an illustration, NOT worst-case total. Original vectors include crank, cam, timer/dwell, knock, speedometer, and traps. The static source contains interrupt-mask changes and indirect JSRs. The test interpreter does not deliver interrupts or execute the entire main/ISR call graph. A complete call/return and nested-interrupt stack bound remains a release blocker. No claim of 36 bytes guaranteed spare.

## 3. Closed loop — BLOCKER

Actual BIN execution at $48E7 with existing closed-loop flag set, varying only pressure and WOT flag, reaches $497C (O2_UsingFeedback) when WOT=0 and $4972 (O2_StopUsingFeedback) when WOT=1, for MAP16=255,256,300 (104.59,105.0,123.05 kPa). The full feedback/update loops were not executed; this proves a reachable decision path, not observed fuel trim on an engine. The current WOT enrichment dispatcher does not force the stock WOT flag. Stock MAPLIM=255 and MAPDEC=41, so the clipped MapValue cannot exceed the MAPLIM threshold. Adaptive-cell update/consumption and correction state therefore need independent review. Required next design: explicit pressure-aware open-loop and adaptive-update gating; preserve independent throttle flag semantics and verify transitions, stale corrections and reset/limp behavior. Do not merely force WOT globally. No correction is present in published BIN.

## 4. Table seam — BLOCKER

Across all 256 normalized RPM coordinates, executed fuel and spark table entry paths at MAP16=255 vs 256. Base fuel intermediate +0.3818..0.4503%; WOT multiplier +7.6687..8.3650%; HOT spark -1.5..-1.0 degrees; WOT spark -12..-7 degrees. MAPFAC zero-vacuum Q8 factor 254 -> 258 (+1.5748%). These are separate lookup/intermediate outputs, not measured AFR or complete scheduled ignition/pulse width. Matching fuel overlap row is insufficient for whole-system continuity. The seed spark map uses the lower OEM HOT/WOT values, causing WOT discontinuity; the final spark ceiling is an additional independent constraint. Verify a separately calibrated transition, including mode hysteresis, interpolation, actual output schedule and fuel pressure assumptions before engine operation.

## 5. Legacy pressure consumers — BLOCKER

All 37 original B4CC code files scanned: 170 direct references across 23 files: MapValue 109, BaroPressure 36, MapPrevious 12, MapVolts 6, MAPRescaledfor3D 4, ObdMapValue 3. See [complete inventory](alpha_map_reference_inventory.md). These counts describe the stock source, not unmodified references remaining in the patched ROM; aliases, indirect addressing and derived values are excluded.

- Fuel: $8665 legacy signed delta of previous/current clipped MAP loses changes above 255; other decel, BARO correction, load, cranking and adaptive paths require classification. Q11.5 history users patched by Transient16 must be checked against every remaining reference.
- Spark/knock: remaining 8-bit correction paths and activation thresholds must be audited independently from the new maps. In particular, stock 5007033 DLTKNK is a single-point raw 254. CalculateKnockRetard_MM adds AverageKnockVolts to this value, saturating at 255 on carry, then stores KnockSensorThreshold. Crank code subtracts the threshold from 8-bit KnockVolts and takes the no-knock path on BLS. At a background of at least 1 the threshold is 255, so no 8-bit sample can strictly exceed it. The stock knock-background RPM window (KNARPM=$FD, KNARPX=$FE, strict boundaries) is effectively closed; coolant and charge thresholds also restrictive. Expanded retard tables do not establish effective detection. Do not infer working knock protection or prescribe a replacement threshold without actual sensor/background measurements.
- Cut/recovery: pressure gate added, but other legacy decel and limp/rev decisions (including $FD17/$FD9F) still consume clipped load; verify intended conditions, signed math, aliases and fault transitions.
- EGR, idle, throttle/AC, cruise, OBD/CCD and freeze-frame: determine which are intentionally bounded stock thresholds and which require an extended value. Do not globally replace MapValue with MapPressure16: units and contracts differ.

Source inventory and selected high-risk dataflows complete; exhaustive indirect-reference resolution and whole-ECU control-flow proof remain open.

## 6. XDF

Original 122-entry XDF: CI independently matched exact reference hash, 122 address spans, 1,616 bytes and nonoverlap, tested unchanged finalization, one scalar edit, rejection of a code edit and a curve ordinate edit. Added a separate Rev B definition and corresponding manifest for the SAME published Alpha BIN: 145 editable entries, 1,639 bytes, 20 slope curves. 23 additional stock scalars cover knock background/activation, PTE, cranking unload, leanout, limp/decel cut and adaptive memory. All additional raw bytes were independently compared against the original calibration source and exact published binary; address uniqueness and manifest originals checked. Original 122-entry definition preserved. Use Rev B manifest with Rev B definition. No firmware patch, no new tuning recommendations. Rev B was produced after the CI audit; its added fields have not been exercised through actual TunerPro GUI or the CI finalizer mutation suite. The existing finalizer remains generic. See [Rev B XDF](../engine-test/alpha-5007033/FCC-Enhanced-5007033-Alpha-RevB.xdf) and [Rev B manifest](../engine-test/alpha-5007033/calibration-manifest-RevB.json).

## Release decision

Published Alpha remains bench-only. Three observed issues (boost closed-loop decision, spark seam, knock threshold saturation) block engine-validation progression, along with unbounded whole-ECU timing/stack and missing hardware calibration. No live-engine use approval. Future fixes must be made on a separate candidate, regression-tested and bench-validated. The original binary remains byte-identical; no automatic CI enabled.
