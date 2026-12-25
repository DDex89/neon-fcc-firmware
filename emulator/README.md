# Simulator of the whole control unit

[Русская версия](README.ru.md)

Runs an **unmodified ROM image from reset** on a simulated FCC with a simulated engine: 68HC11 core, timers, A/D converter, SPI and
SCI, internal EEPROM, the I/O device at `$0400`, the companion chip, the output driver chip, sensors, starter, engine and vehicle.
The firmware does not know that it is not in a car: it has to start the engine, idle, run closed loop, store faults and answer a
scan tool by itself.

It was written for the original images. The results are in [docs/en/emulation_results.md](../docs/en/emulation_results.md), what
they revealed about the firmware is in [docs/en/stock_findings.md](../docs/en/stock_findings.md).

## Files

| File | |
|---|---|
| `hc11.h` | 68HC11 core: all instructions with their cycle counts |
| `fcc_sim.c` | Peripherals, external chips, engine, vehicle, scenario player. One C file, no dependencies |
| `fcc_emu.py` | Python side: builds the simulator, knows the 17 images and the names from `annotations/`, returns traces and faults |
| `test_stock.py` | The checks of the original images; `--docs` rewrites the results page |
| `test_oem_bugfix.py` | Shows every repair of [OEM Bugfix](../enhanced/oem-bugfix/README.md) at work: the original must fail, the repaired image must not |
| `race_check.c` | Two program pieces, main program and interrupt, in every possible interleaving; used by `test_oem_bugfix.py` |
| `test_oem_fast.py` | Proves that the faster routines of [OEM Fast](../enhanced/oem-fast/README.md) give the same results, and measures the gain |
| `equal_check.c` | Runs a routine or a piece of code of two images on the same inputs and compares the results: all inputs where possible, random ones otherwise. For any rewritten HC11 routine |
| `test_enhanced.py` | Compares a modified image (5007033 or `--part`) with the original: steady points, air pressure, starts, MAP sensor faults, PID `$0B`, limit of injection. For FCC Enhanced and OEM Bugfix |
| `load_profile.py` | Processor load over engine speed, time per interrupt and main loop pass by routine, also as difference between two images |
| `bench_expect.py` | What a real FCC should show on the table and on the bench, for all images and builds; writes `bench_expected.json` and the tables of [bench_test.md](../docs/en/bench_test.md). `tools/fcc_peek.py` compares a real controller with them |
| `patterns/` | Crank and cam signals of generators: `neon95.csv` and `neon95.h` (the Neon), `bench_lab.csv` (test pattern of ECU-Test-Bench, `PROFILE LAB`) |
| `monitor_points.py` | Searches the throttle and load at which the EGR and catalyst monitors of an image run; the results are the test points in `test_stock.py` |
| `core_vectors.c`, `core_compare.mjs` | Comparison with the second, independent core in `research/tools/verify_fcc_binary_isr.mjs` |

## Run it

Needs a C compiler and Python 3. The images are taken from `build/` after `tools/build.py`, otherwise from `roms/<part>.bin`.

```
python3 emulator/test_stock.py                       # all 17 images, about 25 minutes on two cores
python3 emulator/test_stock.py 5007033               # one image, one to three minutes
python3 emulator/test_stock.py 5007033 --only idle,cruise
python3 emulator/test_stock.py --docs                # and write docs/en|ru/emulation_results.md
```

A run of your own:

```python
import sys; sys.path.insert(0, "emulator")
from fcc_emu import Image
r = Image("5007033").run("""0 key 1
0 coolant 85
3 starter 1
4 starter 0
20 ectv 5
60 end""", watch=["EngineRpm_HB:2", "CoolantTemp", "InjectorPulsewidth_HB:2"], step_ms=100)
print(r.at("rpm", 59), r.at("InjectorPulsewidth_HB", 59), r.faults())      # ['22/P0118']
```

