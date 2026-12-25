# RISE16 option: extra fuel while the pressure rises above 104.6 kPa

[Русская версия](README.ru.md)

25 December 2026. **Checked in the simulator only, not on a controller and not in a car.** No image is published; everybody builds from his own original.

When the pressure rises, part of the injected fuel stays on the wall of the intake port, and the cylinder that is just being filled gets more air than the calculation knew of. The mixture becomes leaner for a moment, and under boost that moment brings knock. The original adds fuel for it: it compares MAP with a filtered MAP. Both end at 104.6 kPa, so above it the difference and the extra fuel run out while the pressure still rises. This option goes on from there. It lies on top of [SPARK16](../spark16-option/README.md), for all 17 images.

**The values fit the fuel film of the simulated engine, and that film is an assumption.** How much a real port needs only a wideband sensor on the engine can show. The fuel cut stays at 111.6 kPa until then.

Up to 104.6 kPa, and at any pressure that stands still or falls, nothing changes.

## What it does

Once per pass of the main loop (11 to 26 ms), above 104.6 kPa:

1. `lag = pressure - filtered pressure`. The filter starts with the filtered MAP of the original and follows by `RISE16TC` of the lag per pass.
2. `ahead = (lag - RISE16MN) x RISE16GN`. The 2 kPa of `RISE16MN` keep a trembling pressure from adding fuel. The fuel is calculated for a pressure that is higher by this amount. So the addition is large while the pressure rises fast and runs out by itself when it stands.
3. The addition is at most `RISE16MX`, 40 %, and never more than the reserve of the injectors. The fuel cut of FUEL16 at the limit of the injectors looks at the pulse without the addition, so the addition cannot cause it.

Both rows go over coolant temperature: a cold port holds more fuel and gives it back more slowly.

| Coolant, °C | 0 | 32 | 64 | 96 |
|---|---|---|---|---|
| `RISE16GN`, times the lag | 1.5 | 1.2 | 0.8 | 0.5 |
| `RISE16TC`, of 256 per pass | 6 | 9 | 16 | 24 |

## What it brings in the simulator

