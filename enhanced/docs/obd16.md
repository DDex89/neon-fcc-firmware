# Main Enhanced diagnostics — standard PID 0B (B4CC, bench only)

Main version supports up to 255 kPa absolute on the standard ISO 9141 / SAE J1979 Mode 01 MAP PID 0B. Pressure remains in full MAP16 internally. The builder limits the maximum configured pressure to 621 nominal legacy counts (621 x 105/256 = 254.70703125 kPa), which encodes as 255 kPa on the scanner. The example-255 sensor profile is synthetic; real sensor calibration remains necessary. This range is not a safe operating boost limit.

Only the original PID 0B table pointer at $1B00 changes, from $2273 to the replacement handler in the existing filler at $FDDA. The stock request validator, supported PID bitmap, service dispatcher, original response framing and checksum routine remain unchanged. No extra PID 33/87 or extension pages are advertised. No new RAM. The replacement returns min(255, round(MapPressure16*105/256)) using the stock ScaleYbyA routine, with the response in IsoRespData1 and the original checksum destination $0494.

Original SCI datalogger channels and Mode 02 freeze frame remain legacy. Normal OBD scanner MAP readout is the primary target; compatibility and actual response timing are not yet verified. Never divide the standard PID by two: the scanner would interpret it as real kPa and display incorrect pressure.

Build:

    python3 enhanced/build_map16.py --base B4CC 5007033 --obd16 --bench-only

The default profile for --obd16 is example-255, with a restrictive independent bench-only cutoff. Explicit example-200, example-250 or a valid custom profile at or below the cap are also supported. The previous 3-bar source checkpoint and optional proprietary scaled channel proposal are recorded in [TODO](../TODO.md). No extended diagnostic routines are compiled in main.

Host model checks all 32768 nonnegative pressure words supported by the converter for monotonic byte saturation and verifies the main cap. Actual assembly, processor execution and scanner testing remain outstanding; do not flash to an engine ECU. CI stays manual.
