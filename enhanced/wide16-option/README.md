# WIDE16 option: one wideband oxygen sensor instead of the upstream sensor

[Русская версия](README.ru.md)

25 December 2026. **Checked in the simulator only, not on a controller and not in a car.** No image is published; everybody builds from his own original.

The analog output of a wideband controller (Innovate LC-1, LC-2 and others, 0 to 5 V) goes to pin 8, the input of the upstream oxygen sensor, and replaces that sensor. The controller of the engine then sees lambda from 0.55 to 1.52 instead of only "rich" or "lean". For all 17 images, on top of [MAP16](../map16-option/README.md) or of any option above it.

Closed loop works as before, only with this sensor, and still ends under load. **Under boost the option does not correct the mixture.** It shows lambda and cuts the fuel when the engine stays lean.

The downstream sensor and its input, pin 7, are not touched. For a car that has to keep its upstream sensor there is a [variant for pin 7](#variant-for-pin-7).

## What it does

| Part | What happens |
|---|---|
| Lambda | The input is read once per pass of the main loop, as before. The straight line of the wideband controller gives `WideLambda` in RAM, `$02F8`-`$02F9`: lambda x 32768. The first byte alone is lambda x 128, so 128 = lambda 1, 102 = 0.80. 0 = no signal. The voltage itself is in `WideRaw`, `$02FB`, 5/255 V |
| Closed loop | All routines of the original, closed loop, learned trims, monitors and scan tool, get the voltage that a narrowband sensor would give at this lambda: 0.82 V rich, 0.08 V lean, switching at `WIDE16TG` = lambda 1.000 |
| No signal | Below 0.25 V: the sensor is cold, broken or not connected. Closed loop ends at once and the short-term trim goes to 0. The original would wait 6 s, or up to two minutes after a start, and go on trimming in the last direction. When the signal is back, closed loop goes on. If it stays away, the original finds that by its own test and stores P0134, after about 4 to 7 minutes of driving |
| Too lean under boost | Above 111.6 kPa leaner than lambda 0.90, or without a signal, for 0.6 s: fuel off, code 45, until the pressure is down at 111.6 kPa. `WideCuts` (`$02FE`) counts these cuts since the ignition was switched on. As long as the fuel cut of MAP16 is not raised above 111.6 kPa, it comes first and this one never acts. `WIDE16NS` = 0: no cut for a missing signal |
| Monitor | The heater test of the upstream sensor (P0135) is off, this heater is not there any more. PID `$01` has one bit for both O2 heaters, so it reports them as not supported. All other monitors work, the catalyst too, if the downstream sensor is there |

## First: does pin 8 pass 5 V?

After the ignition is switched off, the original loads the line and compares it with 4.5 V (`LCCA8`), so the converter is made to see that much. **Whether the board really passes 5 V has not been measured**, and with this option normal driving depends on it. The check needs no new firmware and no opened controller:

1. The controller on the table, supply and scan tool as in [level A](../../docs/en/bench_test.md#level-a-on-the-table). Any chip, also the original.
2. A potentiometer between pin 43 (5 V) and pin 51 (sensor ground), its middle over 1 kOhm to pin 8.
3. `python3 tools/fcc_peek.py peek --port COM5 008D` at 0, 1, 2.5 and 4.5 V. Expected: 0, 51, 128, 230, each within 3.

If the values stop somewhere below 5 V, program the output of the wideband controller for the range that remains and build with it.

## Wiring: Innovate LC-1 and LC-2

Both have a linear output and one that imitates a narrowband sensor, but **the other way round**:

| | LC-1 ([manual](https://www.racedom.com/media/catalog/down/LC-1_Manual.pdf)) | LC-2 ([manual](https://www.racedom.com/media/catalog/down/LC-2_Manual.pdf)) |
|---|---|---|
| Linear output, to **pin 8** | brown | yellow |
| Imitated narrowband sensor, stays free | yellow | brown |
| Ground | white, and green if there is one | black |
| Heater ground | blue, on a wire of its own to the same place | black |

By both manuals the ground has to come from the same place as that of the device that reads the output. Here that is the ground of the engine controller, pins 2, 22 and 52, or the negative pole of the battery. **Not pin 51:** the current of the heater would shift all sensors of the engine.

To be set in LM Programmer before the output is connected:

- **LC-1, range of the linear output:** 0 V = AFR 7.35, 5 V = AFR 22.39. Its manual gives 0 to 5 V in one place and 1 to 2 V in another, so program it and measure it.
- **Output while heating up and on an error:** 0 V. The LC-2 comes that way. Not "High Impedance", an open line can show anything.
- **LC-2, response:** the fastest. It comes with one value every 1/12 s; the LC-1 gives every measurement.

**Supply.** An unpowered sensor in the exhaust does not live long, and it must not be heated long before the engine starts. Both fit the ASD relay, which is on while the engine runs. The supply of the heater in the plug of the old sensor comes from it, but the wideband controller takes up to 3 A: let this wire switch a relay of its own with a fuse of 5 A. In the factory images the ASD relay also comes on for some minutes after the ignition is switched off, for the heater test of the downstream sensor.

**Place.** Where the old sensor was, or with a turbocharger behind the turbine; before it the exhaust pressure falsifies the reading. The longer the way, the wider closed loop swings.

## Build

```sh
python3 enhanced/wide16-option/build_wide16_option.py --on my.bin                                          # on an image that you have built and calibrated already
python3 enhanced/wide16-option/build_wide16_option.py 5007033 --sensor 0.5=0,4.5=250                       # or from the original, on the highest option in the repository; --below map16 = on MAP16 alone
python3 enhanced/wide16-option/build_wide16_option.py --on my.bin --wideband 0.5=8.5,4.5=18 --lowest 0.4   # another wideband controller: volts = AFR of petrol, or lambda
```

| Controller | `--wideband` | |
|---|---|---|
| Innovate LC-1, LC-2, LM-2, MTX-L | `0=7.35,5=22.39` | Preset |
| AEM X-Series | `0.5=8.5,4.5=18` | Add `--lowest 0.4`, and `--highest 4.8` for a controller that goes to 5 V on an error. Otherwise 5 V reads as very lean and closed loop adds fuel up to its limit |

Result in `build/oem-fast-wide16/`: the image, its name says what lies under WIDE16, a TunerPro definition with the categories of all options in the image, `report.json`.

| Item | Address | Value | |
|---|---|---|---|
| `WIDE16SW` | `$DF77` | 1 | 0 = the original sensor is connected again: read as in the original, nothing is cut. Only the heater monitor stays off |
| `WIDE16LO` | `$DF78` | 0.25 V | Below it there is no signal (lambda 0.55) |
| `WIDE16HI` | `$DF79` | 5 V | Above it there is no signal; 5 V = no upper limit |
| `WIDE16NS` | `$DF7A` | 1 | No signal under boost: 1 = fuel cut, 0 = drive on |
| `WIDE16OF` | `$DF7C` | 0.500 | Lambda at 0 V |
| `WIDE16SL` | `$DF7E` | 0.2046 | Lambda per volt |
| `WIDE16TG` | `$DF80` | 1.000 | Lambda that closed loop holds |
| `WIDE16LM` | `$DF82` | 0.90 | Leaner than this is too lean under boost |
| `WIDE16GP` | `$DF84` | 111.6 kPa | Pressure from which that counts |
| `WIDE16TM` | `$DF86` | 0.6 s | Time until the fuel is cut |

After an edit in TunerPro: `python3 tools/fixcal.py edited.bin fixed.bin --against IMAGE`.

**The time** has to be longer than the exhaust gas and the sensor need to show a new mixture: after a gear change they still show the air of the closed throttle. In the simulator that is up to 0.36 s with the sensor 0.15 s behind the engine and 0.52 s with 0.3 s. Look at `LeanTime` (`$02FC`-`$02FD`, 0.512 ms per count) in a log of gear changes below the boost limit and set `WIDE16TM` a little higher.

## Reading lambda

`python3 tools/fcc_peek.py poll --port COM5 --csv log.csv 02F8 007A 0464 0465` writes lambda, engine speed (x 32) and pressure (two bytes, 105/256 kPa) line by line. A log that sorts itself into the cells of a fuel table is a step of its own.

## Variant for pin 7

`--pin 7`: the upstream sensor and closed loop stay as they are, the wideband sensor takes the place of the downstream one. Its input then gives lambda, the protection under boost and the voltage for the original's checks of this sensor (P0139 when it is silent, 15 factory images only). The catalyst monitor (P0422) and the heater test of the downstream sensor (P0141) are off. Everything else on this page holds with pin 7 instead of 8; the reading of the original is `$016F` instead of `$008D`.

## What was checked

Closed loop in the simulator, swing of lambda around its mean, five images from all code bases. The mean is the same within 0.004:

| | Original sensor | Wideband, value every 12 ms | Wideband, value every 1/12 s |
|---|---|---|---|
| Idle | 1.0 to 3.9 % | 1.0 to 4.0 % | 0.9 to 3.9 % |
| 2000 rpm, 45 kPa | 1.8 to 3.2 % | 2.4 to 3.6 % | 2.8 to 4.1 % |
| 3000 rpm, 60 kPa | 3.0 to 3.7 % | 3.6 to 4.9 % | 4.1 to 5.2 % |

| Check | Result |
|---|---|
| New machine code in the 68HC11 core against a model and against the image below, all 17 images, pin 8 and pin 7 ([wide16_check.c](wide16_check.c)) | 2.9 million inputs per image and pin, 0 differences |
| Does this check notice errors? 20 and 17 deliberately broken images per part number | all noticed |
| The whole controller, five images: lambda in RAM against lambda in the exhaust, 0.59 to 1.48, two kinds of wideband controller | within 0.003 |
| Signal lost for 30 s, one and three minutes after the start | closed loop off at once, no trim meanwhile, on again with the signal; lambda 0.87 to 1.00 without it |
| No signal from the start | the engine runs on its tables, P0134 |
| 150 kPa, the fuel pressure falls until lambda is 1.0 to 1.1 | fuel off after 0.92 to 1.02 s, code 45, fuel again when the pressure is down |
| The same without the option, switched off, at 106 kPa, or only a little leaner | no cut |
| Opening the throttle at 2000 to 4000 rpm, gear changes with 0.3, 1 and 3 s of closed throttle, warm | no cut |
| 0 V and 5 V at the pin | normal up to 95 kPa, fuel off under boost; with `--no-signal ignore` 0 V changes nothing |
| 40 to 100 kPa, 1500 to 5000 rpm | mean mixture and spark as without the option, within 0.5 % and 0.4 degrees |
| Two trips with idle, steady driving and key-off, and full throttle with overrun | no code, O2 response, catalyst and downstream heater monitors finish as passed. A wideband sensor without the option: P0132 in all five |
| Switched off, with the original sensor | as without the option |
| The comparison with OEM Fast (35 steady points, starts, sensor faults, diagnosis) and the check of the original functions, one image per code base, two MAP sensors | passed, except for the heater monitor that is off, the simulated faults of an original sensor that is not there, and the known point of 4874159 with a [wide MAP sensor](../map16-option/README.md#with-a-sensor-to-255-kpa) |

```sh
python3 enhanced/wide16-option/test_wide16.py            # all images
python3 enhanced/wide16-option/test_wide16.py 5007033    # one image, both pins, 3 minutes
```

The 0.1 s of the sensor itself and the 0.15 s of the gas on its way to it are assumptions.

### Cost

229 bytes of ROM (`$DF70`-`$DFCE`, `$B55A`-`$B5DF`) and seven of RAM (`$02F8`-`$02FE`). These lie in the buffer into which a DRB tester can load a program of its own; nothing else uses it. 218 cycles, 0.11 ms, per pass of the main loop; interrupts unchanged.

## Limits

- **One sensor for everything.** If it fails, there is no closed loop and, with `WIDE16NS` = 1, no boost either. The engine runs on with its tables and what it has learned.
- **Closed loop swings a little wider** than with the original sensor, see the table above. It is still the two-point control of the original; holding a lambda that is not 1, or correcting under boost, is a step of its own.
- **It protects against a mixture that stays lean, not against the first moment.** Way of the gas, sensor and 0.6 s together make about 1 s until the fuel is off. A sudden loss of fuel at full boost can do damage in that time.
- **One sensor for four cylinders.** A single clogged injector shows only as a quarter of its error.
- **The rev limiter** cuts fuel too, and the sensor sees air. Under boost longer than 0.6 s at the limiter leaves the fuel off until the pressure is down.

## Remove

`python3 tools/remove_option.py wide16`, then commit. No other option needs this one ([how it works](../README.md#options)). In a controller: the original sensor back in its place and `WIDE16SW` = 0, or the chip from before.
