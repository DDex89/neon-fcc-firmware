# Cross-project FCC evidence — HC11

Central [ECU research register](https://github.com/DDex89/ECU-Test-Bench/blob/main/RESEARCH_REGISTER.md). Original stock source remains the primary authority; Enhanced C1/C2/C3/C4 and the separate Enhanced-255 SIL fixture are distinct images. Do not assume test conclusions transfer between them. No new optimization is authorized before the full functional audit/map.

## Independent execution research from ECU-Test-Bench

Pinned bench snapshot 9490ae94de47ae931658c9092871f97381a487ab; original stock 5007033 and Enhanced-255 separately identified in [comparison](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_STOCK_ENHANCED.md). Enhanced-255 SHA-256 21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf. Results below are existing model evidence, not newly reproduced and not C4 qualification.

| Topic | Existing finding / limitation | Evidence |
|---|---|---|
| CKP/CMP and timer | IC1 capture, PAI CMP, W1C ordering and partial TCNT/TIC/TOC word-bus modeling; actual full E-cycle/peripheral behavior open | [WordBus](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_WORD_BUS.md) |
| IRQ and masks | Virtual selective CKP/PAI improves tested captures; real mask snapshot/restore rejected: 102 extra E clocks, 3 IC1 losses/3 sync drops at 8000 RPM, seven projected logical restore mismatches. No approved patch | [TMSK](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_MASK_OWNERSHIP.md) |
| Foreground | Selected 8000 RPM virtual experiment max main-loop gap about 274 ms; no independent deadline acceptance | [Main starvation](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_MAIN_STARVATION.md) |
| Ignition | OC3/OC5 target vs modeled edge and logic-high interval; polarity and absolute TDC unverified | [Ignition targets](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_IGNITION_TARGETS.md) |
| Injector | $0410=02 knock path, =04 follows PW and gate; cylinder mapping $0424/28/2C/30. No physical ASIC delivery | [Interface](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_INJECTOR_INTERFACE.md) |
| FDIV | $6169/$6175 defined quotient saturation and remainder independence in isolated selected paths; actual 8000 overflow reachability open | [FDIV](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_FDIV_RANGE.md) |
| Load | $043C direct OBD PID04 and Freeze Frame consumers; indirect access not fully resolved | [Consumers](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_LOAD_CONSUMERS.md) |
| OC1 | Two original modules text-identical in four code bases B4CC/B4C2/B4F3/B559; shared $FD/$FE scratch; full callees and branch dependencies open | [OC1 map](https://github.com/DDex89/ECU-Test-Bench/blob/9490ae94de47ae931658c9092871f97381a487ab/profiles/FCC_OC1_CROSS_REPO_AUDIT.md) |

See local [architecture](docs/en/architecture.md), [engine control](docs/en/engine_control.md), [stock race candidates](docs/en/isr_races.md) and [C4 research](enhanced/engine-test/rev-c4-experiment/README.md) for source-derived findings. The central register indexes all visible C4 audit reports and bench reports, and tracks cross-check work. CPU16 SBEC3/ReCore results supply methods only, never HC11 register addresses or timing. Full indirect cross-reference, physical timers/ASIC, complete map, FDIV reachability and high-RPM acceptance remain open. No new tests, source changes, CI or hardware work in this sync.

## FCC RESET / Trap / retention follow-up (2026-12-04)

Canonical source-only audit: [RESET, trap, retained RAM, EEPROM and shutdown](https://github.com/DDex89/neon-fcc-firmware/blob/bdfd6ebbbcc3c7fe3d2f58b3f427f76d4b47609c/docs/en/reset-retention-audit.md). Stock B4CC source, selected decision and marker instructions also checked on B559/B4F3/B4C2. The hardware RESET compares the retained byte sum (maximum $7F80); the running marker $AAA5 is not a valid checksum. Trap path tests the marker without recomputing the sum; completed key-off publishes the checksum. Distinguish these routes. Existing Enhanced-255 SIL evidence remains separate; qualified O2 heater path, trap vectors, EEPROM indirect producers, exact C-series binary equivalence, physical retention and timing remain open. No firmware changes or new CI/hardware execution.
