# WIDE16 option: wideband oxygen sensor on pin 7

[Русская версия](README.ru.md)

25 December 2026. **Checked in the simulator only, not on a controller and not in a car.** No image is published; everybody builds from his own original.

Without a wideband sensor nobody can calibrate the fuel under boost. With this option the controller reads one: the analog output of its controller (Innovate, AEM and others, 0 to 5 V) goes to the input of the downstream oxygen sensor, pin 7. For all 17 images, on top of [MAP16](../map16-option/README.md) or of any option above it.

The upstream sensor stays as it is, and so does closed loop. **The option does not correct the mixture.** It shows lambda and cuts the fuel when the engine runs lean under boost.

## What it does

| Part | What happens |
|---|---|
| Lambda | The input is read once per pass of the main loop, as before. The straight line of the wideband controller gives `WideLambda` in RAM, `$02F8`-`$02F9`: lambda x 32768. The first byte alone is lambda x 128, so 128 = lambda 1, 102 = 0.80. 0 = no signal |
| Too lean under boost | Above 111.6 kPa leaner than lambda 0.90 for 0.6 s: fuel off, code 45, until the pressure is down at 111.6 kPa. `WideCuts` (`$02FE`) counts these cuts since the ignition was switched on. As long as the fuel cut of MAP16 is not raised above 111.6 kPa, it comes first and this one never acts |
| No signal | Below 0.25 V. Under boost that counts as too lean, because the protection would be gone without anybody noticing. `WIDE16NS` = 0 turns that off. The 15 factory images also store P0139 after about 20 s of full throttle; in 5269718 and 5007033 nothing checks the sensor |
| The original's own use of this input | It takes the voltage for that of a narrowband sensor and stores P0138, "shorted to voltage", with a wideband sensor. Now all twelve places that read it get the voltage that a narrowband sensor would give at this lambda. The scan tool sees that voltage as well |
| Monitors | Catalyst (P0422) and heater of the downstream sensor (P0141) are switched off and reported as not supported: the sensor that they need is not there any more. All others work as before |

## Why pin 7

It is the only analog input that is free without a loss for driving, its pin is known, and it is read in every pass. That it reaches 5 V follows from the program: after the ignition is switched off, the original loads the line and compares it with 4.5 V (`LCCA8`), and the table for the scan tool counts 5/255 V per step. **Whether the board really passes 5 V has not been measured.** That needs no new firmware and no opened controller:

