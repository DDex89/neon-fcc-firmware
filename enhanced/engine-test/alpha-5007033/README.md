# FCC Enhanced 5007033 — provisional Alpha calibration and TunerPro XDF

**SUPERSEDED — historical reference only. Its successors Rev C to C3 are withdrawn ([reason](../rev-c4-experiment/o2-branch-targets-repair.md)); there is no recommended Enhanced image at the moment. This exact original BIN must remain unchanged as a reproducible build input. Do not select it for new tests.**

**Full Enhanced firmware, not the stock ABI baseline. Provisional theoretical calibration; not validated on an engine. Use an isolated bench until the physical sensor, fuel/ignition outputs, fault handling and timing are verified. Not for road use.**

This package is specific to the 60,928-byte B4CC 5007033 Mopar Performance SOHC manual ROM window $1200–$FFFF. Do not use the XDF on stock 5007033, 5269718, SBEC3, an automatic transmission calibration, or a different build.

- 5007033-FCC-Enhanced-Alpha-PROVISIONAL-BENCH.bin
- FCC-Enhanced-5007033-Alpha.xdf (TunerPro 5 XML, 122 editable entries)
- calibration-manifest.json (exact reference hash, editable spans, point-slope curves)
- Six source calibration JSON files in this directory.

Reference SHA-256: `248750deaa471a466f95bb2b6dc68ac8573b293ca7693311614812809f9094f9`. [CI verification](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46323246062): assembly, original SHA, checksum/ROM differences, 14,115 selected actual instruction cases, XDF address validation and unchanged-BIN checksum roundtrip passed. Actual TunerPro GUI import/edit, ECU hardware, complete interrupt timing and engine tests have not been performed.

See [Technical overview and MAP sensor options](TECHNICAL_OVERVIEW.md) for a consolidated English specification.

**New separate candidate:** [FCC Enhanced Alpha Rev C](../rev-c/README.md) contains pressure-aware feedback gates, numerical seam changes and a saturated knock-threshold lockout. This original Alpha BIN remains unchanged.

**2026-11-30 audit update:** [Six-point Alpha audit](../../docs/alpha_six_point_audit.md) reproduced three release blockers (boost closed-loop decision, WOT spark seam, knock threshold saturation). The BIN is unchanged and remains bench-only. A separately expanded [145-entry Rev B XDF](FCC-Enhanced-5007033-Alpha-RevB.xdf) and [matching Rev B manifest](calibration-manifest-RevB.json) target the same exact reference BIN. The original 122-entry pair is retained. Rev B additional fields are address/byte-checked, not tested in the TunerPro GUI; use its corresponding manifest with the finalizer.

## Initial assumptions (not measurements)

- Reference sensor: Bosch 0 281 002 593, 20–250 kPa absolute, nominal 0.40–4.65 V at 5 V, from [Bosch datasheet](https://finjector.com/documents/4df06426d66fd/0281002593.pdf). Assumes ratiometric ADC, sensor and ADC reference equal, 256 ADC counts full scale. Q8 slope 660, offset -1028, cap 621 internal counts (254.707 kPa nominal). Sensor accuracy is specified only over 20–250 kPa; overrun vacuum may be below that range. Confirm exact sensor and actual readings; do not assume interchangeability of GM/VAG part numbers. ADC limits 15..245 inclusive are preliminary electrical bounds, not proof of a valid physical pressure.
- Theoretical independent absolute cut 316 internal counts = 129.609 kPa; gauge timer threshold 49 counts = 20.098 kPa; instantaneous gauge threshold 60 counts = 24.609 kPa, strict greater-than; 9 main-loop checks. These are protective thresholds for a provisional seed, not a requested or verified operating boost. Firmware contains no closed-loop wastegate/boost target controller.
- Stock atmospheric tables unchanged; extended fuel copies stock upper row, pressure-density arithmetic scales fuel with MAP; WOT enrichment is a theoretical increase. Extended spark is derived from the lower of OEM upper HOTMRP/WOTMRP values, with an additional pressure-dependent reduction, not measured combustion timing. Final advance ceiling 20 degrees. MAPFAC assumes fixed rail pressure equivalent to 338 kPa differential at atmospheric MAP, not a measured regulator/rail configuration. Injector data, fuel pressure and fuel type unconfirmed. Knock thresholds remain OEM-derived; effectiveness under boost is unverified. No guarantee of target lambda or knock margin. No new live-engine approval.
- Closed-loop state and adaptive learning under boost still require whole-ECU validation; the selected instruction interpreter does not simulate all state transitions, peripherals, or interrupts.

## TunerPro workflow

Open the exact reference BIN and select the corresponding XDF. Edit calibration values only and save a separate edited BIN. Units: pressure kPa, spark degrees, rpm limit rpm, percentages where verified; other OEM values raw. RPM and legacy load axes are normalized lookup coordinates, not linear RPM/kPa. The boost Y axis is a nominal physical pressure based on the original cap and interpolation; regenerate labels if the cap changes. Point-slope curve Y values are individual editable scalars; do not modify axis bytes or slopes manually.

After saving, use the external finalizer (no TunerPro checksum plugin is provided):

    python enhanced/tools/finalize_xdf_bin.py REFERENCE.bin EDITED.bin calibration-manifest.json FINAL.bin

It checks exact reference identity, rejects changes outside editable spans, recalculates slopes for edited point values and fallback ADC, checks the structural MAP/pressure constraints and fuel overlap row, and repairs the FCC checksum at CPU $FF50 (file offset $ED50). Preserve the original reference BIN and use a new output filename. The finalizer is not a tune validator, does not verify all physical calibration limits, and does not make an edited image engine-safe. TunerPro itself has not been exercised here.

Generator: [generate_xdf.py](../../tools/generate_xdf.py). The XML is derived from the actual assembler listing; all actual storage addresses are file offsets (CPU address minus $1200). Regenerate from the corresponding BIN/LST after code layout changes. The generator deliberately omits unknown or unverified calibration fields.

Before any engine test: verify sensor transfer, injector flow and latency, differential rail pressure, original ECU hardware compatibility, actual scope traces and timing on an isolated controller, independent wideband and fuel-pressure instrumentation, and qualified stationary controlled test setup. See [engine-validation gates](../README.md). Do not bypass protective thresholds or use road testing.
