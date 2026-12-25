# neon-fcc-firmware

Reconstructed, buildable and annotated source code of the engine controller firmware used in the
**1995 Dodge / Plymouth Neon** (Chrysler "FCC", Four Cylinder Controller, single 60-pin connector,
Motorola 68HC11).

[Русская версия](README.ru.md)

Links marked "private … repository" lead to DDex89 repositories that are not public (ECU-Test-Bench, recore-sbec3, dinofuel); only the owner and the research groups can open them.

The source assembles back into the original ROM images **byte for byte**. That is the foundation for
everything else: you can read it, rename things, comment it, and later modify it, always knowing
exactly which change produces which byte.

| Variant | Description | SHA-256 of the rebuilt image |
|---|---|---|
| `5269718` | Chrysler factory calibration, 2.0 DOHC manual "Racing" (rev B of 4874164) | `db0b8819...5669bab7` |
| `5007033` | Mopar Performance calibration, 2.0 SOHC manual | `12182bc2...18c3bdc6` |

Both images share the same program code (code base "B4CC"); only the calibration differs. Most
factory 1995 calibrations (4874154-4874165, 5013113) use the earlier code base "B559". Its source is
generated from the same annotations into `src_b559/`, and its eleven factory images rebuild
byte-identically too. B4CC turns out to be B559 with the OBD-II monitors, the purge duty calculation, cylinder
trims, the variable rev limit and several sensor checks no longer called. The later factory revisions
on code bases B4F3 (5269709, 5269712, 5269738) and B4C2 (5269646) are ported and rebuild the same
way; see [docs/en/code_bases.md](docs/en/code_bases.md#feature-summary).

## FCC Enhanced — no recommended image

Alpha Rev C1 and its relatives Rev C, C2 and C3 are **withdrawn, do not run them even on a bench**: an Enhanced hook overwrote
two live branch targets and the closed-loop code can return with interrupts masked
([report](enhanced/engine-test/rev-c4-experiment/o2-branch-targets-repair.md)). The original firmware does not have this defect. Work
continues in the source-only [C4 experiment](enhanced/engine-test/rev-c4-experiment/README.md): in the simulator it passes all checks of the
original and behaves like it up to 111.6 kPa, above that injection is blocked ([report](enhanced/engine-test/rev-c4-experiment/atmospheric-parity.md)).

## What is in here

```
src/                      the firmware source (vasm, Motorola syntax, 68HC11)
  fcc_<variant>.asm       top-level file per variant
  inc/                    68HC11 registers, RAM variables, inner labels
  code/NN_*.asm           program code split by subsystem (37 modules, in address order)
  cal/<variant>.asm       calibration data, formatted table by table
src_b559/                 the same for the factory code base B559 (generated, eleven images)
src_b4f3/, src_b4c2/      the same for the code bases B4F3 (three images) and B4C2 (one image)
annotations/              the knowledge base the source is generated from
  routines.md             hand-written routine descriptions (edit this!)
  cal_items.json          every calibration item: text, unit, axis
  ram_desc.json, ram_bits.json   every RAM address: meaning, scale, bits
  *.json                  labels, table layouts, code entry points, module layout, race verdicts
  bases/<base>/           address map to another code base, its variants, notes on its own code
emulator/                 simulator of the whole controller with engine, sensors, scan tool; checks of the original images
tools/
  regenerate.py           after every change: generate everything, build all 17 images, check Enhanced and links
  build.py                assemble + verify against the original hashes
  gen_source.py           regenerate src/ from ROM dumps + annotations (--base B559 for src_b559/)
  port_base.py            build the address map from B4CC to another code base
  gen_cal_docs.py         regenerate the calibration reference
  gen_fault_docs.py       regenerate the fault code reference
  gen_ram_docs.py         regenerate the RAM map
  gen_code_map.py         regenerate the code map (modules, routines, where they run)
  isr_races.py            find races between the main program and interrupts
  gen_xdf.py              TunerPro definitions xdf/ of all images; xdfcheck.py checks them
  fixcal.py               after an edit in TunerPro: slopes, checksum, check of the changes
  make_cal.py             build an edited calibration from a recipe (edited/)
  gen_map_docs.py         regenerate the pages with the maps and the changes of Mopar
  calib.py                access to every calibration item of every image, used by the four above
  fccdis.py               code/data separation (recursive descent disassembler core)
  import_lloyd.py         one-time import of Robert Lloyd's annotations
docs/en, docs/ru          documentation (English / Russian), start with docs/en/README.md
xdf/                      TunerPro definitions of the 17 original images (generated)
edited/                   edited calibrations on the original program (R&D): recipes, changes, measurements
enhanced/                 FCC Enhanced, the modified firmware (experimental)
registry/                 local research register (JSON + generated Markdown, split from the bench register 2026-12-22)
research/                 FCC stock research and the HC11 emulator moved from ECU-Test-Bench (core: research/tools/verify_fcc_binary_isr.mjs)
docs/migration/           what was moved here, with source hashes
```

## Quick start

1. Build the vasm assembler (6800 family, Motorola syntax) - see [docs/en/building.md](docs/en/building.md).
2. `python tools/build.py` - assembles both variants into `build/` and checks the SHA-256.
3. `python tools/build.py --base B559` - the same for the eleven B559 images (into `build/B559/`);
   `--base B4F3` and `--base B4C2` for the other two code bases.

Expected output:

```
5269718: OK - byte-identical to the original image (sha256 db0b8819...)
5007033: OK - byte-identical to the original image (sha256 12182bc2...)
```

No ROM dump is needed to build. Dumps are only needed to regenerate the source with
`tools/gen_source.py` (see [roms/README.md](roms/README.md)).

## Documentation

**[Documentation index](docs/en/README.md)**: every page with its contents, and where to start for which question. **[Project page](docs/en/project.md)**: goals, state, plan, rules.

| Topic | Pages |
|---|---|
| How it works | [From the sensors to the outputs](docs/en/data_flow.md), [algorithms](docs/en/engine_control.md), [architecture](docs/en/architecture.md) |
| Tables | [Calibration guide](docs/en/calibration_guide.md) by task, [maps with real axes](docs/en/calibration_maps.md), [reference](docs/en/calibration_tables.md) of all 1,039 items, [what Mopar changed](docs/en/mopar_changes.md) |
| Editing | [TunerPro](docs/en/tunerpro.md), [edited calibrations](edited/README.md) |
| Code and memory | [Code map](docs/en/code_map.md), [RAM map](docs/en/ram_map.md), [code bases](docs/en/code_bases.md), [free space](docs/en/free_space.md) |
| Hardware | [Inputs and outputs](docs/en/io_map.md), [connector](docs/en/pcm_connector.md), [companion chip and CCD bus](docs/en/ccd_and_link.md) |
| Diagnostics | [Scan tool, tests, ISO 9141 / J1979](docs/en/diagnostics.md), [fault codes](docs/en/fault_codes.md), [OBD-II monitors and drive cycle](docs/en/obd_monitors.md) |
| Quality of the original | [What was found](docs/en/stock_findings.md), [main program against interrupts](docs/en/isr_races.md), [results in the simulator](docs/en/emulation_results.md) |
| Working on it | [Building, workflow](docs/en/building.md), [simulator](emulator/README.md) |

## Status

- **Rebuilding:** 17 images on four code bases (B4CC 2, B559 11, B4F3 3, B4C2 1), byte for byte, checked in CI.
- **Code:** 20,018 instructions in 615 routines, all described and compared with the code instruction by instruction. 7 instructions in four fragments are never reached.
- **Calibration:** 1,039 items described in English and Russian, with unit, axis and reader.
- **RAM and I/O:** all 615 used addresses named and described, with scale and bits.
- **Checked in the simulator:** 791 checks, all passed, on the 17 original images; the runs reach 73 % of the instructions of 5007033.
- **Not done:** nothing has been confirmed on a real controller yet. The undocumented chips (I/O device at `$0400`, companion chip) are described only as far as the program shows what they do.
  Code base B588, a different generation of 1993, is not ported.

To improve a description, edit `annotations/` and run `python tools/regenerate.py`.

## Roadmap

1. Run Enhanced C4 in the simulator with the same checks as the original. **Done, December 2026.**
2. An [OEM Bugfix](enhanced/oem-bugfix/README.md) build: only corrections of the [errors found](docs/en/stock_findings.md). **Done, December 2026,** for all 17 images, checked in the simulator only.
3. Gain processor time, there is almost none left at 6000 rpm. **Done, December 2026:** [OEM Fast](enhanced/oem-fast/README.md), same results, main loop 20 instead of 35 ms at 6000 rpm, checked in the simulator only.
4. Test with a real controller. **Prepared, December 2026:** [what to measure, with what, and the expected values](docs/en/bench_test.md); the first level needs only a supply and a scan tool.
5. Enhanced functions one by one, each an option in a folder of its own that [one command](enhanced/README.md#options) removes again: 16-bit MAP and what follows from it, wider maps, wideband input, logging.<!-- option map16 --> **Begun, December 2026:** [MAP16](enhanced/map16-option/README.md)<!-- /option map16 --><!-- option fuel16 -->, [FUEL16](enhanced/fuel16-option/README.md)<!-- /option fuel16 --><!-- option spark16 -->, [SPARK16](enhanced/spark16-option/README.md)<!-- /option spark16 --><!-- option rise16 -->, [RISE16](enhanced/rise16-option/README.md)<!-- /option rise16 --><!-- option wide16 -->, [WIDE16](enhanced/wide16-option/README.md)<!-- /option wide16 --><!-- option map16 -->, checked in the simulator only.<!-- /option map16 -->

Details and reasons: [project page](docs/en/project.md). Open items, also those that wait for a dump or a measurement: [TODO.md](TODO.md).

## Credits and legal

- Original firmware and calibrations: (c) 1994 Chrysler Corporation; Mopar Performance calibration
  by Chrysler / Mopar.
- The disassembly this project starts from, including most names, was made by **Robert Lloyd**
  (shelgame, BoostButton LLC, author of Turbonator and co-author of MP Tune), and published for free
  in the Turbonator release folder. Table definitions come from the MP Tune definition files by
  Robert Lloyd and Morris Terveen.
- The restructuring, build system, tools, additional analysis and documentation are this project's.

This repository is a non-commercial, educational and interoperability project for owners of these
cars. It does not claim any rights over Chrysler's or Robert Lloyd's work. The project's own tools
and documentation are released under the MIT license (see [LICENSE](LICENSE)); that license does not
apply to the firmware content. See [NOTICE](NOTICE). Rights holders who object can open an issue and
the material will be removed.

Modifying engine controller firmware can damage an engine and may affect emissions compliance. Use
at your own risk.


## Shared research references

See [RESEARCH_REFERENCES.md](RESEARCH_REFERENCES.md) for architecture-scoped research evidence and the cross-project register.

[Current Stock-first S01 worklist](https://github.com/DDex89/ECU-Test-Bench/blob/main/STOCK_S01_WORKLIST.md#fcc--hc11) (private bench repository): selected stock evidence, remaining exact-ROM execution and deferred physical gates.
