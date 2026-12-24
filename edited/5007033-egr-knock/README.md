# 5007033-egr-knock

[Русский](README.ru.md) · [All changes](changes.md) · [Recipe](recipe.json)

**Mopar Performance 5007033 (2.0 SOHC, manual) with EGR and knock control switched on again.** R&D, not tested on an engine.

Mopar made 5007033 from the factory image 5269709 ([list of the 45 differences](../../docs/en/mopar_changes.md)) and moved the thresholds of EGR and knock control out of reach. This calibration puts back the 13 values of
5269709 and leaves everything else as Mopar made it: spark and enrichment at full throttle, rev limit 7168 rpm, speed limit 238 km/h.

- **EGR:** the windows `EGR21`-`EGR27`. The spark and fuel corrections for EGR (`ADVNGM`, `PEFMUL`) were never changed by Mopar and start to work again by themselves.
- **Part-load spark needs no correction for EGR.** `HOTMRP` is the same in 5007033 and 5269709, so it is already the map that the factory made for an engine with EGR.
- **Knock:** load limit, background noise, threshold and learning. The amounts of retard (`MAXRTD`, `RETMAX`) were untouched. The threshold is that of the factory for the same engine; whether it fits an engine with
  other pistons, mounts or exhaust only a test can show.
- **Left as it was:** development mode (`$D03E` = 1), the swapped limits of the rev limiter ([finding 12](../../docs/en/stock_findings.md#12-swapped-limits)), no fault code for a wrong checksum.
- **At high load and low speed** Mopar opens the loop from 77 kPa (`RPMMAP`), and EGR stays off there.

## Measured in the simulator

`python emulator/compare_cal.py 5269709 5007033 new=5007033:build/edited/5007033-egr-knock.bin`. Speed, MAP, throttle and coolant are held; spark is measured at the coil outputs, up to 1° above the commanded value. The
simulator does not deliver EGR gas, that is why the trim shifts upwards with EGR.

### Part throttle

| rpm | MAP, kPa | 5269709 | 5007033 | new |
|---|---|---|---|---|
| 1600 | 45 | 34.4°, EGR, trim +0 % | 27.4°, no EGR, trim -6 % | 35.1°, EGR, trim +4 % |
| 2000 | 55 | 40.6°, EGR, trim -4 % | 34.0°, no EGR, trim -7 % | 42.2°, EGR, trim -1 % |
| 2500 | 45 | 46.0°, EGR, trim -4 % | 38.8°, no EGR, trim -9 % | 46.6°, EGR, trim -0 % |
| 2500 | 65 | 36.7°, EGR, trim -9 % | 30.6°, no EGR, trim -13 % | 37.5°, EGR, trim -6 % |
| 3000 | 55 | 44.4°, EGR, trim -7 % | 35.7°, no EGR, trim -11 % | 44.1°, EGR, trim -4 % |
| 3500 | 75 | 34.7°, EGR, trim -11 % | 30.2°, no EGR, trim -14 % | 35.5°, EGR, trim -8 % |
| 2000 | 85 | 20.0°, EGR, trim -9 % | 16.7°, no EGR, trim +0 %, open loop | 16.7°, no EGR, trim +0 %, open loop |

### Full throttle

| rpm | MAP, kPa | 5269709 | 5007033 | new |
|---|---|---|---|---|
| 1500 | 98 | 8.2°, lambda 0.599 | 14.4°, lambda 0.616 | 14.4°, lambda 0.617 |
| 2000 | 98 | 15.4°, lambda 0.603 | 18.2°, lambda 0.622 | 18.2°, lambda 0.623 |
| 2500 | 98 | 17.3°, lambda 0.627 | 23.2°, lambda 0.654 | 23.2°, lambda 0.655 |
| 3000 | 98 | 21.0°, lambda 0.637 | 25.6°, lambda 0.671 | 25.5°, lambda 0.672 |
| 3500 | 98 | 25.0°, lambda 0.658 | 27.8°, lambda 0.692 | 27.8°, lambda 0.693 |
| 4000 | 98 | 23.9°, lambda 0.672 | 27.4°, lambda 0.710 | 27.3°, lambda 0.711 |
| 4500 | 98 | 22.5°, lambda 0.629 | 27.5°, lambda 0.660 | 27.5°, lambda 0.661 |
| 5000 | 98 | 23.1°, lambda 0.589 | 27.3°, lambda 0.612 | 27.3°, lambda 0.613 |
| 5500 | 98 | 24.8°, lambda 0.578 | 28.4°, lambda 0.601 | 27.6°, lambda 0.602 |
| 6000 | 98 | 23.7°, lambda 0.575 | 27.9°, lambda 0.594 | 27.2°, lambda 0.595 |

### Strong knock signal at full throttle

| rpm | MAP, kPa | 5269709 | 5007033 | new |
|---|---|---|---|---|
| 2500 | 98 | 17.3 -> 8.1° | 23.2 -> 23.2° | 23.2 -> 13.5° |
| 3500 | 98 | 25.0 -> 17.2° | 27.8 -> 27.8° | 27.8 -> 18.6° |
| 4500 | 98 | 22.5 -> 16.6° | 27.5 -> 27.5° | 27.5 -> 19.7° |

At full throttle without knock the new calibration is the same as 5007033. With a strong knock signal it takes 8 to 10° back, 5007033 nothing.
