# FUEL16 option: fuel above 104.6 kPa

[Русская версия](README.ru.md)

25 December 2026. **Checked in the simulator only, not on a controller and not in a car.** No image is published; everybody builds from his own original.

The original calculates fuel for 104.6 kPa at most. Under boost the pulse stays the same while the air grows: in the simulator lambda is 1.15 at 150 kPa and 1.54 at 180 kPa. This option lies on top of [MAP16](../map16-option/README.md) and calculates the fuel for the real pressure, for all 17 images.

**It is not yet permission to drive with boost.** The spark is still that of 104.6 kPa, too early for boost<!-- option spark16 -->; that is the task of [SPARK16](../spark16-option/README.md)<!-- /option spark16 -->. That is why the fuel cut of MAP16 stays at 111.6 kPa. The table for the mixture under boost is empty as well: it needs an engine and a wideband sensor.

Up to 104.6 kPa nothing changes: the same pulse as before for every pressure and speed.

## What it calculates

`pulse = (pressure - MAPMIN) x DFPART x (1/2 + VE) x (1 + FUEL16VE) x (1 + FUEL16PR) x the factors of the original`

| Part | What it is for |
|---|---|
| Pressure | `MapPressure16` instead of the byte that ends at 104.6 kPa. Taken in the crank interrupt, so it follows the pressure from cylinder to cylinder. `VE` is the top row of `PRTTBL` |
| `FUEL16VE` | New table: correction in percent over pressure (104.6 to 262 kPa in steps of 26 kPa) and engine speed. Better filling and the richer mixture for boost go in here. All 0 at first |
| `FUEL16PR` | The pressure regulator of this engine works against the air outside, not against the manifold; the curve `MAPFAC` of the original shows it. With 100 kPa of boost less pressure is left across the injector and it gives 16 % less. The builder reads the fuel pressure out of `MAPFAC` (338 kPa = 49 psi in 5007033 and most others, 264 kPa in four images) and makes the curve. 5013113 has a flat curve, a regulator that follows the manifold: no correction |
| Enrichment | Above 104.6 kPa always that of full throttle, at any throttle. The original waits with the part-throttle enrichment below a certain speed and lets closed loop hold lambda 1 meanwhile: not under boost |
| Limit of the injectors | Above 111.6 kPa the fuel is cut, with code 45, when the injectors would have to be open for more than 85 % of the cycle. Beyond its limit an injector gives no more, whatever pulse is asked, and the mixture becomes lean without any sign. Below that pressure nothing is cut, as in the original |
| Barometric pressure | Stays as it was when the ignition was switched on, however long the boost lasts. The original raises it while the engine runs as soon as the manifold pressure is higher; without a turbocharger that can only mean a lower road, under boost it is wrong. Now it goes up only below 1536 rpm, where a turbocharger makes no boost yet, and never above 104.6 kPa. Down it goes as before, at full throttle, but only after about a second per step, because the manifold of a turbocharged engine fills more slowly. With the original sensor everything stays as in the original |

## Build

```sh
python3 enhanced/fuel16-option/build_fuel16_option.py 5007033 --sensor 0.5=0,4.5=250     # two points of the data sheet of your sensor: volts = kPa absolute
python3 enhanced/fuel16-option/build_fuel16_option.py 5007033 --sensor ... --rail 380     # other fuel pressure, kPa; --rail manifold: regulator that follows the manifold
python3 enhanced/fuel16-option/build_fuel16_option.py 5007033 --sensor ... --ve my.json   # table FUEL16VE: 7 rows of 17 numbers in percent
```

Result in `build/oem-fast-fuel16/`: the image, a TunerPro definition with the categories *MAP16 option* and *FUEL16 option*, `report.json`. `0.5=0,4.5=250` is an invented sensor for the tests, not a part number. Without `--sensor` the original sensor is assumed; it never shows more than 104.6 kPa, and the option rests.
`--cut` raises the fuel cut; that is for the simulator.

| Item | Address | Value | |
|---|---|---|---|
| `FUEL16SW` | `$DB27` | 1 | 0 = fuel as without the option |
| `FUEL16DC` | `$DB28` | 85 % | Fuel cut at this injector duty, dead time not counted |
| `FUEL16DP` | `$DB2A` | 111.6 kPa | ... above this pressure |
| `FUEL16PR` | `$DB2F` | 0 to 62 % | Longer pulse over boost, 0 to 210 kPa |
| `FUEL16VE` | `$DB3B` | 0 % | 7 x 17, the row 104.6 kPa should stay 0 |
| `FUEL16BR` | `$DBB2` | 1536 rpm | Barometric pressure goes up only below this speed; 8160 = as in the original |
| `LCACA` | `$CACA` | 64 instead of 1 | Passes of the main loop per step down of barometric pressure (`$CACE` in B559) |

