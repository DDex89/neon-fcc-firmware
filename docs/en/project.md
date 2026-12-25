# The project: goals, state, plan, rules

[Русская версия](../ru/project.md)

## Goal

1. A complete, readable and rebuildable description of the original 1995 Neon FCC firmware.
2. On this basis **FCC Enhanced**: the same controller with corrected errors, better tables, wideband input, logging and boost support, each part optional.

The original source stays untouched for ever. It is the reference that everything else is measured against.

## State

| Part | State |
|---|---|
| Rebuilding | 17 images on four code bases, byte for byte |
| Code | All 20,018 instructions assigned to 615 routines, every routine described |
| Calibration | All 1,039 items described, English and Russian, with unit and reader |
| RAM and I/O | All 615 addresses named and described, with scale and bits |
| Original in the simulator | 791 checks on 17 images, none failed; 73 % of the reachable instructions of 5007033 executed |
| Editing | TunerPro definitions for all 17 images with limits; two [edited calibrations](../../edited/README.md) on the original program, checked in the simulator |
| Findings | [17 points](stock_findings.md) worth knowing, two confirmed races |
| Hardware | **Nothing confirmed on a real controller yet.** The meaning of parts of the undocumented chips is inferred |
| OEM Bugfix | [Build for all 17 images](../../enhanced/oem-bugfix/README.md): seven repairs, no new functions, calibration untouched. Checked in the simulator, not on hardware |
| OEM Fast | [Build for all 17 images](../../enhanced/oem-fast/README.md): OEM Bugfix plus faster arithmetic with proven equal results, base for extensions. Checked in the simulator, not on hardware |
| <!-- option map16 -->MAP16 option | [For all 17 images](../../enhanced/map16-option/README.md), on top of OEM Fast: the full pressure up to 255 kPa, MAP sensor in the calibration, working overboost cut. Checked in the simulator, not on hardware<!-- /option map16 --> |
| <!-- option fuel16 -->FUEL16 option | [For all 17 images](../../enhanced/fuel16-option/README.md), on top of MAP16: fuel above 104.6 kPa with its own table, less pressure across the injector counted in, cut at the limit of the injectors. Nothing is calibrated for boost, so the cut stays at 111.6 kPa. Checked in the simulator, not on hardware<!-- /option fuel16 --> |
| <!-- option spark16 -->SPARK16 option | [For all 17 images](../../enhanced/spark16-option/README.md), on top of FUEL16: spark above 104.6 kPa with its own table, knock retard and knock threshold for boost, also in the two racing images whose knock control is off. The values are a careful start, not a calibration; the cut stays at 111.6 kPa. Checked in the simulator, not on hardware<!-- /option spark16 --> |
| <!-- option rise16 -->RISE16 option | [For all 17 images](../../enhanced/rise16-option/README.md), on top of SPARK16: extra fuel while the pressure rises above 104.6 kPa, where the transient fuel of the original ends. Its values fit the simulated engine, not a real one. Checked in the simulator, not on hardware<!-- /option rise16 --> |
| <!-- option wide16 -->WIDE16 option | [For all 17 images](../../enhanced/wide16-option/README.md), on top of MAP16 or any option above it: one wideband oxygen sensor instead of the upstream sensor, for closed loop, with lambda in RAM and a fuel cut when the engine stays lean under boost. Checked in the simulator, not on hardware<!-- /option wide16 --> |
| FCC Enhanced | No recommended image. Rev C to C3 withdrawn. C4, in source form, behaves like the original up to 111.6 kPa in the simulator; injection above that is blocked ([report](../../enhanced/engine-test/rev-c4-experiment/atmospheric-parity.md)) |

## Plan

What waits for something from outside, such as the dump of 5293121 (B588), is in [TODO.md](../../TODO.md).

In this order, because each step carries the next:

| # | Step | Why now | Ready when |
|---|---|---|---|
| 1 | Run Enhanced C4 in the simulator, with the same checks as the original | So far only single routines of it were executed. The simulator shows the whole controller, and the same scenarios on original and C4 show every unwanted difference | **Done 24 Dec 2026:** 46 of 46, 26 of 26 in the direct comparison; all stock checks pass, differences explained |
| 2 | "OEM Bugfix" build: only corrections, no new functions (findings 4, 6, 7, 10, 14, 16) | Small, can be compared with the original line by line, a base for everything else | **Done 24 Dec 2026:** every repair shown against the original, all checks of the original passed ([report](../../enhanced/oem-bugfix/README.md)) |
| 3 | Gain processor time | Finding 2: at 6000 rpm there is none, every extension needs it | **Done 24 Dec 2026:** same results, 20 instead of 35 ms per pass at 6000 rpm, for all 17 images and for Enhanced C4 ([report](../../enhanced/oem-fast/README.md)) |
| 4 | [Test with a real controller](bench_test.md) | Confirms the assumptions of the simulator: order of the interrupts, loop time, relay outputs, signal polarity | **Prepared 25 Dec 2026:** scenarios, expected values for all images, reading tool. Done when level A, B and C agree |
| 5 | Enhanced functions one by one: MAP16, wider maps, wideband, logging | Each an option in a folder of its own with its own checks, removed again [with one command](../../enhanced/README.md#options) | Checks and documentation per function.<!-- option map16 --> **Begun 25 Dec 2026** with [MAP16](../../enhanced/map16-option/README.md), the pressure itself<!-- /option map16 --><!-- option fuel16 -->, and [FUEL16](../../enhanced/fuel16-option/README.md)<!-- /option fuel16 --><!-- option spark16 -->, then [SPARK16](../../enhanced/spark16-option/README.md)<!-- /option spark16 --><!-- option rise16 -->, then [RISE16](../../enhanced/rise16-option/README.md)<!-- /option rise16 --><!-- option wide16 -->, then [WIDE16](../../enhanced/wide16-option/README.md)<!-- /option wide16 --> |

Measurements on the hardware that would help most, in this order: `HPRIO` (`$15 $10 $3C`), possible on the table without an engine; the mean main loop pass with a turning crank signal at 900, 3000 and 6000 rpm; crank and cam signals at the connector together with the coil
outputs; a recording of the SPI lines with the companion chip.

## Who does what

| | |
|---|---|
| Dmitry (DDex89) | Owner. Decides goals and releases, does the hardware work |
| Claude | Leads the project: analysis, simulator, order of the work, documentation, integration of Enhanced |
| Codex | Refines single points on request; its results are checked here before they enter |

## Rules

1. `src/`, `src_b559/`, `src_b4f3/`, `src_b4c2/` are generated. Change `annotations/`, then run `tools/regenerate.py` ([building.md](building.md#workflow)). All 17 images must stay identical.
2. An error of the original is written down in [stock_findings.md](stock_findings.md), never repaired in `src/`. Repairs go to `enhanced/`, separated into OEM Bugfix, Enhanced Bugfix, Enhanced Features, Experimental.
3. After changing annotations the Enhanced builds are repeated (`regenerate.py --enhanced`), because they patch the generated source by text.
4. Every statement carries its evidence: [code], [sim], [inferred]. Assumptions are not written as facts.
5. Documentation exists in English and Russian, comments in the code in English.
6. No Enhanced image is recommended before it has passed the simulator checks, and none for an engine before a bench test.
7. Work goes straight to `main`. CI builds are started only when they are needed (`[skip ci]` in the message otherwise).

## Related repositories

ECU-Test-Bench (bench and sensor simulation, private), recore-sbec3 (the 1996 controller, private). What was moved here from there is listed in [docs/migration](../migration/README.md); the research
entries are in the [register](../../registry/RESEARCH_REGISTER.md).