`watch` takes the names of the [RAM map](../docs/en/ram_map.md) or hexadecimal addresses, `:2` reads 16 bits. For the other code
bases the addresses are translated. `Image(name, path="my.bin")` runs another file with the same layout. If it has the 16-bit MAP conversion of FCC Enhanced, it gets a sensor with the line of its calibration.
With `events=True`, `trace=[0x144B]` writes the registers to `r.events` every time the program passes that address (address of the image itself, `Image.addr()` translates).

## Scenario

One line per event: time in seconds, key, value. The run ends at `end`.

| Key | Value |
|---|---|
| `key`, `starter`, `clutch`, `brake`, `ac` | 0 or 1 |
| `tps` | accelerator, % |
| `gear`, `grade` | 0-5; slope in % |
| `fuel`, `fuelv` | tank, % (default 50); voltage of the fuel level sensor instead |
| `wide5`, `wide0`, `widepin` | a wideband sensor: lambda at 5 V (0 = none, the default) and at 0 V (default 0.5); in place of the upstream sensor (8, the default) or of the downstream one (7). The voltage follows after 0.1 s of the sensor |
| `widestep` | time between two values at the output of its controller, s (default 1/12, factory setting of an Innovate LC-2) |
| `widedelay`, `widev` | way of the exhaust gas to the wideband sensor, s (default 0.15); force its voltage, 0-5 V |
| `egr` | exhaust gas that flows with the EGR valve open, as a share of MAP: 0 (default) or about 0.1 |
| `purge` | fuel vapour through the purge solenoid as a share of the engine's fuel at full duty and idle vacuum: 0 (default) or about 0.15, for the purge monitor of 5269646 |
| `catdead`, `o2lag`, `heaterfault` | 1: catalyst without effect; time constant of the upstream O2 sensor, s; dead heater, 1 upstream, 2 downstream, 3 both |
| `injgain` | fuel per injector opening time, 1.4 = fits the calibration |
| `injrail` | fuel pressure over the air outside, kPa: the injector then gives less against a high manifold pressure and more against vacuum. 0 (default) = always the same flow |
| `coolant`, `ambient`, `baro` | °C, °C, kPa. With a standing engine the manifold follows `baro` at once. At a held high speed without vehicle speed the model overheats and the firmware stores a sensor fault: repeat `coolant` every second |
| `battery` | volts, fixed instead of the alternator model |
| `rpm`, `speed`, `maphold` | force engine speed, vehicle speed, MAP instead of the model |
| `o2` | 1 sensor always lean, 2 always rich, 3 stuck in the middle |
| `tpsv`, `mapv`, `ectv`, `iatv`, `ambv`, `cruisev` | force the sensor voltage, 0-5 V |
| `knock` | knock sensor signal, A/D counts over the quiet signal of 20; -20 = no signal |
| `knockadv` | the engine knocks when the spark comes earlier than this angle, the signal grows with the difference; 0 (default) = off |
| `nocam` | 1: no camshaft signal |
| `crankinv`, `caminv` | 1: crankshaft or camshaft signal inverted |
| `pattern`, `edgegrid` | crank and cam signal of a generator from a file (`patterns/`), full path; its outputs change only every so many us |
| `noasd` | 1: no voltage at pin 42 when the ASD relay is on |
| `driverfault`, `linkfault` | bits that the output driver or the companion chip reports back wrong |
| `linkmute`, `linkwait` | companion chip dead; its answer time in us |
| `switches` | switch byte of the companion chip, hex: `20` gear engaged (automatic), `40` brake, `80` power steering |
| `x409` | inputs at `$0409` that are inverted, hex: `04` A/C request, `02` cruise main switch |
| `vss` | speed sensor pulses per km (default 4971 = 8000 per mile) |
| `send` | bytes sent by the scan tool, hex |
| `iso`, `iso5` | 1: an ISO 9141 tester holds the K-line; 5 baud address, hex |
| `rxgap` | pause between the bytes of the tester, s |
| `ccd` | message received from the CCD bus, three bytes hex |
| `poke`, `eeprom` | write one byte into RAM or EEPROM |
| `reset`, `power` | reset pin; power lost (RAM gets random contents) |
| `mark` | start the statistics from here |

