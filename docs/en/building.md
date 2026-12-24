# Building and verifying

## What you need

- **Python 3.8 or newer.** The build script uses only the standard library.
- **vasm**, built with the 6800-family backend and the Motorola syntax module. The executable is
  called `vasm6800_mot`. vasm's home page is <http://sun.hasenbraten.de/vasm/>. The CI builds it from
  [`tools/third-party/vasm-mirror-a13e7e728a3dd5a9ba468bf479119e0bc23e70fd.zip`](../../tools/third-party/vasm-mirror-a13e7e728a3dd5a9ba468bf479119e0bc23e70fd.zip) — the GitHub mirror `StarWolf3000/vasm-mirror` at commit
  `a13e7e728a3dd5a9ba468bf479119e0bc23e70fd`, which the mirror no longer serves (SHA-256 and
  provenance in [VASM_ARCHIVES.md](../../tools/third-party/VASM_ARCHIVES.md)).
- To regenerate the source (optional): `pip install capstone` and the ROM dumps (see `roms/README.md`).
- For the simulator (optional): a C compiler (`gcc` or `clang`), see [emulator/README.md](../../emulator/README.md).

## Building vasm

### Linux / macOS

```sh
unzip tools/third-party/vasm-mirror-a13e7e728a3dd5a9ba468bf479119e0bc23e70fd.zip -d vasm-source
cd vasm-source/vasm-mirror-a13e7e728a3dd5a9ba468bf479119e0bc23e70fd
make CPU=6800 SYNTAX=mot
# result: ./vasm6800_mot
```

### Windows (Visual Studio)

Open the "x64 Native Tools Command Prompt for VS" (it comes with any Visual Studio edition that has
the C++ workload), then:

```bat
tar -xf tools\third-party\vasm-mirror-a13e7e728a3dd5a9ba468bf479119e0bc23e70fd.zip -C %TEMP%
cd %TEMP%\vasm-mirror-a13e7e728a3dd5a9ba468bf479119e0bc23e70fd
nmake -f Makefile.Win32 CPU=6800 SYNTAX=mot
rem result: vasm6800_mot.exe
```

## Building the firmware

Tell the build script where vasm is, in one of three ways:

- set the `VASM` environment variable to the full path of the executable;
- copy the executable into `tools/bin/`;
- put it on your `PATH`.

Then:

```sh
python tools/build.py            # all variants
python tools/build.py 5007033    # one variant
```

The images are written to `build/<variant>.bin`, with listings in `build/<variant>.lst`. The script
compares the SHA-256 of each image with the hash recorded in `annotations/variants.json` and fails on
any difference.

When you start changing the code, the hash check will fail by design. Use
`python tools/build.py --no-verify <variant>` for modified builds, and keep the unmodified variants
building byte-identically.

## Working in Visual Studio / VS Code

Use "Open Folder" on the repository. The sources are plain text, and both the build and the
regeneration are command-line Python scripts, so they can run as external tools or tasks. Any editor
with a "Motorola 68000/6800 assembly" syntax mode highlights the files reasonably well.

## How the source is produced

The files in `src/` are generated, and committed so that anyone can read and build them without
extra tools. They are produced from two inputs:

1. A ROM dump of each variant (not included in the repository).
2. The annotation database in `annotations/`. All addresses are those of B4CC:

| File | Contents | Goes to |
|---|---|---|
| `routines.md` | names and descriptions of the routines, written by hand | headers in `src/`, code map |
| `rom_labels.json`, `ram_symbols.json` | names of code, data and RAM locations | everywhere |
| `cal_items.json` | every calibration item: English and Russian text, unit, input variable `x`, unit of the result `y` | calibration reference, comments |
| `ram_desc.json`, `ram_bits.json` | every RAM and I/O address: meaning, scale, meaning of the bits | RAM map, comments |
| `tables.json` | name, type and axes of the tables from the MP Tune files | layout of `src/cal/` |
| `code_seeds.json`, `indirect.json`, `pointer_words.json` | entry points that static analysis cannot find, targets of indirect jumps, data words that are pointers | disassembly, code map |
| `modules.json` | split of the address space into source files | `src/code/` |
| `isr_races.json` | verdicts for the candidates of `tools/isr_races.py` | [isr_races.md](isr_races.md) |
| `variants.json` | the images of the base with their hashes | build |
| `comments.txt` (optional) | comments for single instructions, `ADDR  text` | `src/` |
| `bases/<base>/` | address map to another code base, notes for its own code | `src_b559/` and the others |