Pressure from 95 to 180 kPa, 5007033. How much leaner than it should be at that pressure the mixture gets, at most, not counting the first two engine cycles ([limits](#limits)):

| | 0.2 s | 0.4 s | 0.8 s |
|---|---|---|---|
| Warm engine, 2000 rpm, without / with | 20 % / 10 % | 10 % / 3 % | 5 % / 0 |
| Warm engine, 3000 rpm | 13 % / 6 % | 6 % / 0 | 3 % / 0 |
| Warm engine, 4500 rpm | 11 % / 4 % | 6 % / 0 | 2 % / 0 |
| 20 °C, 3000 rpm | 43 % / 18 % | 37 % / 13 % | 29 % / 10 % |

A warm engine with a turbocharger that needs half a second or more does well without the option too: the full-throttle mixture is rich enough for 5 %. The option matters with a small, fast turbocharger, after a gear change and with an engine that is not yet warm.

## Build

```sh
python3 enhanced/rise16-option/build_rise16_option.py 5007033 --sensor 0.5=0,4.5=250      # two points of the data sheet of your sensor: volts = kPa absolute
python3 enhanced/rise16-option/build_rise16_option.py 5007033 --sensor ... --ahead 1.6,1.6,1.6,1.6,1.5,1.2,0.8,0.5,0.5    # row RISE16GN, -128 to 128 degrees C in steps of 32
```

Everything that the builders of FUEL16 and SPARK16 understand works here too; `--filter` sets the row `RISE16TC`, `--largest` the limit, `--smallest` the lag that does not count. Result in `build/oem-fast-rise16/`: the image with all four options, a TunerPro definition, `report.json`. `0.5=0,4.5=250` is an invented sensor for the tests, not a part number.

| Item | Address | Value | |
|---|---|---|---|
| `RISE16SW` | `$DE57` | 1 | 0 = fuel as with FUEL16 alone |
| `RISE16MX` | `$DE58` | 40 % | Largest addition |
| `RISE16MN` | `$DE59` | 2 kPa | Lag that does not count, two bytes |
| `RISE16TC` | `$DE5E` | table above | Filter, 9 temperatures |
| `RISE16GN` | `$DE6A` | table above | How far ahead, 9 temperatures |

Calibrate it last, when `FUEL16VE` is right at standing pressure: too lean only while the pressure rises = more `RISE16GN`; too rich for long afterwards = more `RISE16TC`. After an edit in TunerPro: `python3 tools/fixcal.py edited.bin fixed.bin --against IMAGE`.

## What was checked

| Check | Result |
|---|---|
| New machine code in the 68HC11 core against a model and against SPARK16, all 17 images, two sensors ([rise16_check.c](rise16_check.c)) | 4.6 million inputs per image, 0 differences. Up to 104.6 kPa the fuel is that of SPARK16; falling pressure never adds any |
| Does this check notice errors? 15 deliberately broken images per part number | all noticed |
| The whole controller, seven images from all code bases: 95 to 180 kPa within 0.2, 0.4 and 0.8 s, 2000 to 4500 rpm, 85 °C | from the third engine cycle on leaner than it should be by at most 11 %, 3 % and 1 %; without the option 21 %, 11 % and 5 % |
| The same at 20 °C | 22 %, 14 % and 10 %; without 47 %, 38 % and 30 % |
| Too rich while the pressure rises | by at most 19 %, after a gear change 22 % |
| Gear change, 180 to 50 kPa and back within 0.3 s | at most 1 % leaner, without the option 3 to 12 % |
| Standing pressure, 100, 125 and 180 kPa | same pulse as without the option, within 0.01 ms |
| Pressure that trembles by one step of the A/D converter | at most 0.8 % more fuel |
| Injectors near their limit, cold engine, 95 to 165 kPa within 0.2 s | no fuel cut because of the addition |
| Pressure rises to 180 kPa, then falls to 110 kPa | up to 17 % more while it rises, nothing while it falls |
| Up to 104.6 kPa, the comparison with OEM Fast (35 steady points, starts, sensor faults, diagnosis) and the check of the original functions, one image per code base, two sensors | passed, with the known point of 4874159 with a [wide sensor](../map16-option/README.md#with-a-sensor-to-255-kpa) and the barometric pressure that [FUEL16 keeps on purpose](../fuel16-option/README.md#what-it-calculates) (`--slow-baro`) |

```sh
python3 enhanced/rise16-option/test_rise16.py            # all images
python3 enhanced/rise16-option/test_rise16.py 5007033    # one image
```

In the last check two cases of the diagnosis came out differently at the first attempt: a very slow oxygen sensor (5269712, the engine stalled at idle, so its test did not end) and a far too rich mixture (5269646, P0422 besides P0172). Neither has to do with the fuel of this option. In 5269712 the same happens in SPARK16 when a single instruction takes one cycle more, in 5269646 in SPARK16 with nothing but a short delay in the main loop. The test now tries a second, slightly different case.

### Cost

288 bytes of ROM (`$DE50`-`$DF6F`), three bytes of RAM that nobody read: `$01BE`-`$01BF` (`IdleRpmDelta`, the original only writes it; the instruction is now three `nop`) and `$01EE`. The interrupts stay as they are. Above 104.6 kPa one pass of the main loop takes about 0.5 ms more on its own and up to 10 % more together with the interrupts: 24.7 to 26.5 ms at 6000 rpm and 110 kPa, 39.6 to 43.0 ms at 7000 rpm. The stack needs 41 of its 60 bytes at the deepest point.

## Limits

- **The first two engine cycles above 104.6 kPa** still have fuel that was calculated below it. With a jump from 95 kPa within 0.2 s they are up to 20 % leaner, with and without the option.
- **Injectors without a reserve** get no addition: near the limit `FUEL16DC` the mixture behaves as without the option.
- **One pass of the main loop late**: 13 ms at 3000 rpm, up to 26 ms at 6000 rpm.

## Remove

`python3 tools/remove_option.py rise16`, then commit. The options below stay as they are ([how it works](../README.md#options)). In a controller: `RISE16SW` = 0, or the chip from before.
