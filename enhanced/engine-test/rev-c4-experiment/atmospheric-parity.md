# C4 on the whole controller: atmospheric parity layer

[Русская версия](atmospheric-parity.ru.md)

24 December 2026. **Experiment in source form, simulator only. No engine approval. Injection above 111.6 kPa absolute stays blocked.**

Until now only single routines of C4 had been executed. Run from reset in the [simulator](../../../emulator/README.md), with the same scenarios as the original 5007033, it failed 3 of the 46 checks of the original and 15 of the 26 checks of a direct
comparison. This layer repairs that. Rule: **up to 111.6 kPa, more than any natural air pressure, the controller behaves like the original, whatever sensor measures the pressure. Above it nothing changes: no injection.**

| | C4 with O2 repair | with this layer |
|---|---|---|
| SHA-256 | `5a264d84...` | `f381482d401310097ada64886e3d6bdc5ac3d2a8837c94691d94be6dc965bff7` |
| Checks of the original (`test_stock.py`) | 43 of 46 | **46 of 46** |
| Comparison with the original (`test_enhanced.py`) | 11 of 26 | **26 of 26** |

```sh
python3 enhanced/engine-test/rev-c4-experiment/build_atmospheric_experiment.py --out build/enhanced-c4 --bench-only
python3 emulator/test_stock.py --image 5007033=build/enhanced-c4/5007033-C4-ATMOSPHERIC-EXPERIMENT-NOT-ENGINE-READY.bin
python3 emulator/test_enhanced.py build/enhanced-c4/5007033-C4-ATMOSPHERIC-EXPERIMENT-NOT-ENGINE-READY.bin
```

Source: [atmospheric.asm](atmospheric.asm), builder: [build_atmospheric_experiment.py](build_atmospheric_experiment.py). 418 bytes differ from the layer below, no RAM added, one byte of RAM (`$046B`) freed. The calibration items of the manifest are unchanged;
`MinMAPVolts` `$E025`, not in the manifest, goes from `$72` to `$33`, the same 53 kPa on the scale of the wide sensor.

## What was wrong

| # | Effect in the simulator | Cause | Since | Repair |
|---|---|---|---|---|
| 1 | The engine starts **once after connecting the battery**, never again (0 rpm at five following starts) | `ResetGuard` took `$AAA5` in `$03` as the sign of a doubtful reset. It only says that the retained RAM is intact, as at every normal start. BARO stayed "not valid", `GuardCommand` blocked the injection | C2 | Original BARO routine `$E85D` restored: reading at a standstill with steady MAP, retained value until then |
| 2 | No injection at full throttle after a **descent** (85 to 100 kPa: torque -22 instead of 120 Nm) | BARO was read at key-on only, and injection was allowed only up to MAP = BARO. One A/D step more, 1.06 kPa, was enough | C2 | Original slow tracking restored; limit is a fixed 111.6 kPa |
| 3 | **No start above 104.6 kPa** air pressure (107.5 kPa: 0 rpm) | Key-on reading above 255 counts was "not valid" | first Alpha | as 1 and 2 |
| 4 | **Half of the injections missing at 6000 rpm**, lost crank edges from 5000 rpm | Every TOC1 interrupt converted MAP to kPa for PID `$0B`: about 115 us, 500 times a second, 6 % of the processor | first Alpha | TOC1 stores the A/D value, PID `$0B` and the freeze frame convert when they are read |
| 5 | Full throttle at sea level: **spark up to 7 degrees later**, mixture richer | The taper to the placeholder boost tables lay at 92 to 104.6 kPa, where a naturally aspirated engine runs at full throttle | Rev C | Taper moved to 111.6 to 124 kPa |
| 6 | Failure of the MAP sensor stops the engine at once and **stores no code** | Pressure gate and injection guard cut the fuel on an implausible reading, before the diagnosis had run its time | first Alpha, C2 | The original substitute value works again: P0107 / P0108, limp mode |
| 7 | MAP signal shorted to 5 V while driving: no injection | Read as 254 kPa | MAP16 | A reading at or above `MAPHIG` counts as 104.6 kPa, the highest value of the original: drives on, rich |

The two published 255 kPa bench images pass the 46 checks of the original but have points 3, 4, 6 and 7, and their BARO does not follow a change of altitude: 12 of 26 comparisons fail. They stay bench images for a stopped engine.

## Comparison with the original

Coolant held at 90 °C, warm engine, 35 points from 900 to 6500 rpm and 6 to 100 % throttle:

| | Result |
|---|---|
| Spark angle | largest difference 1.4 degrees, at most points below 0.5 |
| Fuel mass | largest difference 2.5 % |
| Lost crank edges | only at 6500 rpm, like the original, and fewer: 38 against 62 in 12 s each |
| Air pressure 70 to 107.5 kPa | full-throttle torque within 2 % |
| Descent and climb without key-off | torque within 1 %, BARO follows |
| Six starts in a row, start 0.1 s after the key, reset while driving | as the original |
| MAP sensor at 0 V and 5 V, idle and driving | same codes, same behaviour |
| MAP held at 113 to 200 kPa | no injection; normal again at 90 kPa |

## Processor time

Full throttle, share of all interrupts and mean main loop pass:

| rpm | original | C4 before | this layer |
|---|---|---|---|
| 900 | 31.9 %, 11.4 ms | 38.7 %, 13.2 ms | 32.3 %, 11.9 ms |
| 3000 | 52.3 %, 16.5 ms | 56.7 %, 19.8 ms | 52.4 %, 17.6 ms |
| 5500 | 69.9 %, 26 ms | 79.1 %, 41 ms, 12 lost edges in 4 s | 74.2 %, 32 ms |
| 6500 | 83.6 %, 48 ms | 94.7 %, 167 ms | 88.9 %, 98 ms |

What is left, up to 5 points, is the 16-bit pressure and fuel arithmetic in the crank interrupt (722 -> 782 us per interrupt at 6000 rpm). It costs nothing below 6000 rpm; above it the main loop gets slow, so everything it counts takes longer.
This is step 3 of the [plan](../../../docs/en/project.md#plan). Repeat with `python3 emulator/load_profile.py 5007033 --new IMAGE`.

## Before boost is allowed

This layer is made for an engine without boost. The following is right for it and **wrong with a turbocharger**:

- BARO follows MAP upwards, as in the original. Under boost it would learn up to 104.6 kPa.
- A failed MAP sensor leads to the limp mode of the original, not to a fuel cut.
- The taper to the boost tables ends at 124 kPa with row 0, while the table itself is already at row 1 there: a step of about 2.5 degrees, in the direction of retard.
- The boost tables are placeholders, and knock control has no usable threshold in this calibration.

## Limits

Simulator only: mean value engine, assumed time of the companion chip, no knock, no real sensor. The time of the original main loop itself has not been measured on a controller yet.