`tools/gen_source.py` disassembles the code by recursive descent: it starts from the interrupt vectors
and the code seeds and follows every branch and call. It then prints every byte as either an
instruction or data, with labels, routine headers and automatic comments: the meaning of a hardware
register or calibration table, and a one-line summary of the called routine.

Never edit `src*/` by hand: the next regeneration overwrites it.

## Workflow

```sh
# 1. change annotations/ (for example describe a routine in routines.md or an item in cal_items.json)
# 2. generate the sources of all bases and all generated pages, build the 17 images, check the links
python tools/regenerate.py
# 3. the same, and check that the FCC Enhanced builds did not change: they patch the generated source by text
python tools/regenerate.py --enhanced
# 4. only after changes of the simulator or of the checks (about 10 minutes on two cores)
python emulator/test_stock.py --docs
```

`regenerate.py` runs `gen_source.py` for each base, then `gen_cal_docs.py`, `gen_fault_docs.py`, `gen_ram_docs.py`, `gen_code_map.py`, `isr_races.py --docs`, `gen_xdf.py` with `xdfcheck.py`, `gen_map_docs.py` and `make_cal.py --all`. Each of them can also be started alone.
It needs all 17 ROM dumps in `roms/`. The expected hashes of the Enhanced builds are in `enhanced/build_hashes.json`; after an intended change of `enhanced/` they are stored with `--enhanced --accept`.

| Generated, do not edit | From |
|---|---|
| `src/`, `src_b559/`, `src_b4f3/`, `src_b4c2/` | `gen_source.py` |
| `calibration_tables.md`, `calibration_variants.md` | `gen_cal_docs.py`, `cal_units.py` (scales) |
| `ram_map.md` | `gen_ram_docs.py` |
| `fault_codes.md` | `gen_fault_docs.py` |
| `code_map.md` | `gen_code_map.py` |
| `calibration_maps.md`, `mopar_changes.md` | `gen_map_docs.py` |
| `xdf/*.xdf` | `gen_xdf.py` |
| `edited/*/changes.md`, `changes.ru.md` | `make_cal.py` |
| `isr_races.md` | `isr_races.py --docs` |
| `emulation_results.md` | `emulator/test_stock.py --docs` |

Everything else in `docs/` is written by hand, always in both languages.

## Other code bases

The factory code base B559 is built the same way from its own generated source in `src_b559/`:

```sh
python tools/build.py --base B559            # all eleven B559 images
python tools/build.py --base B559 4874154    # one image
```

The code bases B4F3 and B4C2 work the same way (`--base B4F3`, `--base B4C2`, sources in
`src_b4f3/` and `src_b4c2/`). The images go to `build/<base>/`. The B559 source is not annotated separately. It is generated from the
same annotation database, with every address moved to B559 through a translation map:

- `annotations/bases/B559/base.json` - code ranges, RAM differences, the variants and their hashes;
- `annotations/bases/B559/map.json` - runs `[lo, hi, delta]` of B4CC addresses and how far they move;
- the same file names as in `annotations/` (`rom_labels.json`, `ram_symbols.json`, `routines.md`,
  `comments.txt`, ...) for names and notes of code that exists only in B559, keyed by B559 addresses.

`tools/port_base.py` builds the map. It aligns the two programs instruction by instruction (ROM
operands masked first, then compared after translation) and derives the calibration runs from the
pairs of calibration addresses that matching instructions use:

```sh
python tools/port_base.py --base B559 --ref roms/5269718.bin --img roms/4874154.bin \
    --cal-img 4874164.bin \
    --code-ref 1200:B4CD,E229:FFD6 --code-img 1200:B55A,E229:FFD6
python tools/gen_source.py --roms roms --base B559
python tools/build.py --base B559
```

The calibration is aligned byte by byte, so `--cal-img` should be a B559 image of the same application
as the reference: 5269718 is rev B of 4874164. (4874164 itself is not among the build variants because
its $FF50 byte was edited, but its calibration is fine for the alignment.)

An annotation added for B4CC therefore appears in B559 at the next regeneration. The generator prints
how many labels, comments and routine notes had no counterpart; for B559 that count is zero. The
differences between the two code bases are described in [code_bases.md](code_bases.md#b559-compared-with-b4cc).

## Why the rebuild is exact

- Every instruction is printed with an explicit addressing mode: `<` forces direct (8-bit) and `>`
  forces extended (16-bit) addressing, so the assembler cannot pick a different encoding.
- Anything that is not decoded as code is emitted as data bytes, so a wrong code/data guess can make
  the source harder to read but never changes the output.
- Labels that point inside an instruction or a data run are defined as absolute equates
  (`src/inc/inner_labels.inc`).
