# Main Enhanced diagnostics — standard PID 0B (B4CC, bench only)

Main version supports up to 255 kPa absolute on the standard ISO 9141 / SAE J1979 Mode 01 MAP PID 0B. Pressure remains in full MAP16 internally. The builder limits the maximum configured pressure to 621 nominal legacy counts (621 x 105/256 = 254.70703125 kPa), which encodes as 255 kPa on the scanner. The example-255 sensor profile is synthetic; real sensor calibration remains necessary. This range is not a safe operating boost limit.

The original PID 0B table pointer at $1B00 changes from $2273 to a replacement handler in the filler at $FDDA. The original ADC diagnostic conversion at $1412 is redirected to EnhancedObdRefresh. It converts the fresh raw sample via EnhancedMapConvert16, stores min(255, round(pressure*105/256)) in the candidate RAM byte ObdMapKpa ($046B), and returns the legacy clipped count to ObdMapValue. Engine MapPressure16 is not overwritten by diagnostic polling. The original ISO request validator, supported PID bitmap, service dispatcher, response framing and checksum routine remain unchanged; no extra PID 33/87. PID 0B returns the cached kPa byte in IsoRespData1, using the original checksum destination $0494.

Original SCI datalogger channels and Mode 02 freeze frame remain legacy. Normal OBD scanner MAP readout is the primary target; compatibility and actual response timing are not yet verified. Never divide the standard PID by two: the scanner would interpret it as real kPa and display incorrect pressure.

Build:

    python3 enhanced/build_map16.py --base B4CC 5007033 --obd16 --bench-only

The default profile for --obd16 is example-255, with a restrictive independent bench-only cutoff. Explicit example-200, example-250 or a valid custom profile at or below the cap are also supported. The previous 3-bar source checkpoint and optional proprietary scaled channel proposal are recorded in [TODO](../TODO.md). No extended diagnostic routines are compiled in main.

Host model checks all 32768 nonnegative pressure words supported by the converter for monotonic byte saturation and verifies the main cap. Assembly and selected actual-ROM instruction checks passed for both 255 kPa builds, including all 256 diagnostic ADC values and all 256 PID byte values. Real scanner communication and hardware testing remain outstanding; do not flash to an engine ECU. CI stays manual.
