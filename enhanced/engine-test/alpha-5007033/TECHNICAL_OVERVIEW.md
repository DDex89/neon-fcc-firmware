# FCC Enhanced Alpha — historical technical overview

**Superseded as a firmware distribution; its successors Rev C to C3 are withdrawn ([reason](../rev-c4-experiment/o2-branch-targets-repair.md)).** The initial calibration assumptions below remain historical reference data; use the current matched package and current limitations.

## Firmware

Based on Mopar Performance 5007033 (Chrysler 2.0L SOHC 16V, manual transmission, B4CC, Motorola 68HC11). The 60,928-byte ROM spans CPU addresses $1200–$FFFF. The main Enhanced version keeps standard OBD Mode 01 PID 0B at 1 kPa/count, up to 255 kPa absolute. Internal MAP is 16-bit, nominally 105/256 kPa/count. The calibrated cap is 621 counts (254.707 kPa). At 100 kPa atmospheric pressure, 250 kPa absolute corresponds to 1.5 bar gauge; this describes measurement range, not the permitted boost of the initial tune.

## MAP sensor options

| Part number | Type / range | Calibration status |
|---|---|---|
| Bosch 0281002593 | 20–250 kPa absolute, 5 V analog | Reference profile already included |
| Bosch 0281002177 | VAG pressure/temperature sensor | Candidate; verify pressure range, transfer function and pinout |
| Bosch 0281002399 / VAG 038906051B | VAG boost sensor | Candidate; verify electrical and pressure characteristics |
| Bosch 0261230042 | GM/Opel candidate, 20–250 kPa class | Verify transfer function and pinout before use |
| GM 55567257 (supersedes 12592525; ACDelco 213-4760) | 3-bar MAP class | Requires its own calibration; main firmware still limited to 255 kPa |

Reference: [Bosch 0281002593 datasheet](https://finjector.com/documents/51a47ac4cc6f5/0281002593.pdf), [Bosch catalog](https://ap-ecat.boschaftermarket.com/SG/en_SG/products/0281002593), [0281002177 catalog](https://ap-ecat.boschaftermarket.com/SG/en_SG/products/0281002177), [0261230042 technical sheet](https://www.motor-talk.de/forum/aktion/Attachment.html?attachmentId=735479), [038906051B cross-reference](https://plenty.parts/parts/bosch/electrics/bosch-0281002399-sensor-boost-pressure-t30226), [GM supersession](https://www.gmpartsdirect.com/oem-parts/gm-manifold-absolute-pressure-map-sensor-55567257). The reference sensor nominal endpoints are 0.40 V at 20 kPa and 4.65 V at 250 kPa with 5 V supply. Do not infer drop-in compatibility from nominal pressure range. Verify actual sensor/reference voltage and pin assignment using its own documentation; verify response on an isolated bench. Accuracy below 20 kPa is not specified.

## Modified modules

| Module | Change |
|---|---|
| MAP16 | 16-bit pressure and configurable transfer |
| Fuel16 | 24-bit intermediate density product; 9×17 boost table |
| Spark16 | 9×17 signed boost ignition table and final advance ceiling |
| Pressure16 | Independent absolute, timed gauge and instantaneous gauge checks |
| Enrichment16 | 9×17 boost WOT table and three-point MAPFAC |
| Knock16 | Extended MAXRTD, RETMAX and ARMAP |
| Transient16 | Extended pressure history and delta-MAP arithmetic |
| OBD16 | Independent diagnostic ADC path; standard PID 0B |
| BARO | Separate atmospheric measurement and validity flag |

Original Mopar atmospheric fuel and spark tables remain unchanged (PRTTBL and HOTMRP 17×17, WOTMRP and WOTENR 9×17). Extended fuel shares the last stock row, for 25 unique load rows. Extended tables are selected above 255 legacy internal counts (~104.59 kPa absolute). No active wastegate controller. Extended PID 87 remains an archived future experiment. Legacy SCI and freeze-frame MAP retain legacy limits.

## Initial calibration: exact published Alpha seed

| Parameter | Value |
|---|---|
| MAP slope Q8 / signed 24-bit offset | 660 / -1028 |
| MAP cap | 621 counts |
| ADC fault limits | 15..245 inclusive |
| Absolute pressure cutoff | 316 counts / 129.609 kPa |
| Timed gauge threshold | 49 counts / 20.098 kPa |
| Instant gauge threshold | 60 counts / 24.609 kPa (strict greater-than) |
| Countdown reload | 9 main-loop checks |
| Final advance ceiling in extended region | 40 raw / 20 degrees |
| Fuel map | OEM upper PRTTBL row repeated |
| Spark map | Lower OEM upper HOTMRP/WOTMRP values with pressure-dependent reduction |
| WOT enrichment | Theoretical 8–15% increase over OEM enrichment multiplier |
| MAPFAC | Raw fractions 2, 37, 91; fixed rail assumption 338 kPa differential at atmospheric MAP |
| MAXRTD / RETMAX / ARMAP | [12,12,12] / [12,12,12] / [4,4,4] raw |
| RPM limiters and injector latency | OEM Mopar |

The exact [MAP](map.json), [pressure](pressure.json), [fuel](boost.json), [spark](spark.json), [enrichment](enrichment.json) and [knock](knock.json) JSON files are authoritative. These are calculated starting assumptions, not measured engine settings. Pressure thresholds are protective limits, not boost targets.

## TunerPro and verification

The matched [XDF](FCC-Enhanced-5007033-Alpha.xdf) has 122 editable entries, 20 point-slope curves and 1,616 editable bytes. Use only with the exact [Alpha BIN](5007033-FCC-Enhanced-Alpha-PROVISIONAL-BENCH.bin). The [manifest](calibration-manifest.json) guards addresses and the [finalizer](../../tools/finalize_xdf_bin.py) recalculates slopes and FCC checksum. Stock axes are normalized coordinates, not linear physical RPM. TunerPro GUI compatibility has not been tested.

[CI run 46323246062](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46323246062) passed assembly, ROM difference and checksum validation, 14,115 selected instruction cases and XDF address validation. Main extension 1,152/1,524 bytes; MAP conversion 73/307 bytes; five candidate permanent RAM bytes; 14-byte observed isolated stack usage, not worst-case stack. The interpreter does not model interrupts, peripheral timing or all ECU states.

**Bench-only Alpha.** No live engine or road validation. Physical sensor calibration, injector and regulator data, actual fuel/ignition output timing, fault/recovery and whole-ECU validation are still required. See [README](README.md) for checksum and testing procedure.