1. The controller on the table, supply and scan tool as in [level A](../../docs/en/bench_test.md#level-a-on-the-table). Any chip, also the original.
2. A potentiometer between 5 V and ground, its middle over 1 kOhm to pin 7, ground to pin 51.
3. `python3 tools/fcc_peek.py peek --port COM5 016F` at 0, 1, 2.5 and 4.5 V. Expected: 0, 51, 128, 230, each within 3.

If the values stop somewhere below 5 V, program the output of the wideband controller for the range that remains and build with it.

## Wiring

| Wideband controller | FCC |
|---|---|
| Analog output + (Innovate LM-2: Analog Out 1, lime green) | Pin 7, instead of the downstream sensor |
| Analog output - (LM-2: yellow) | Pin 51, sensor ground |

The LM-2 has differential outputs; its [manual](https://staging2022.innovatemotorsports.com/wp/content/uploads/2022/05/LM2_Manual.pdf) wants the negative lead at the ground of the other device. The plug of the old downstream sensor stays open. With a turbocharger the sensor sits behind the turbine, before it the exhaust pressure falsifies the reading.

## Build

```sh
python3 enhanced/wide16-option/build_wide16_option.py --on my.bin                                                   # on an image that you have built and calibrated already
python3 enhanced/wide16-option/build_wide16_option.py 5007033 --sensor 0.5=0,4.5=250                                     # or from the original, on the highest option in the repository; --below map16 = on MAP16 alone
python3 enhanced/wide16-option/build_wide16_option.py --on my.bin --wideband 0.5=8.5,4.5=18 --lowest 0.4                 # another wideband controller: volts = AFR of petrol, or lambda
```

| Controller | `--wideband` | |
|---|---|---|
| Innovate LM-2, LC-2, MTX-L | `0=7.35,5=22.39` | Preset. While it heats up and on an error it gives 0 V, that is why everything below 0.25 V (lambda 0.55) is no signal |
| AEM X-Series | `0.5=8.5,4.5=18` | Add `--lowest 0.4`. Some AEM controllers go to about 5 V on an error; that counts as lean |

Result in `build/oem-fast-wide16/`: the image, its name says what lies under WIDE16, a TunerPro definition with the categories of all options in the image, `report.json`. `--lean`, `--from`, `--seconds` and `--no-signal` set the protection.

| Item | Address | Value | |
|---|---|---|---|
| `WIDE16SW` | `$DF77` | 1 | 0 = pin 7 is read as a narrowband sensor again and nothing is cut; the two monitors stay off |
| `WIDE16LO` | `$DF78` | 0.25 V | Below it there is no signal |
| `WIDE16NS` | `$DF79` | 1 | No signal under boost: 1 = fuel cut, 0 = drive on |
| `WIDE16OF` | `$DF7A` | 0.500 | Lambda at 0 V |
| `WIDE16SL` | `$DF7C` | 0.2046 | Lambda per volt |
| `WIDE16LM` | `$DF7E` | 0.90 | Leaner than this is too lean under boost |
| `WIDE16GP` | `$DF80` | 111.6 kPa | Pressure from which that counts |
| `WIDE16TM` | `$DF82` | 0.6 s | Time until the fuel is cut |

After an edit in TunerPro: `python3 tools/fixcal.py edited.bin fixed.bin --against IMAGE`.

**The time** has to be longer than the exhaust gas and the sensor need to show a new mixture: after a gear change they still show the air of the closed throttle. In the simulator that is up to 0.38 s with the sensor 0.15 s behind the engine and 0.51 s with 0.3 s. Look at `LeanTime` (`$02FC`-`$02FD`, 0.512 ms per count) in a log of gear changes below the boost limit and set `WIDE16TM` a little higher.

## Reading lambda

`python3 tools/fcc_peek.py poll --port COM5 --csv log.csv 02F8 007A 0464 0465` writes lambda, engine speed (x 32) and pressure (two bytes, 105/256 kPa) line by line. A log that sorts itself into the cells of a fuel table is a step of its own.

## What was checked

| Check | Result |
|---|---|
| New machine code in the 68HC11 core against a model and against the image below, all 17 images ([wide16_check.c](wide16_check.c)) | 2.9 million inputs per image, 0 differences |
| Does this check notice errors? 15 deliberately broken images per part number | all noticed |
| The whole controller, five images from all code bases: lambda in RAM against lambda in the exhaust, 0.59 to 1.48, two kinds of wideband controller | within 0.002 |
| 150 kPa, the fuel pressure falls until lambda is 1.0 to 1.1 | fuel off after 0.92 to 1.02 s, code 45, fuel again when the pressure is down |
| The same without the option, switched off, at 106 kPa, or only a little leaner | no cut |
| Opening the throttle at 2000 to 4000 rpm, gear changes with 0.3, 1 and 3 s of closed throttle, warm | no cut |
| 0 V and 5 V at the pin | normal up to 95 kPa, fuel off under boost; with `--no-signal ignore` 0 V changes nothing |
| 40 to 100 kPa, 1500 to 5000 rpm | mixture and spark as without the option, within 0.3 % and 0.2 degrees |
| Two trips with idle, steady driving and key-off, and full throttle with overrun | no code; without the option P0138 in all five |
| The comparison with OEM Fast (35 steady points, starts, sensor faults, diagnosis) and the check of the original functions, one image per code base, two MAP sensors | passed, except for what needs the two monitors that are off, and the known point of 4874159 with a [wide MAP sensor](../map16-option/README.md#with-a-sensor-to-255-kpa) |

```sh
python3 enhanced/wide16-option/test_wide16.py            # all images
python3 enhanced/wide16-option/test_wide16.py 5007033    # one image, 1 minute
```

The output of the simulated sensor moves in steps of 1/12 s, as the manual of the LM-2 says. The 0.1 s of the sensor itself and the way of the gas to it are assumptions.

### Cost

156 bytes of ROM (`$DF70`-`$DF99`, `$B55A`-`$B5CB`) and seven of RAM (`$02F8`-`$02FE`). These lie in the buffer into which a DRB tester can load a program of its own; nothing else uses it. 179 cycles, 0.09 ms, per pass of the main loop; interrupts unchanged.

## Limits

- **It protects against a mixture that stays lean, not against the first moment.** Way of the gas, sensor and 0.6 s together make about 1 s until the fuel is off. A sudden loss of fuel at full boost can do damage in that time.
- **One sensor for four cylinders.** A single clogged injector shows only as a quarter of its error.
- **The rev limiter** cuts fuel too, and the sensor sees air. Under boost longer than 0.6 s at the limiter leaves the fuel off until the pressure is down.
- **The catalyst is no longer watched.** Where the car has to show a catalyst monitor at an inspection, this option does not belong in it.

## Remove

`python3 tools/remove_option.py wide16`, then commit. No other option needs this one ([how it works](../README.md#options)). In a controller: `WIDE16SW` = 0, or the chip from before.
