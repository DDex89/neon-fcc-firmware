# Documentation of the 1995 Neon FCC firmware

[Русская версия](../ru/README.md) · [Project page: goals, state, plan, rules](project.md)

## Where to start

| You want to | Read |
|---|---|
| understand how the controller works | [data_flow.md](data_flow.md), then [engine_control.md](engine_control.md) |
| know what a table does and how to change it | [calibration_guide.md](calibration_guide.md), [calibration_maps.md](calibration_maps.md), then the entry in [calibration_tables.md](calibration_tables.md) |
| edit a calibration | [tunerpro.md](tunerpro.md), [edited calibrations](../../edited/README.md) |
| find a routine or read the code | [code_map.md](code_map.md), then `src/code/` |
| know what a RAM address means | [ram_map.md](ram_map.md) |
| connect a scan tool, understand a fault code | [diagnostics.md](diagnostics.md), [fault_codes.md](fault_codes.md) |
| test a real controller, build a bench or an emulator of the sensors | [bench_test.md](bench_test.md), [io_map.md](io_map.md), [pcm_connector.md](pcm_connector.md), [ccd_and_link.md](ccd_and_link.md) |
| change the firmware | [building.md](building.md), [free_space.md](free_space.md), [stock_findings.md](stock_findings.md), [isr_races.md](isr_races.md) |
| test an image without a car | [emulator/README.md](../../emulator/README.md) |

## All pages

| Page | Contents | Kind |
|---|---|---|
| [project.md](project.md) | Goals, state, plan, who does what, rules for changes | by hand |
| [architecture.md](architecture.md) | CPU, memory map, interrupts, start-up, main loop, table formats, checksum | by hand |
| [data_flow.md](data_flow.md) | From the sensors to the outputs, order of the routines | by hand |
| [engine_control.md](engine_control.md) | Algorithms: position, fuel, spark, knock, idle, closed loop, limits, cruise | by hand |
| [calibration_guide.md](calibration_guide.md) | Tables by task, side effects | by hand |
| [calibration_tables.md](calibration_tables.md) | All 1,039 calibration items: purpose, unit, value, reader | generated |
| [calibration_maps.md](calibration_maps.md) | All 18 maps with real axes, four images side by side | generated |
| [mopar_changes.md](mopar_changes.md) | What Mopar changed: 5269709 against 5007033 | generated |
| [calibration_variants.md](calibration_variants.md) | Differences between 5269718 and 5007033 | generated |
| [tunerpro.md](tunerpro.md) | XDF files, slopes and checksum, limits of the input | by hand |
| [ram_map.md](ram_map.md) | All 615 variables and I/O addresses: meaning, scale, bits, who reads and writes | generated |
| [code_map.md](code_map.md) | 37 modules, 615 routines, where each one runs; code that never runs | generated |
| [io_map.md](io_map.md) | CPU pins, A/D channels, registers of the external device, output driver | by hand |
| [pcm_connector.md](pcm_connector.md) | 60-pin connector | by hand |
| [ccd_and_link.md](ccd_and_link.md) | Companion chip protocol, CCD messages | by hand |
| [diagnostics.md](diagnostics.md) | DRB commands, actuator tests, ISO 9141 / J1979, monitors | by hand |
| [fault_codes.md](fault_codes.md) | 160 fault descriptors with flash codes and P-codes | generated |
| [obd_monitors.md](obd_monitors.md) | OBD-II monitors: which image runs which, drive cycle, what blocks them | generated |
| [code_bases.md](code_bases.md) | The program versions and all known part numbers | by hand |
| [stock_findings.md](stock_findings.md) | Errors, leftovers and surprises of the original | by hand |
| [bench_test.md](bench_test.md) | Test with a real controller in three levels: wiring, steps, expected values | by hand, tables generated |
| [emulation_results.md](emulation_results.md) | 791 checks of 17 original images in the simulator | generated |
| [isr_races.md](isr_races.md) | Main program against interrupts, all candidates with verdict | generated, verdicts by hand |
| [free_space.md](free_space.md) | Free ROM, RAM, EEPROM and processor time | by hand |
| [building.md](building.md) | Building, how the source is generated, workflow | by hand |

Older audits, kept as evidence: [reset-retention-audit.md](reset-retention-audit.md), [tcc-stock-reconciliation-21.md](tcc-stock-reconciliation-21.md).

## How certain is it

| Mark | Meaning |
|---|---|
| [code] | Follows directly from the instructions |
| [sim] | Seen in the [simulator](../../emulator/README.md) with the unmodified image; its model of the engine and of the undocumented chips is an assumption |
| [inferred] | The best explanation, not proven |
| [reviewed] in `routines.md` | The description was compared with the code; "partially" and "data flow" say how far |
| [from name] | Only the old name was available |

Addresses are those of code base B4CC (5007033, 5269718) unless a page says otherwise. Numbers with `$` are hexadecimal.