The statistics include the longest main loop pass, the longest time with interrupts masked, the largest stack depth, COP resets,
illegal instructions, writes to addresses where nothing is, reads of RAM that was never written, lost crank edges and the time spent
in every interrupt.

## What is certain and what is assumed

| Part | Source |
|---|---|
| CPU | Motorola documentation. Checked against the independent core of the repository: 30,324 random cases of 304 opcodes without a difference. The V flag after `DAA` is undefined, `FDIV` overflow was not compared |
| Timers, A/D, SPI, SCI, COP, EEPROM | Motorola documentation, only the modes that the firmware uses |
| Order of the interrupts | Motorola documentation: the bits PSEL3-0 of `HPRIO` can be written only while interrupts are masked. Until 24 December 2026 the simulator accepted the write at any time and so served the 1.9 ms tick before the crank; the lost crank edges reported until then came from that |
| E = 2 MHz | Follows from the baud rates of the diagnostic link |
| Crank and cam pattern | Derived from the tables of the firmware ([engine_control.md](../docs/en/engine_control.md)); one edge per turn is 1.13 degrees early, as the speed constants of the firmware demand; the firmware synchronises to it and the measured spark angle agrees with the command (median difference 0.3 to 0.6 degrees). Not compared with a real sensor recording |
| I/O device `$0400`, companion chip | No documentation exists. The behaviour is what the firmware expects: ready bit, checksums, code complement, injector events. **The answer time of the companion chip (20 us per byte) is a guess**; between 5 and 50 us the results stay the same |
| 4 us per pulse width count | Inferred, see [engine_control.md](../docs/en/engine_control.md) |
| Injector flow | Chosen so that the fuel trim at warm idle is small. So the simulator **cannot tell whether a calibration is rich or lean** by a few percent |
| Engine | Mean value model: air through throttle and idle valve, manifold filling, volumetric efficiency, fuel film in the port, torque from charge, mixture and spark angle, friction, coolant. Plausible numbers of a 2.0 litre engine, none measured on a Neon |
| Mixture after a start below 0 °C | The model stays lean: after a start at -20 °C the short-term trim reaches +20 to +25 %, near its limit, and the oxygen sensor can stay in its middle range so long that the firmware drops the closed loop for a moment (speed dips by about 250 rpm). This comes from the model and says nothing about the original |
| Vehicle | 1150 kg, manual gearbox of the Neon. The images for the automatic are driven with the same gearbox and the gear switch closed |
| Catalyst, EGR, O2 heaters | Only "works" or "does not work", enough to see what the OBD-II monitors decide. EGR adds pressure to the manifold; a dead catalyst lets the downstream sensor follow the upstream one; a cold sensor reads a higher voltage under the test load. The amounts are assumptions |
| Knock, misfire, EVAP | Not modelled. Knock can only be injected as a signal |
| Mileage record in the EEPROM | A unit with 8,250 miles; a blank EEPROM gives code 62 |

What was measured for the [findings](../docs/en/stock_findings.md) can be repeated with `python3 emulator/probe_findings.py NAME --parts all`; `--help` lists the probes.

What the simulator can show: that code paths work together, that timing and state machines hold, which fault is stored for which
electrical failure, how the protocols answer. What it cannot show: emissions, power, drivability and anything that depends on the
real engine or on the electronics around the CPU. A result from here is not a release for a car.

## Checks of the core

```
gcc -O2 -Iemulator -o build/core_vectors emulator/core_vectors.c
build/core_vectors 100 > build/vectors.txt && node emulator/core_compare.mjs build/vectors.txt
```

The older HC11 tools in `research/tools` execute single routines or interrupt handlers for the work on FCC Enhanced. They stay as they
are and serve as the second opinion for the core.
