# FCC Enhanced 255 kPa — selected machine-code verification

Successful CI [46321447551](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46321447551) at source commit da0f7186ea7f8186e91891b9edaffef1fcd07c2a.

## Changes after the previous build regression

- Pressure16 checks pressure at the common running-engine decision entry $705E before all existing deceleration and fuel re-enable paths, once per invocation. The original stopped-engine early return is retained. This is not proof of a hardware-independent cutoff or of correct behavior in every engine state.
- WOT and knock dispatch read a single pressure word rather than testing one sample and loading another. MAPFAC publishes the legacy factor and boost selector in a short interrupt-masked section; the main-loop stability monitor uses a coherent MAP/history snapshot.
- PID 0B uses the original independent ADC diagnostic refresh at $1412, preserving engine MAP16, the original ISO response, and legacy saturated ObdMapValue. A separate kPa cache uses candidate RAM $046B. No extension PID or nonstandard units. Freeze-frame MAP remains legacy. Additional permanent candidate RAM total: five bytes.
- The reset initializes the new state; the original reset also clears the high RAM range above $0438 through the stack region. Previous claim that the only RAM clearing was through $02FF was incomplete.
- Main source still uses synthetic example-255 profile and intentionally restrictive pressure fixture.

## Results

| Part | Instruction cases | SHA-256 |
|---|---:|---|
| 5007033 | 14115 PASS | 21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf |
| 5269718 | 14115 PASS | 62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef |

Both passed source overlay, VASM assembly, stock SHA-256 check, guarded ROM difference checks, checksum verification and mathematical model tests. The limited independent decoder runs instructions directly from actual ROM bytes and rejects unsupported opcodes. It covers MAP conversion, separate ADC diagnostics and PID response, common pressure gate, transient delta/filter, fuel entry, original interpolation, spark/WOT/knock dispatch and final spark ceiling, and MAPFAC publication/scaling. The single-point OEM knock curves in 5269718 required an oracle correction only; no firmware change was needed.

Reported main extension: 1152/1524 bytes, 372 bytes remaining by the builder's non-FF span. MAP conversion: 73/307 bytes. Maximum observed isolated stack use: 14 bytes, not the full worst-case stack usage. The interpreter is not a hardware simulator, does not deliver interrupts, and does not model peripheral bus timing or clock cycles. No engine/vehicle/ECU testing was performed. The previous full build regression covers the earlier revision, not every new source change. This run covers both current full 255 kPa targets.

## Release gate

Only isolated-bench pre-alpha images may be distributed. Engine calibration, actual ADC transfer, warm reset BARO, real ISO/SCI communications, output timing, full-stack and ISR worst cases, and all hardware/fault states remain open. The 255 kPa diagnostic range is not a safe operating target; the synthetic cutoff is ~104.6 kPa absolute. The extended spark/fuel data are test fixtures. See [bench-test instructions](../test-binaries/README.md). No engine-ready release.
