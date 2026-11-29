# FCC Enhanced 255 kPa — experimental bench-test images

**PRE-ALPHA — ISOLATED ECU BENCH ONLY. DO NOT INSTALL IN A RUNNING VEHICLE OR CONNECT TO AN ENGINE.** These two images are for volunteers who can test a spare/recoverable FCC controller on a bench. Passing assembly and isolated instruction tests does not prove safe engine control.

## Images and provenance

| File | Original calibration | SHA-256 |
|---|---|---|
| [5007033-FCC-Enhanced-255-BENCH-ONLY.bin](5007033-FCC-Enhanced-255-BENCH-ONLY.bin) | Mopar Performance SOHC, manual, B4CC | `21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf` |
| [5269718-FCC-Enhanced-255-BENCH-ONLY.bin](5269718-FCC-Enhanced-255-BENCH-ONLY.bin) | Chrysler Racing DOHC, manual, B4CC | `62598894ced362a8bbfce6e9a8399583c20c3a35a6258714188823d5220873ef` |

Each file is 60,928 bytes, the original reconstructed address window $1200–$FFFF, not a full 64 KiB device dump. Use only a programmer and address mapping appropriate to the exact FCC hardware and original image format. Do not assume compatibility with another part number, automatic transmission, SBEC3, or a different memory layout. Do not write the internal EEPROM window as if it were external ROM. Verify a complete original backup and a recovery path before any programming. Compare the image hash before use.

Tested source: [da0f7186](https://github.com/DDex89/neon-fcc-firmware/commit/da0f7186ea7f8186e91891b9edaffef1fcd07c2a). [CI run 46321447551](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46321447551) built both images with the original pinned VASM revision and executed 14,115 selected machine-code test cases per image (28,230 total), including actual original interpolation helpers. All passed. The earlier 17 original / 34 Enhanced assembly regression was run on a previous source revision; the current two images were rebuilt and checked individually for the allowed ROM differences and checksum. The independent decoder is a limited instruction interpreter, not a complete 68HC11/ECU emulator. Its observed 14-byte stack use is only for isolated test paths, not total worst-case stack depth or interrupt nesting. No real ECU, vehicle, physical sensor, scanner transport, or cycle timing has been validated by the maintainer's automated tests.

## Calibration and limitations

- Main sensor range is nominally 0–254.707 kPa absolute (621 legacy pressure counts); OBD Mode 01 PID 0B rounds to 255 kPa. These are **absolute** pressures, not gauge boost.
- Synthetic example-255 profile: ADC 26–230; slope_q8 780, offset_q8 -20280, pressure cap 621. This is not a measured transfer curve for a particular MAP sensor. At ADC values outside the fixture range a sensor fault may be indicated.
- Default independent absolute fuel-cut threshold is 255 internal counts (~104.59 kPa absolute), **not 255 kPa**. This is intentionally restrictive. The timed and instantaneous gauge thresholds do not permit engine operation above that absolute threshold. Do not use these images as a turbo calibration or adjust the protections to make a car run.
- Extended fuel/WOT tables are placeholders; extended spark map and advance ceiling are synthetic zero fixtures. Knock response, injector duty, BARO validity on warm reset, transient behavior and physical timing are unvalidated.
- Standard PID 0B now uses the original diagnostic ADC sampling path and an independent cache; no custom scanner protocol is required in principle. Actual ISO communications and scanner compatibility are still to be tested. Legacy ObdMapValue and freeze-frame MAP retain their original 8-bit count format (saturating at ~104.6 kPa); not every SCI or freeze-frame channel reports full-range MAP. Other legacy load algorithms may still saturate. Five candidate additional RAM bytes are used; actual indirect RAM usage and full stack margin remain to be verified.
- Pressure is checked at the common running-engine main-loop gate, before the stock cut/re-enable decision. This is not a hardware-independent emergency cutoff and does not prove protection in every startup, fault, or interrupt state. A sensor failure may cause an unexpected cut. Actual fuel delivery and ignition scheduling must never be assumed safe.

## Bench safety and test procedure

Use a spare ECU with a fused/current-limited supply, a known-good recovery setup, and **injectors, ignition coils, fuel pump, relays, and other physical actuators disconnected**. Use only appropriate passive test loads and measurement equipment. Keep the bench separated from a real engine and vehicle harness. Do not rely on a software cutoff for personal or equipment safety. Risks include permanent loss of ECU function, corrupt configuration, erroneous pulse widths/ignition timing, false sensor data, unexpected fuel cut, fire or engine damage if used outside the bench.

1. Record original part number, hardware revision, original backup hash and programmer/address format. Confirm the stock ECU operates on the isolated bench. Compare baseline reset/current consumption, communication and output traces.
2. Verify the downloaded image size/hash and correct part number. Program only after validating backup/recovery and correct memory mapping. Power cycle with all actuators disconnected; observe current draw, reset/watchdog behavior, and communication. Stop on unexpected current, repeated resets, or loss of recovery access.
3. With an appropriate isolated sensor simulator, exercise the synthetic MAP ADC range and observe PID 0B during key-on/engine-off, then with simulated crank signals. Check monotonicity, saturation, stability at fixed inputs, and consistency against the nominal formula. Check that the separate engine MAP sample is not overwritten by diagnostic polling.
4. Simulate only electrical crank/cam and other sensor inputs, without an engine. Observe outputs with a scope or logic analyzer and passive loads. Compare to the original ECU at identical conditions. Record injector pulse widths, spark timing signals, resets, missing pulses and timing jitter; no live fuel or ignition.
5. Exercise pressure-limit, MAP sensor fault, invalid BARO, reset, and recovery cases using simulation. Verify that cut/hold/re-enable behavior agrees with the documented fixture. Stop if any unexpected output or unsafe state occurs; restore the original firmware.
6. Submit reproducible evidence in [Issues](https://github.com/DDex89/neon-fcc-firmware/issues): image hash, part number, bench setup, input sequence, observed vs expected behavior, raw scanner logs and scope traces if available. Remove personal information. Clearly identify test conditions and whether the result is repeatable.

Do not perform road, dyno, or live-engine tests with these images. A future engine-calibrated release requires separate sensor characterization, full ISR/stack and hardware validation, a conservative calibrated fuel/spark model, and a separate release decision.

## Verification references

- [Build regression](../docs/verification_ci.md) — earlier source revision.
- [Current opcode verification](../docs/verification_opcode.md).
- [Opcode verifier source](../tools/opcode_verify.py).
- [TODO](../TODO.md).
- [Russian testing instructions](README.ru.md).