After an edit in TunerPro: `python3 tools/fixcal.py edited.bin fixed.bin --against IMAGE`.

## What was checked

| Check | Result |
|---|---|
| New machine code in the 68HC11 core against a model and against MAP16, all 17 images, two sensors ([fuel16_check.c](fuel16_check.c)) | 5.8 million inputs per image, 0 differences. Up to 104.6 kPa every pressure with every speed gives the same pulse as before |
| Does this check notice errors? Eleven deliberately broken images per part number | all noticed |
| The whole controller at 125, 150 and 180 kPa, 1500 to 4000 rpm, full and part throttle, five images from all code bases | mixture as the formula gives, within 2.4 %; with the table filled for the simulated engine the mixture of 104 kPa is kept within 2.6 % |
| The same without the option | lambda 0.86 to 0.94, 1.12 to 1.24 and 1.50 to 1.65; at 1500 rpm and part throttle closed loop holds lambda 1 at 125 kPa |
| Pressure from 90 to 180 kPa within 0.6 s | lambda never above 0.83, without the option up to 1.58 |
| 80 kPa outside, 150 kPa in the manifold | lambda 0.67 to 0.76, without the option 1.16 to 1.28 |
| 92 kPa outside: three minutes of boost, then 30 throttle openings | barometric value stays at 92 kPa; without the option it goes up to 104.6 kPa |
| Air outside from 80 to 98 kPa while the car drives down | stays at 80 kPa above 1536 rpm, follows at the first wide throttle below it |
| 6000 rpm and 170 kPa, more than the injectors can give | fuel cut, code 45, normal again at 90 kPa |
| Switched off | like MAP16 |
| Up to 104.6 kPa, the comparison of MAP16 with OEM Fast repeated (35 steady points, starts, sensor faults, diagnosis), one image per code base, two sensors | as with MAP16 alone: passed, with the one point of 4874159 that belongs to the [coarser step of a wide sensor](../map16-option/README.md#with-a-sensor-to-255-kpa). With a wide sensor the barometric value differs on purpose while the car drives up or down (`test_enhanced.py --slow-baro`), the torque agrees within 3 % |

```sh
python3 enhanced/fuel16-option/test_fuel16.py            # all images
python3 enhanced/fuel16-option/test_fuel16.py 5007033    # one image, 45 seconds
```

The simulated engine breathes better with rising pressure than the formula assumes, so with the empty table its mixture becomes leaner by the expected amount: lambda 0.77 at 180 kPa instead of 0.69 at 104 kPa. With the table filled for that engine it stays where it was. A real engine needs its own numbers.

### Cost

427 bytes of ROM (`$DB20`-`$DCCA`), two bytes of RAM (`$0466`). The interrupts take 0.1 to 0.6 percentage points more, 1 point under boost. No crank edge was lost in the test runs because of it.

## Limits

- **Spark** is that of 104.6 kPa.<!-- option spark16 --> [SPARK16](../spark16-option/README.md) changes that.<!-- /option spark16 -->
- **Barometric pressure on a long climb under boost**: there is one pressure sensor, and under boost it cannot see the air outside. The stored value stays that of the start. 1000 m higher the mixture is then about 5 % leaner than it should be, until the throttle is opened fully without boost or the ignition is switched off and on. A second sensor would solve that.
- **After a climb at part throttle** the stored value comes down only while the throttle is wide open and there is no boost. After 1500 m, 100 to 85 kPa, the full-throttle mixture begins at lambda 0.78 to 0.79 instead of 0.75, after 3000 m at 0.82 to 0.85 instead of 0.73. It needs about a minute of full throttle, or the next start, to become right.
- **Down from the mountain**: the stored value stays low, and the mixture up to 6 % richer at full throttle, until the throttle is opened wide below 1536 rpm or until the next start.
- **Rising pressure**: the extra fuel for the wall of the intake port is calculated by the original up to 104.6 kPa only. In the simulator, 90 to 180 kPa within 0.6 s, the mixture stays rich; a real port may need more.<!-- option rise16 --> [RISE16](../rise16-option/README.md) goes on above it.<!-- /option rise16 -->
- **Injectors**: with the calibration of 5007033 at full throttle those of the original reach 85 % at about 195 kPa at 3000 rpm, 160 kPa at 4000 rpm and 120 kPa at 5000 rpm. At 6000 rpm they are there without any boost. More than a little boost needs larger ones, and with them a smaller `DFPART` and their own dead time (`BATOFF`).

## Remove

`python3 tools/remove_option.py fuel16<!-- option spark16 --> --all<!-- /option spark16 -->`, then commit. MAP16 and everything below stay as they are ([how it works](../README.md#options)). In a controller: `FUEL16SW` = 0, or the chip from before.
