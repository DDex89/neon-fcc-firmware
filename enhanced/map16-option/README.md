# MAP16 option: the full pressure in 16 bits, with a way back

[Русская версия](README.ru.md)

25 December 2026. **Checked in the simulator only, not on a controller and not in a car.** No image is published; everybody builds from his own original.

The original keeps manifold pressure in one byte that ends at 104.6 kPa. This option lies on top of [OEM Fast](../oem-fast/README.md) and gives the program the real pressure, up to 255 kPa absolute, with whatever MAP sensor is fitted. It is the first function of step 5 of the
[plan](../../docs/en/project.md#plan) and exists for all 17 images.

**It does not make the engine ready for boost.** Fuel and spark are still calculated for 104.6 kPa at most. That is why the fuel is cut above 111.6 kPa, more than any natural air pressure.

## What it does

| | Original, OEM Fast | With the option |
|---|---|---|
| Pressure | `MapValue`, one byte, ends at 104.6 kPa | also `MapPressure16` (`$0464`, two bytes, 0.41 kPa per count), up to 255 kPa. `MapValue` stays as it was, for everything that reads it |
| MAP sensor | One line, fixed in the code | Slope, zero point and end of range in the calibration |
| Overboost fuel cut | Contained, but it compares the byte that ends at 104.6 kPa, so it never works | Works: at once above `MAP16CUT`, 111.6 kPa. The original limits above barometric pressure (`MPSHFT`, `MPSHFA`, `TRNTIM`) see the full pressure too; they are left switched off |
| OBD-II PID `$0B` | Ends at 105 kPa | Up to 255 kPa. The freeze frame still ends at 105 kPa |
| Reading at the upper end (short to 5 V) | Read as 104.6 kPa, drives on, rich | The same. But after a real pressure above 104.6 kPa that value is held, so that a sensor at its end does not switch the fuel on again |
| Substitute value for a failed sensor | From throttle and speed | The same value, independent of the sensor that is fitted |

With the original sensor nothing changes for the driver: every result is the same as in OEM Fast. That is the image to begin with.

## Way back

Nothing of what exists is replaced. If it does not work, take the first line that fits:

| | How | What you get |
|---|---|---|
| **1. Other chip** | Put the OEM Fast or the original chip back, with the original sensor | The state before. Those images are not touched by the option, their hashes are the same as before |
| **2. Switch** | `python3 enhanced/map16-option/build_map16_option.py --switch off IMAGE`, or in TunerPro `MAP16SW` = 0 and then `fixcal.py`. Two bytes change: `$DA26` and the checksum byte `$FF50` | The arithmetic of the original in the same program. For the original sensor. Tells whether the new arithmetic is to blame |
| **3. Remove** | `python3 enhanced/map16-option/build_map16_option.py --revert IMAGE` | OEM Fast, byte for byte, with the calibration of the image: tuning that was done in the meantime is kept |
| **4. Repository** | Everything of the option is in this folder, `emulator/test_map16.py` and `emulator/map16_check.c`. The state before it is commit [`6d31dfc`](https://github.com/DDex89/neon-fcc-firmware/tree/6d31dfc) | |

**With another sensor only 1 and 3 are a way back, together with the original sensor.** Switched off, the program reads the original sensor, whatever is plugged in; with a sensor for 250 kPa it would take 50 kPa for 35 and 100 kPa for 51 and run far too lean. The tool warns about it.

## Build

```sh
python3 tools/build.py                                                            # originals, or put them into roms/
python3 enhanced/map16-option/build_map16_option.py 5007033                       # original sensor; without a number: all 17
python3 enhanced/map16-option/build_map16_option.py 5007033 --sensor 0.5=0,4.5=250   # two points of the data sheet: volts = kPa absolute
python3 enhanced/map16-option/build_map16_option.py --image 5007033=my.bin        # an edited calibration on the original program
```

Result in `build/oem-fast-map16/`: the image, a TunerPro definition with the category *MAP16 option*, `report.json` with every changed place. `0.5=0,4.5=250` is an invented sensor for the tests, not a part number: take the two points from the data sheet of yours.

| Item | Address | Original sensor | |
|---|---|---|---|
| `MAP16SW` | `$DA26` | 1 | 0 = arithmetic of the original |
| `MAP16SLP` | `$DA27` | 19.94 kPa/V | Slope |
| `MAP16OFS` | `$DA29` | 8.97 kPa | Pressure at 0 V, may be negative |
| `MAP16MAX` | `$DA2B` | 104.6 kPa | End of range |
| `MAP16CUT` | `$DA2D` | 111.6 kPa | Fuel cut above it, absolute. Do not raise it before fuel and spark can handle boost |

After an edit in TunerPro: `python3 tools/fixcal.py edited.bin fixed.bin --against IMAGE`, with the image the edit started from. `--against` works for OEM Bugfix and OEM Fast as well.

**Change the sensor with `--sensor`, not in TunerPro alone.** Six more calibration bytes are in A/D steps and depend on the line of the sensor: `DefaultVoltsForBadMAP`, `MinMAPVolts`, `MPDAGL`, `MPDAGH`, `MPDELT`, `MPDELA` (a seventh, `MAPOffsetForBaroRead`, already has its smallest value). The builder converts them and
also enables **code 45**, overboost, which the factory has switched off in all 17 images: a fuel cut that leaves no code would be a riddle. `--revert` takes all of this back.

## What was checked

| Check | Result |
|---|---|
| New machine code in the 68HC11 core against a model and against OEM Fast, every possible input, 20,000 random sensor lines, all 17 images, two sensors ([map16_check.c](../../emulator/map16_check.c)) | 5.9 million inputs per image, 0 differences |
| Does this check notice errors? Six deliberately broken images per part number | all noticed |
| `--revert` for all 17 images, two sensors, also with an edited calibration | OEM Fast byte for byte, with the edit |
| `--switch off` | changes `$DA26` and `$FF50` only |
| The 46 to 49 checks of the original on all 17 images with the option, and on four images each switched off and with a sensor to 255 kPa | all passed but two, which OEM Fast itself does not pass reliably, see below |
| Spark, fuel, air pressure, starts, sensor faults and diagnosis against OEM Fast, one image per code base, option on and off, 35 steady points | all passed: fuel within 3 %, calculated spark angle within 1 degree |
| Manifold at 105 to 200 kPa in the whole controller | pressure right within 1.5 kPa, injection stops above 111.6 kPa, code 45, normal again at 90 kPa |

```sh
python3 emulator/test_map16.py                       # option and way back, all images, three minutes
python3 emulator/test_enhanced.py --part 5007033 --original build/oem-fast/5007033-OEM-FAST.bin --settle 60 build/oem-fast-map16/5007033-OEM-FAST-MAP16.bin
```

**The two exceptions belong to OEM Fast, not to this option.** They were found here because more moments were tried than before. In 5269709 and 5269646 the EGR monitor can report a missing flow although the valve works, and with an artificially slow O2 sensor the monitor for it finishes on the first trip in
two of three cases only. Both count passes of the main loop, which are shorter in OEM Fast ([details](../oem-fast/README.md#monitors-that-count-passes)). With and without the option the values are the same: mean EGR reaction 32.2 and 31.5, 38 are needed; slow sensor recognised in 16 and 15 of 24 trips.

### With a sensor to 255 kPa

- **Fuel** at 35 steady points in four images within 3 %, with one exception: 4874159 at 6500 rpm and 25 % throttle, exactly where the enrichment begins, is 8 % leaner, lambda 0.87 instead of 0.79. In overrun below 15 kPa it is up to 8 % less as well. The reason is the A/D converter: it has 8 bits, so one step is
  1.23 instead of 0.39 kPa. 16 bits in the program do not make the reading finer. The original already takes two readings per value and drops the half step of their mean; using it would halve the step. That is a possible refinement, not done here.
- **Fuel cut** at 140 and 200 kPa after two more injections at most, code 45 is stored, normal injection again as soon as the pressure is back.
- A failed sensor gives the same codes and the same substitute value. In some of the simulated failures at idle the engine caught itself once more before it stalled, after 5 to 10 instead of 3.4 s.

### Cost

248 bytes of ROM (`$DA20`-`$DB17`, 1,256 bytes stay free there), two bytes of RAM. The conversion in the crank interrupt takes 129 instead of 35 cycles; the 2 ms interrupt no longer converts for OBD-II and saves 16. Together:

| rpm | OEM Fast | With the option |
|---|---|---|
| 900 | 30.4 %, 10.8 ms | 30.1 %, 10.8 ms |
| 3000 | 46.4 %, 12.8 ms | 46.5 %, 12.9 ms |
| 6000 | 66.3 %, 20.1 ms | 66.9 %, 20.4 ms |
| 7000 | 75.3 %, 26.3 ms | 75.9 %, 27.0 ms |

## First test on a real controller

1. Image for the **original** sensor, on the table, after the same table test with OEM Fast ([level A](../../docs/en/bench_test.md#level-a-on-the-table)). All expected values of OEM Fast hold.
2. `python3 tools/fcc_peek.py peek --port COM5 0464 0465 MapValue`: the first byte must be 0, the second equal to `MapValue`. With a standing engine this is the reading at key-on; it does not follow the sensor.
3. Any other result: switch the option off and repeat. If it is right then, the new arithmetic is to blame. If it is wrong both times, the reason is not this option: go back to OEM Fast.
4. Another sensor only after that.

## What comes next

The pressure is known, but nothing uses it above 104.6 kPa. For boost the base fuel, the spark maps and the enrichment have to follow, each as a further option with its own switch. Until then `MAP16CUT` stays where it is.

The older [MAP16 stage](../docs/map16.md) and [Enhanced C4](../engine-test/rev-c4-experiment/README.md) contain a similar conversion, C4 for 5007033 only and together with all other stages. This option is new code; the errors found in C4 (fuel cut after a descent, no code for a failed
sensor, conversion in every timer interrupt) were avoided from the beginning.
