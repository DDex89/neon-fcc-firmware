# SPARK16 option: spark and knock retard above 104.6 kPa

[Русская версия](README.ru.md)

25 December 2026. **Checked in the simulator only, not on a controller and not in a car.** No image is published; everybody builds from his own original.

The original calculates spark for 104.6 kPa at most. Under boost it stays where it is, 20 to 30 degrees at full throttle, and that is far too early. In the two racing images knock control does not work at all. This option lies on top of [FUEL16](../fuel16-option/README.md), for all 17 images.

**It is not yet permission to drive with boost.** The values above 104.6 kPa are a careful start that no engine has seen. The fuel cut of MAP16 stays at 111.6 kPa until somebody raises it while calibrating his engine.

Up to 104.6 kPa nothing changes, neither spark nor knock retard.

## What it does

| Part | What happens above 104.6 kPa |
|---|---|
| Spark | The full-throttle map `WOTMRP` at its top row, or the part-throttle map if that is later, plus the new table `SPARK16AD` over pressure (104.6 to 262 kPa in steps of 26 kPa) and engine speed. The corrections for coolant, intake air, throttle and driveline shock are added as before |
| Knock retard | Its limit is one value, `SPARK16KL`, instead of the curves `MAXRTD` and `RETMAX`. In 5269718 these are 0 |
| Knock threshold | Its own row `SPARK16KD` over engine speed. The builder copies the curve `DLTKNK` of the image. 5007033 has 254 there, a threshold that no signal can reach; it gets the curve of 5269709, the factory image from which Mopar made it, and the measurement of the average signal is switched on again. Below 104.6 kPa that changes nothing, the threshold there is 255 with any average |
| Knock sensor without a signal | A broken wire costs a fixed 5 degrees. The original does not notice it in 5269718 and 5007033 and only stores code 16 in the others |
| Idle spark control | Off. Boost with a closed throttle can only be a wrong throttle signal; the original would then move the spark with the idle speed |
| Moment of the spark | At the crank edges 49 and 29 degrees before top dead center the original sets the spark again, but with the high byte of the period only ([finding 18](../../docs/en/stock_findings.md#18-spark-time-from-the-high-byte-of-the-period)). The spark comes up to 12 % of the remaining angle too early, up to 3 degrees when it is late. And if less than 64 us are left, it fires at once. Under boost the spark is late, so the option calculates with the whole number and leaves the last 64 us to the output compare |

## The starting values

| MAP, kPa | 104.6 | 130.8 | 157.1 | 183.3 | 209.6 | 235.8 | 262.1 |
|---|---|---|---|---|---|---|---|
| Spark, degrees | 0 | -6 | -12 | -18 | -22 | -26 | -30 |

That is 1.6 degrees per psi up to 183 kPa, then 1. The usual rule of thumb for a start is [1 degree per psi](https://hpacademy.com/forum/general-tuning-discussion/show/ignition-retard-for-boost), and it is no more than that. The table begins later because the compression ratio of an engine without a turbocharger is high (9.8:1, 2.0 SOHC). All speeds have the same values: where the engine knocks first only the engine can tell.
Too late is not harmless either: exhaust valves, manifold and turbine get hotter. Calibrate it, with a knock sensor that you trust, exhaust temperature and a wideband sensor.

At 107.5 kPa, the air at the Dead Sea, the engine gets 0.7 degrees less than from the original, provided the sensor can show that pressure.

The largest knock retard is 8 degrees, the highest value in any factory image (4874162, 4874165). The noise of an engine under boost is not that of the original; the threshold has to be checked as well.

## Build

```sh
python3 enhanced/spark16-option/build_spark16_option.py 5007033 --sensor 0.5=0,4.5=250          # two points of the data sheet of your sensor: volts = kPa absolute
python3 enhanced/spark16-option/build_spark16_option.py 5007033 --sensor ... --advance my.json   # table SPARK16AD: 7 rows of 17 numbers in degrees, negative = later
python3 enhanced/spark16-option/build_spark16_option.py 5007033 --sensor ... --knock 6           # largest knock retard, degrees
```

Everything that the FUEL16 builder understands works here too (`--rail`, `--ve`, `--duty`, `--cut`, `--image`). Result in `build/oem-fast-spark16/`: the image, a TunerPro definition with the categories of all three options, `report.json`. `0.5=0,4.5=250` is an invented sensor for the tests, not a part number.

| Item | Address | Value | |
|---|---|---|---|
| `SPARK16SW` | `$DCE8` | 1 | 0 = spark, knock retard and spark moment as without the option |
| `SPARK16KL` | `$DCE9` | 8 degrees | Largest knock retard |
| `SPARK16KM` | `$DCEA` | 0.10 V | A knock signal below this is none; 0 = no check |
| `SPARK16KF` | `$DCEB` | 5 degrees | Retard without a signal |
| `SPARK16KD` | `$DCEF` | 0.2 to 3.5 V | Knock threshold over the average signal, 17 speeds |
| `SPARK16AD` | `$DD03` | table above | 7 x 17, the row 104.6 kPa should stay 0 |

After an edit in TunerPro: `python3 tools/fixcal.py edited.bin fixed.bin --against IMAGE`.

## What was checked

| Check | Result |
|---|---|
| New machine code in the 68HC11 core against a model and against FUEL16, all 17 images, two sensors ([spark16_check.c](spark16_check.c)) | 5.7 million inputs per image, 0 differences. Up to 104.6 kPa every pressure with every speed gives the same spark, knock limit, threshold and spark moment as before |
| Does this check notice errors? 16 deliberately broken images per part number | all noticed |
| The whole controller at 118 to 210 kPa, 1500 to 6000 rpm, full and part throttle, seven images from all code bases | calculated spark = end of the original range + table, within 0.4 degrees; with a table that differs from cell to cell within 0.5 |
| Spark measured at the coil outputs | within 1.4 degrees of the calculated angle; without the option up to 2.8 |
| The same without the option | the spark does not move between 118 and 210 kPa: 23 to 30 degrees at 4000 rpm in six images, 18.5 in 5013113. With it 1 to 8 degrees at 210 kPa, -3.5 in 5013113 |
| Strong knock signal at 150 kPa | 8 degrees back in all seven images; without the option 0 in 5007033 and 5269718, 4 to 8 in the others. At 98 kPa as before |
| An engine that knocks when the spark is less than 5 degrees later than the table, 118 kPa | held on average 0.8 to 2.1 degrees behind the knock limit, retard given back within 9 s after the end |
| Knock sensor without a signal, and back | 5 degrees less, then as before |
| Throttle signal jumps to closed at 157 kPa | spark stays; without the option it moves by up to 20 degrees |
| Pressure from 90 to 180 kPa within 0.6 s | spark at most 2.3 degrees above the table on the way |
| Switched off | like FUEL16 |
| Up to 104.6 kPa, the comparison with OEM Fast (35 steady points, starts, sensor faults, diagnosis) and the check of the original functions, one image per code base, two sensors | as with FUEL16: passed, with the known point of 4874159 with a [wide sensor](../map16-option/README.md#with-a-sensor-to-255-kpa) |

```sh
python3 enhanced/spark16-option/test_spark16.py            # all images, 25 minutes
python3 enhanced/spark16-option/test_spark16.py 5007033    # one image, 2 minutes
```

The simulated engine has no knock of its own. In the check with the knock limit the signal is made from the difference between the spark and a given angle; that shows whether the control works, not where a real engine knocks.

### Cost

359 bytes of ROM (`$DCE0`-`$DE46`), no RAM. The interrupts take 0.1 to 1.2 percentage points more up to 6000 rpm, 1.4 at 7000 rpm and boost, where the main loop becomes up to 5 ms longer (39 to 43.5 ms in 4874154). No crank edge was lost in the test runs because of it.

## Limits

- **Knock retard is a safety net, not a calibration.** One sum for all cylinders, 8 degrees at most, given back at 1 to 1.5 degrees per second. An engine whose table is 12 degrees too early still knocks with all of the retard. Fuel is not cut for knock.
- **The knock sensor under boost is unknown.** Whether its signal still stands out from the noise can only be seen on the engine.
- **Learned knock retard**: the factory images learn a further retard from repeated knock (`ARMAP` + `ARRPM`, up to 7 degrees) and forget it slowly. That goes on under boost with the values of the original.
- **Moment of the spark**: with the option within 1.5 degrees of the calculated angle, on average, up to 6000 rpm.
- **Barometric pressure, rising pressure, injectors**: see [FUEL16](../fuel16-option/README.md#limits)<!-- option rise16 --> and [RISE16](../rise16-option/README.md)<!-- /option rise16 -->.

## Remove

`python3 tools/remove_option.py spark16<!-- option rise16 --> --all<!-- /option rise16 -->`, then commit. FUEL16, MAP16 and everything below stay as they are ([how it works](../README.md#options)). In a controller: `SPARK16SW` = 0, or the chip from before.
