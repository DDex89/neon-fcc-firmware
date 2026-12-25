# FCC Enhanced

Development area for modified 1995 FCC firmware, independent of the byte-identical stock reconstruction.

## Current state — no recommended image

Alpha Rev C to C3 for 5007033 are **withdrawn** (2026-12-23) because of a control-flow defect in the closed-loop code; see
[the report](engine-test/rev-c4-experiment/o2-branch-targets-repair.md). The working line is the source-only
[C4 experiment](engine-test/rev-c4-experiment/README.md). Since 2026-12-24 its top layer passes all checks of the original in the simulator of the
whole controller and behaves like the original up to 111.6 kPa; above that injection is blocked ([report](engine-test/rev-c4-experiment/atmospheric-parity.md)). With the faster arithmetic of [OEM Fast](oem-fast/README.md#enhanced-c4) it also needs less processor time than the original. The staged builder below does not have this defect and does not
include the C4 overlays. No engine approval.

## OEM Bugfix — the original with its errors corrected

[oem-bugfix](oem-bugfix/README.md): for all 17 originals, seven repairs, no new function, no calibration change, original MAP sensor. Built locally from the original, checked in the simulator, not on hardware. It is separate from the stages below and does not contain them.

## OEM Fast — the same results in less time

[oem-fast](oem-fast/README.md): OEM Bugfix plus table lookups, scaling and crank interrupt filters written more tightly, equality proven routine by routine. Main loop at 6000 rpm 20 instead of 35 ms. For all 17 originals, and as the top layer of C4. Base for all further extensions.

## Options

New functions come one by one, on top of OEM Fast and for all 17 originals. **Each is one folder** `enhanced/<name>-option` with its code, builder, tests and description. The tools find the folders by themselves, and what other pages say about an option stands between invisible marks. So one that does not prove itself goes away in one step:

```sh
python3 tools/remove_option.py                  # which options there are
python3 tools/remove_option.py NAME --dry-run   # what would go
python3 tools/remove_option.py NAME             # folder, hashes and every mention; then commit
```

An option that others need is removed together with them (`--all`) or after them. Originals, OEM Bugfix and OEM Fast are never part of it.

<!-- option map16 -->
**[MAP16](map16-option/README.md)**: manifold pressure up to 255 kPa in 16 bits, the MAP sensor in the calibration, an overboost fuel cut that works. The basis of the others.
<!-- /option map16 -->

<!-- option fuel16 -->
**[FUEL16](fuel16-option/README.md)** (needs MAP16): fuel above 104.6 kPa with a table of its own, the lower pressure across the injector and a cut at the limit of the injectors.
<!-- /option fuel16 -->

<!-- option spark16 -->
**[SPARK16](spark16-option/README.md)** (needs FUEL16): spark above 104.6 kPa with a table of its own, knock retard for boost in all images, the coils fire at the calculated angle. Careful starting values, not a calibration.
<!-- /option spark16 -->

<!-- option rise16 -->
**[RISE16](rise16-option/README.md)** (needs SPARK16): extra fuel while the pressure rises above 104.6 kPa, over coolant temperature, never beyond the reserve of the injectors. Its values fit the simulated engine.
<!-- /option rise16 -->

<!-- option wide16 -->
**[WIDE16](wide16-option/README.md)** (needs MAP16, lies on whatever is above it): one wideband oxygen sensor on pin 8 instead of the upstream sensor, for closed loop, lambda in RAM for logs, fuel cut when the engine stays lean under boost. As a variant on pin 7.
<!-- /option wide16 -->

The stages below are the older line, for 5007033 only from stage 2 on.

## MAP16 — stage 1 (experimental, bench only)

- Original conversion entry `$E8DF` is replaced in the Enhanced build, preserving its 11-byte footprint and all adjacent routine addresses.
- Two original BARO BSR calls are retargeted to `$E8E2`; they share the conversion arithmetic but do not write live MAP.
- New unsigned big-endian word `MapPressure16` at `$0464-$0465` (candidate RAM region documented as unused; verify with hardware and indexed-access audit).
- Pressure is represented in nominal legacy MAP counts (105/256 kPa/count, based on the stock diagnostic scaling). This preserves exact legacy integer output for the stock transfer function; it is not a precision physical-pressure calibration.
- Calibration in ROM: unsigned 16-bit slope (Q8), signed 24-bit offset (Q8), unsigned 16-bit upper limit.
- No stock source files are modified. The build uses a temporary source overlay, preserves the original stock hash check, checks changed ROM regions, and corrects the ROM checksum.
- Existing fuel and spark algorithms still use the clipped 8-bit MAP. Extended range readings are **NOT** sufficient to control a boosted engine. All images are explicitly bench-only, including the default stock profile.

### Files

- [code/map_entry.asm](code/map_entry.asm) — replacement for the stock 11-byte entry.
- [code/map_conversion.asm](code/map_conversion.asm) — shared pressure conversion and legacy projection.
- [build_map16.py](build_map16.py) — source overlay, calibration generation, arithmetic tests, ROM diff validation and checksum correction.
- [docs/map16.md](docs/map16.md) — implementation details, limitations and next steps.

### Build and test

Use the same vasm toolchain as the original firmware.

```sh
python3 enhanced/build_map16.py --self-test
python3 enhanced/build_map16.py --base B4CC 5007033 --bench-only
python3 enhanced/build_map16.py --base ALL --bench-only
python3 enhanced/build_map16.py --base B4CC 5007033 --profile example-250 --bench-only
python3 enhanced/build_map16.py --base B4CC 5007033 --profile example-255 --bench-only
```

The example profiles use synthetic endpoints, not real sensor specifications. A custom JSON file can be passed to `--profile`. See the design document. Outputs are kept under `build/enhanced-map16/`, with the calibration and listing alongside each image.

Status: conversion and source overlay implemented; arithmetic model checked. Assembler/ROM tests are a separate validation step; bench and engine testing have not been performed.

## Fuel16 — stage 2 (B4CC only, experimental)

- Reuses the original 62-byte base-fuel routine slot for the new pressure-axis selection.
- Extends the pressure-density product to 24 bits, retaining the actual OEM base-fuel formula and rounding.
- Keeps the stock 17x17 fuel map; adds a separate 9x17 boost map with an overlap row, for effectively 25 unique load rows.
- Preserves the original ignition/idle MAPHI coordinate. No new permanent RAM.
- Default boost rows are placeholders, not a real calibration. The 16-bit MAP and extended fuel calculation do not make the ECU boost-ready.

See [Fuel16 design](docs/fuel16.md), [in-place entry](code/fuel16_entry.asm), and [wide arithmetic](code/fuel16.asm).

```sh
python3 enhanced/build_map16.py --base B4CC 5007033 --fuel16 --profile example-255 --bench-only
```

Stage 2 arithmetic model passed 19,800 vectors and 33,576 axis inputs. Assembly and selected instruction checks have passed; CPU timing and physical bench validation remain outstanding.

## Spark16 — stage 3 (B4CC only, experimental)

- Three original HOTMRP/WOTMRP lookups now dispatch to an independent signed 9x17 boost map above the legacy 255-count boundary.
- Keeps the stock table inputs and lookup below the boundary. All original corrections and retard paths remain in place; their pressure-dependent behavior is not yet migrated.
- No permanent RAM added; one shared boost map minimizes ROM cost. Default zero-filled table is a bench fixture, NOT an ignition calibration.
- See [Spark16 design](docs/spark16.md) and [dispatcher](code/spark16.asm). The original MaxAdvanceLookup is not a proven final spark ceiling.

```sh
python3 enhanced/build_map16.py --base B4CC 5007033 --spark16 --profile example-255 --bench-only
```

Host model: 12,528 selector vectors and 256 signed-byte encodings passed. Assembly and selected instruction checks have passed; hardware validation remains outstanding.

## CI policy

Enhanced workflow is now manual: choose **smoke** (default, one cumulative B4CC build) or **full** (all regression targets). Original stock workflow automatically runs only for changes to stock build inputs. No automatic Enhanced rebuild on each development commit.

## Pressure16 — stage 4 (B4CC, experimental extended profiles)

- Fixed key-on atmospheric pressure; separate validity flag, original 8-bit BARO retained.
- In-place BARO replacement and shared 16-bit absolute/gauge pressure gate at the common running-engine entry before normal and recovery paths.
- Three independent pressure limits and sensor electrical bounds; default fixture deliberately prevents boost operation.
- Adds one candidate RAM byte at $0466; no new timer. Stock builds unchanged.
- See [Pressure16 design](docs/pressure16.md), [BARO entry](code/baro16_entry.asm), [overboost checker](code/overboost16.asm).

```sh
python3 enhanced/build_map16.py --base B4CC 5007033 --pressure16 --profile example-255 --bench-only
```

Host models: 23,424 pressure/restore vectors and 12 boundary cases passed. Assembly and selected instruction checks have passed; full CPU timing and physical bench validation remain outstanding. The safety logic is experimental, not a comprehensive engine protection guarantee.

## Enrichment16 — stage 5 (B4CC, experimental)

- Separate 9x17 WOT enrichment table above MAP16=255, original atmospheric WOT/PTE path retained.
- MAPFAC extension with a three-point Q8 curve above unity, using the existing saturating multiplier. Both original pressure-factor consumers are redirected.
- Keeps WOTMUL unchanged (zero in both B4CC stock calibrations). Corrected OEM pressure, fuel and spark documentation in both languages and authoritative annotations.
- One additional candidate RAM byte at $0467. Tables use 167 ROM bytes plus dispatcher code. See [design and limitations](docs/enrichment16.md).

```sh
python3 enhanced/build_map16.py --base B4CC 5007033 --enrichment16 --profile example-255 --bench-only
```

Host tests: 8,192 MAPFAC scale vectors and 1,464 WOT selection vectors. Assembly and selected instruction checks have passed; physical bench validation remains outstanding. Placeholder calibration and restrictive pressure protection remain in effect.

## Knock16 — stage 6 (B4CC, experimental)

- Corrected stock knock documentation: a shared retard accumulator, not independent per-cylinder storage.
- Pressure-aware MAXRTD, RETMAX and ARMAP lookup dispatch; OEM high endpoints retained by default.
- Signed upper advance ceiling in ScheduleIgnitionCoils after diagnostic override, before the stock clamp. No extra permanent RAM. Default ceiling is a bench fixture, not an engine calibration.
- See [Knock16 design and audit](docs/knock16.md) and [assembly](code/knock16.asm).

```sh
python3 enhanced/build_map16.py --base B4CC 5007033 --knock16 --profile example-255 --bench-only
```

76,288 host ceiling-model vectors passed. Selected assembled-code tests now pass; hardware verification remains open and CI stays manual. Stock knock detection may be effectively inactive in these calibrations, and this stage does not establish safe boost operation.

## Transient16 — stage 7 (B4CC, experimental)

- Reuse MapPrevious ($0083-$0084) as unsigned Q11.5 pressure history in this opt-in stage. No additional RAM or calibration tables.
- Compute full-range pressure delta, then saturate magnitude to the original byte interface. Preserve direction via carry and avoid hysteresis wrap.
- Update reset, throttle tip-in, crank/main-loop filter and stability monitor; TPS/AIS paths remain stock. Q11.5 limits this stage to profiles of at most 2047 pressure counts.
- See [Transient16 design](docs/transient16.md) and [assembly](code/transient16.asm).

```sh
python3 enhanced/build_map16.py --base B4CC 5007033 --transient16 --profile example-255 --bench-only
```

Host models: 25,344 filter and 65,536 hysteresis combinations passed. Assembly and selected instruction checks have passed; instruction timing and hardware checks remain outstanding. Existing protective limits and bench-only status remain unchanged.

## Main Enhanced — 255 kPa absolute, standard OBD (B4CC)

- Default cumulative build: example-255, capped at 621 legacy pressure counts (254.707 kPa nominal, displayed as 255 kPa). 16-bit internal pressure, existing extended fuel/spark/pressure/transient architecture retained.
- Standard Mode 01 PID 0B returns actual absolute kPa. Original ISO request dispatcher, supported PID bitmap and response framing remain unchanged. No additional PID 33/87 in main. One additional candidate diagnostic RAM byte ($046B), separate from engine MAP16.
- Original SCI channels and Mode 02 freeze frame remain legacy; optional SCI bench utility is developer-only.
- 3-bar build and any additional diagnostics are deferred to [TODO.md](TODO.md), with the previous experimental source checkpoint preserved in Git.
- See [diagnostic design](docs/obd16.md). Custom profiles above the main limit are rejected. Sensor fixtures and pressure cutoffs remain bench-only.

```sh
python3 enhanced/build_map16.py --base B4CC 5007033 --obd16 --bench-only
```

Both cumulative 255 kPa images assembled and passed 14,115 selected machine-code cases each. See [current opcode verification](docs/verification_opcode.md) and the **[two published isolated-bench test binaries, hashes and risk instructions](test-binaries/README.md)**. Physical ECU testing, full interrupt/stack timing and engine calibration remain outstanding. Do not install these pre-alpha images in a running vehicle.
