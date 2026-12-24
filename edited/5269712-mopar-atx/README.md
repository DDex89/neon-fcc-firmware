# 5269712-mopar-atx

[Русский](README.ru.md) · [All changes](changes.md) · [Recipe](recipe.json)

**Factory automatic 5269712 (2.0 SOHC, rev D) with the full-throttle spark and the enrichment of Mopar Performance.** R&D, not tested on an engine.

## Why 5269712 and not 4874159

4874159 is the only automatic whose option byte is marked "EGR", and it was the first choice. Two facts speak against it:

- The mark is never read by the program ([finding 11](../../docs/en/stock_findings.md#11-egr)). EGR runs in 5269712 just the same.
- 4874159 is a separate Californian calibration with other spark, enrichment and knock maps. The changes of Mopar do not fit it. In 5269712 the items that Mopar changed are the same as in the image Mopar started from
  (`BASADV`, `PTEADJ`, `RPMMAP`, `DLTPRP`, `ADOTFN`, `PTENRP`; `WOTMRP` from 92 kPa), so they can be carried over exactly.

## What is changed

| Item | How |
|---|---|
| `WOTMRP`, spark at full load | +3 to +6.5° from 92 kPa, but not more than the factory allows this automatic at 85 kPa, and at most 27°. That is the rule Mopar's own map follows |
| `WOTENR`, enrichment at full load | 1 to 2 % less from 2,500 rpm, as Mopar |
| `PTEADJ`, `RPMMAP`, `PTENRP`, `LC08E`, `DLTPRP`, `ADOTFN` | enrichment earlier and at once, as Mopar; 6 % at low speed. Three cells of 100 % at 46 kPa and 540 to 740 rpm are left out, because the automatic idles there in gear |
| `BASADV`, spark with a cold engine | as Mopar (less advance) |
| `BASCHG`, retard with hot intake air | halved, as Mopar: -4.5° instead of -8.5° at 82 °C. In a hot climate the first value to take back |

**Unchanged:** shift and lock-up logic, idle, rev limit (6720 rpm cut, 6048 return), speed limit 190 km/h, EGR, knock control, the part-load spark map `HOTMRP`, the fuel map. `ADOTFN` adds 1° at part load, as in every 5007033.

## Measured in the simulator

`python emulator/compare_cal.py 5269712 new=5269712:build/edited/5269712-mopar-atx.bin 4874159`. Conditions as in [5007033-egr-knock](../5007033-egr-knock/README.md#measured-in-the-simulator). The simulator drives with the gearbox
of the manual car and the gear switch closed; torque converter and lock-up are not modelled.

### Part throttle

| rpm | MAP, kPa | 5269712 | new | 4874159 |
|---|---|---|---|---|
| 1600 | 45 | 34.1°, EGR, trim -1 % | 34.9°, EGR, trim -1 % | 21.9°, no EGR, trim -9 % |
| 2000 | 55 | 40.6°, EGR, trim -0 % | 42.0°, EGR, trim -1 % | 33.0°, EGR, trim -3 % |
| 2500 | 45 | 45.9°, EGR, trim -2 % | 46.6°, EGR, trim -2 % | 32.8°, no EGR, trim -13 % |
| 2500 | 65 | 36.7°, EGR, trim -7 % | 37.4°, EGR, trim -7 % | 35.7°, EGR, trim -9 % |
| 3000 | 55 | 42.8°, EGR, trim -1 % | 45.3°, EGR, trim -1 % | 45.3°, EGR, trim -3 % |
| 3500 | 75 | 34.7°, EGR, trim -6 % | 35.5°, EGR, trim -6 % | 40.7°, EGR, trim -6 % |
| 2000 | 85 | 20.0°, EGR, trim -7 % | 16.7°, no EGR, trim +0 %, open loop | 25.2°, EGR, trim -10 % |

### Full throttle

| rpm | MAP, kPa | 5269712 | new | 4874159 |
|---|---|---|---|---|
| 1500 | 98 | 8.2°, lambda 0.679 | 14.4°, lambda 0.678 | 8.2°, lambda 0.706 |
| 2000 | 98 | 15.4°, lambda 0.690 | 15.7°, lambda 0.689 | 12.5°, lambda 0.666 |
| 2500 | 98 | 17.3°, lambda 0.667 | 20.4°, lambda 0.672 | 16.3°, lambda 0.680 |
| 3000 | 98 | 21.0°, lambda 0.668 | 24.8°, lambda 0.678 | 25.2°, lambda 0.681 |
| 3500 | 98 | 25.0°, lambda 0.711 | 27.8°, lambda 0.722 | 25.7°, lambda 0.719 |
| 4000 | 98 | 23.8°, lambda 0.681 | 27.3°, lambda 0.691 | 20.6°, lambda 0.701 |
| 4500 | 98 | 23.1°, lambda 0.628 | 27.5°, lambda 0.640 | 20.9°, lambda 0.668 |
| 5000 | 98 | 23.1°, lambda 0.627 | 26.4°, lambda 0.640 | 22.3°, lambda 0.613 |
| 5500 | 98 | 24.5°, lambda 0.606 | 27.6°, lambda 0.618 | 23.7°, lambda 0.620 |
| 6000 | 98 | 27.5°, lambda 0.618 | 28.9°, lambda 0.629 | 26.8°, lambda 0.601 |

### Strong knock signal at full throttle

| rpm | MAP, kPa | 5269712 | new | 4874159 |
|---|---|---|---|---|
| 2500 | 98 | 17.3 -> 8.2° | 20.4 -> 11.7° | 16.3 -> 11.1° |
| 3500 | 98 | 25.0 -> 17.1° | 27.8 -> 20.3° | 25.7 -> 20.9° |
| 4500 | 98 | 23.1 -> 16.3° | 27.5 -> 21.6° | 20.9 -> 16.6° |

Knock control takes 6 to 9° back, as in the factory image.

### OBD-II monitors

The catalyst, O2 sensor and O2 heater monitors behave as in the original. The EGR monitor passed in two of three simulated starts, the original 5269712 in three of three; without EGR flow both fail every time. The engine model is too simple to
say whether P0401 becomes more likely on a car, so read the code after the first longer drives. A code needs two failed trips.
