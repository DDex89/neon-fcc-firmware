# OEM Fast: same results, more processor time

[Русская версия](README.ru.md)

24 December 2026. **Checked in the simulator only, not on a controller and not in a car.** No image is published; everybody builds from his own original.

The original has [no processor time to spare](../../docs/en/stock_findings.md#2-processor-load): at 6000 rpm the interrupts take 78 % of it and the main loop, planned for 10.75 ms, needs 35 ms. This build computes the same values with less work. It is step 3 of
the [plan](../../docs/en/project.md#plan) and the base for every extension. It contains the [OEM Bugfix](../oem-bugfix/README.md) repairs, exists for all 17 images, adds no function and changes no calibration value beyond the switch of code 53 that OEM Bugfix sets.

## What it gains

Share of the time in interrupts, mean pass of the main loop; 30 % throttle: [sim]

| rpm | 5007033 original | 5007033 OEM Fast | 4874159 original | 4874159 OEM Fast |
|---|---|---|---|---|
| 900 | 32 %, 11.5 ms | 30 %, 10.8 ms | 31 %, 13.7 ms | 30 %, 12.1 ms |
| 2000 | 41 %, 13.7 ms | 39 %, 11.6 ms | 39 %, 16.7 ms | 38 %, 14.5 ms |
| 3000 | 51 %, 16.2 ms | 46 %, 12.8 ms | 51 %, 20.6 ms | 46 %, 16.7 ms |
| 4000 | 59 %, 19.0 ms | 52 %, 14.2 ms | 58 %, 24.1 ms | 51 %, 18.7 ms |
| 5000 | 69 %, 24.8 ms | 61 %, 17.2 ms | 70 %, 33.9 ms | 62 %, 23.3 ms |
| 6000 | 78 %, 35.1 ms | **66 %, 20.1 ms** | 76 %, 42.1 ms | **65 %, 26.1 ms** |
| 7000 | 86 %, 54.8 ms | 75 %, 26.3 ms | 87 %, 100 ms | 75 %, 35.7 ms |

Spark, fuel factors and throttle enrichment, which the main loop calculates, are therefore at 6000 rpm 15 ms fresher on average. The crank interrupt takes 583 instead of 733 us. DRB command `$15 $04 $54` (longest pass, units of 0.512 ms) must give about `$17` at
idle, `$20` after 3000 and `$31` after 6000 rpm in 5007033, the original `$1A`, `$26` and `$56`.

## What was rewritten

| Place (B4CC) | Task | Why it was slow | Cycles before, after |
|---|---|---|---|
| `$FA9D` | Curves, 45 calls per main loop pass | Counted in the slow register Y and always multiplied twice; most slopes are below 1 and need one multiplication | 86, 67 in driving at 6000 rpm; long curves with 14 points can take longer than before (344 instead of 308), the calibrations have at most 8 |
| `$B437`, `$B3CA` | Maps, 9 calls per pass and one per cylinder | Three interpolations through a pointer to a routine; now in line, equal neighbours without multiplication | 343, 234 and 544, 390 |
| `$FC0E` | Product of 16-bit fuel factors, 4 per cylinder | General case for every call, although the factor is 1.0 to 1.996 nearly always | 168, 89 on average; 19 for exactly 1.0 |
| `$897E`-`$8A94` | Five filters of throttle, MAP and engine speed in the crank interrupt | Three multiplications and a call each; now two in line | 560, 323 for all five |
| `$7F35` | Which cylinder gets fuel now, at three of four crank edges | A loop shifted a mask in memory | 128, 55 |
| `$8B5C` | Cylinders already past the new injection timing | The same | 94, 55 |

About 650 bytes are rewritten in their old places, 265 bytes of new code stand in free ROM from `$FDEC`. No RAM is used. The source is [oem_fast.asm](oem_fast.asm); `report.json` lists every place.

## Build

```sh
python3 tools/build.py                                               # originals, or put them into roms/
python3 enhanced/oem-fast/build_oem_fast.py 5007033 5269718          # without a number: all 17
python3 enhanced/oem-fast/build_oem_fast.py --image 5007033=my.bin   # an edited calibration on the original program
```

Result: `build/oem-fast/<number>-OEM-FAST.bin`. The TunerPro definition of the original fits, no calibration item moves. Hashes: [build_hashes.json](../build_hashes.json).

## How the equality was proven

Original and new code run on the same inputs in the 68HC11 core of the simulator, results and stack are compared ([test_oem_fast.py](../../emulator/test_oem_fast.py), [equal_check.c](../../emulator/equal_check.c)):

| Part | Inputs per image | Differences |
|---|---|---|
| Curves | every x of all 158 curves the program names, and of 40,000 random curves, also disordered ones | 0 of 10.3 million |
| Maps | every pair of coordinates of all 16 maps, and 3,000 random maps, signed and unsigned | 0 of 25 million |
| 16-bit scaling | all 16.7 million products with factor 1.0 to 1.996, 20 million others | 0 of 36.8 million |
| Pieces of the crank interrupt | 2 million random states of RAM and filter factors for each of the five | 0 of 10 million |

Which registers the callers still read after a routine was determined for all calls in all four code bases ([liveness.py](../../tools/liveness.py)); the new code leaves only those different that nobody reads. One path stays open on paper: a leftover of X could reach the echo
of the DRB line if fault codes are being flashed and a RAM download runs at the same moment. The original sends a meaningless leftover there as well.

The whole controller:

| Check | Result |
|---|---|
| The checks of the original on the 17 images | 791 checks, none failed; two monitor checks depend on the moment of the start, [see below](#monitors-that-count-passes) |
| The OEM Bugfix repairs in the faster images, five images | all shown again |
| Spark and fuel at 35 steady points up to 6500 rpm, 250 s after the start, five images | delivered spark within 1.2 degrees on average, fuel within 3.0 %; the largest fuel difference is at 6500 rpm, where the original still enriches after four minutes. After ten minutes 0.577 against 0.577 (5269712), 0.595 against 0.596 (5007033) |
| Pressure changes, starts, sensor faults, diagnosis compared with the original, five images | all passed |

## What still changes

The results are the same, their timing is not. **Everything that the program counts in passes of the main loop runs faster in real time**, because the passes are shorter: the enrichment after a start fades sooner, idle control and learning step more often, waiting times of
diagnosis are shorter. In 5007033 that is 6 % at idle and 43 % at 6000 rpm, in 4874159 12 % and 38 %. All of them come closer to the 10.75 ms per pass for which they are written; none becomes shorter than that. Example: held at full throttle and 6500 rpm
40 s after the start, the mixture is lambda 0.63 instead of 0.59, because the original still enriches; after five minutes both give 0.687. [sim]

**The moment of a single spark moves a little.** The calculated angle is the same, but the original does not hit it exactly: at the second crank edge it [recalculates the spark time](../../docs/en/stock_findings.md#behaviour-that-looks-like-an-error-but-is-not) and fires at once
if less than 64 us remain. With shorter interrupts this happens at other speeds. Deviation of the delivered from the calculated angle, 1000 to 7000 rpm: [sim]

| | Original: median, 95 %, maximum | OEM Fast |
|---|---|---|
| 5007033, closed throttle | 0.9, 3.0, 4.2 degrees | 0.8, 2.8, 4.0 |
| 5007033, full throttle | 0.7, 2.4, 4.7 | 0.7, 2.4, 4.5 |
| 4874159, closed throttle | 0.9, 2.6, 3.2 | 0.8, 2.2, 3.6 |
| 4874159, full throttle | 0.7, 2.2, 4.4 | 0.6, 2.3, 4.2 |

The calculated angle itself agrees at all 25 speeds in 5007033 and at full throttle in 4874159. With closed throttle at a held speed 4874159 keeps the idle correction of the moment when idle was left: 26.5 to 30 degrees at 2750 rpm, in the original just as in OEM Fast.

The factory calibration was made with the slow program. If something in a real car depends on that slowness, it will show in the first minutes after a start and at idle. That is what to look at first.

### Monitors that count passes

*Found 25 December 2026, not repaired yet.* Two OBD-II monitors measure a reaction over a fixed number of main loop passes. With shorter passes the reaction has less time:

| Monitor | What happens | Images |
|---|---|---|
| EGR flow (P0401) | It closes the valve and expects the mixture correction to change by 38 within 153 passes. These last 3.0 s in the original and 2.5 s here; the change reaches about 44 there and 32 here. With a working valve the test passes in 8 of 8 starts with the original, in **4 of 8** here: a possible false P0401 | 5269709 and 5269646 at their test point of 2176 rpm. The ten other images with this monitor: 8 of 8, no difference |
| O2 sensor response (P0133) | With a sensor slowed down by 2.5 s idle hunts and the test is interrupted. Finished on the first trip in 8 of 8 with the original, 15 of 24 here. A slow sensor is then recognised one trip later | seen in 4874156 and 5269712 |

The flow of a real EGR valve is not known, so how close a car comes to this limit is open. 5007033 and 5269718 do not run these monitors. The first check of this page had passed because its three starts happened to be good ones. The repair would be to lengthen these two times in the calibration by the gained share, 153 to about 184 passes; it is not
in the images yet.

## Enhanced C4

`build_fast_experiment.py` puts the same code and the repairs into [Enhanced C4](../engine-test/rev-c4-experiment/README.md) with its atmospheric layer. C4 has used up the free ROM. The new code stands in `MonitorO2Response`, an OBD-II test that is contained in 5007033 but never called; 1,617 bytes
of it remain free, and all code of this kind in the B4CC program together is [8.5 KB](../../docs/en/free_space.md#rom).

| rpm | Original | C4 before | C4 with OEM Fast |
|---|---|---|---|
| 900 | 32 %, 11.5 ms | 32 %, 12.1 ms | 31 %, 11.1 ms |
| 3000 | 51 %, 16.2 ms | 52 %, 17.7 ms | 49 %, 14.4 ms |
| 5000 | 69 %, 24.8 ms | 71 %, 28.2 ms | 64 %, 20.3 ms |
| 6000 | 78 %, 35.1 ms | 81 %, 44.4 ms | **71 %, 24.7 ms** |
| 7000 | 86 %, 54.8 ms | 91 %, 143 ms | 80 %, 35.1 ms |

C4 with its 16-bit pressure calculation is now faster than the original at every speed. It passes all 46 checks of the original, all 27 of the direct comparison (measured after the enrichment of the start has faded) and shows every OEM Bugfix repair. It stays an experiment, injection above 111.6 kPa is still blocked.

## What is left

- The external watchdog is served in the crank interrupt above 5504 rpm with a pulse of 35 us, and the alternator output needs a pulse of 45 us in every second tick. The program waits both out, 1 to 2 % of the time. How long these pulses must be is known only from the
  hardware, so they stay.
- The rest of the main loop is spread over 60 routines without a single expensive one.
- Rare lost crank edges ([finding 3](../../docs/en/stock_findings.md#3-lost-crank-edges-at-high-speed)): much rarer, but not gone. Constant speeds from 5600 to 7200 rpm in steps of 20, at 15, 40 and 100 % throttle, five images, 1,215 points: the original loses edges at 17 of them, up to 46 in 4 s, OEM Fast at 2, one edge each. [sim]

The edges and the accuracy of the spark are measured with `python3 emulator/probe_findings.py edges_fine spark --roms build/oem-fast/%s-OEM-FAST.bin`; without `--roms` it measures the original.

## Limits

The simulator executes the real instructions of the image with correct timing, but engine, companion chip and I/O device are models. Before an engine runs on it: bench, then a comparison with the original chip in the same car.
