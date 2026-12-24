# OEM Bugfix: the original with its proven errors corrected

[Русская версия](README.ru.md)

24 December 2026. **Checked in the simulator only, not on a controller and not in a car.** No image is published; everybody builds from his own original.

This build adds no function and changes no calibration value, except the switch of code 53 in two images (number 7). It removes errors of the program that were [found](../../docs/en/stock_findings.md) and proven during the analysis. It exists for all 17 images on the four code bases and is meant
as the starting point for everything that follows. The MAP sensor stays the original one.

## What is repaired

| # | Error of the original | Repair | Finding |
|---|---|---|---|
| 1 | Scan tool command `$14 $4B` restarts the controller while the engine runs | One number too many was accepted. Now the command ends like `$4C` and higher | [6](../../docs/en/stock_findings.md#6-scan-tool-command-14-4b) |
| 2 | One bit of the CCD message `$A4` follows a fuel trim cell | The bit is always 0, as in the later SBEC3 | [7](../../docs/en/stock_findings.md#7-message-a4-on-the-ccd-bus) |
| 3 | After the OBD-II request for stored codes one 1.9 ms tick reads and writes ROM instead of the I/O device | The register is restored | [16](../../docs/en/stock_findings.md#16-service-03-and-the-io-device) |
| 4 | A step of knock retard is lost when the crank interrupt adds it at the wrong moment | Decrement in one instruction, interrupts masked | [4](../../docs/en/stock_findings.md#4-races-between-main-program-and-interrupts) |
| 5 | The delay before idle control after a start is lost in the same way | Same decisions, one piece without interrupts | [4](../../docs/en/stock_findings.md#4-races-between-main-program-and-interrupts) |
| 6 | The freeze frame of an unconfirmed fault is never erased (all but 5007033 and 5269718, where the monitors do not run) | Compares the fault number instead of an address byte | [14](../../docs/en/stock_findings.md#14-freeze-frame-without-a-fault) |
| 7 | 5007033 and 5269718 say nothing about a wrong ROM checksum | Code 53 / P0605 switched on, as in the other 15 images | [10](../../docs/en/stock_findings.md#10-checksum) |

**About number 7:** from now on these two images also store code 53 when a calibration was edited and the checksum was not corrected. `tools/fixcal.py` corrects it.

## Build

```sh
python3 tools/build.py                                                   # originals, or put them into roms/
python3 enhanced/oem-bugfix/build_oem_bugfix.py 5007033 5269718          # without a number: all 17
python3 enhanced/oem-bugfix/build_oem_bugfix.py --image 5007033=my.bin   # an edited calibration on the original program
```

Result: `build/oem-bugfix/<number>-OEM-BUGFIX.bin` and `report.json` with every changed place, old and new bytes. The builder refuses an image whose bytes at these places are not those of the original. The TunerPro definition of the
original fits, no calibration item moves. The part number stays; the hashes are in [build_hashes.json](../build_hashes.json).

75 bytes differ from the original in 5007033 and 5269718, 80 in the others:

| Place | B4CC | B559 | B4F3 | B4C2 | Bytes |
|---|---|---|---|---|---|
| End of service `$03` | `$20A1` | `$20A1` | `$20A1` | `$209A` | 3 |
| CCD `$A4` | `$48B6` | `$48B6` | `$48B6` | `$4885` | 6 |
| Limit of command `$14` | `$5139` | `$5139` | `$5139` | `$5108` | 2 |
| Knock retard | `$AD20` | `$AD91` | `$AD47` | `$AD16` | 7 |
| Delay before idle control | `$B14A` | `$B1BB` | `$B171` | `$B140` | 41 |
| Freeze frame | - | `$EC04` | `$EC04` | `$EC04` | 10 |
| Descriptor of code 53 | `$D4F6` | - | - | - | 1 |
| New code in free ROM | `$FDDA`-`$FDEB` | same | same | same | 18 |
| Checksum | `$FF50` | same | same | same | 1 |

All repairs together need no RAM. Interrupts are masked for at most 52 cycles (26 us), far less than any interrupt handler takes.

## How it was checked

```sh
python3 emulator/test_oem_bugfix.py                                                        # every repair, original against repaired
python3 emulator/test_stock.py --image 5007033=build/oem-bugfix/5007033-OEM-BUGFIX.bin     # everything else still works
python3 emulator/test_enhanced.py --part 5007033 build/oem-bugfix/5007033-OEM-BUGFIX.bin   # drives like the original
```

| Check | Result |
|---|---|
| Every repair: the original shows the error, the repaired image does not | 160 checks on 17 images, none failed. The freeze frame was tested on the 12 images in which all monitors run |
| The two races: the crank interrupt inserted before every single instruction, with 960 and 768 starting states | original: 97 % (knock retard) and 35 to 41 % (delay) of the results wrong; repaired: none |
| The two rewritten pieces without an interrupt, 800,000 random states | same RAM as the original in every one |
| The checks of the original on the repaired images | 791 checks on 17 images, none failed |
| Spark, fuel, air pressure, starts, sensor faults compared with the original, five images | all passed. Largest differences at 35 points up to 6500 rpm: spark 1.3 degrees, fuel 2.3 %. The original against itself, started a few milliseconds later, differs by the same amount at these points |
| Interrupt load and main loop time | as the original: interrupts within 0.4 points; at full throttle in 5007033 the mean pass differs by at most 0.3 ms up to 6500 rpm |

`test_oem_bugfix.py` counts a repair as shown only if the original shows the error in the same scenario, so a scenario that proves nothing is noticed.

## What is left out, and why

| Finding | Reason |
|---|---|
| 1 knock control switched off, 9 development mode, 12 rev limit, 13 cold deceleration | Values of the calibration. There are [edited calibrations](../../edited/README.md) for that, they can be combined with this build (5007033-egr-knock with the repairs: 46 of 46 checks) |
| 2 processor load, 3 lost crank edges | Need shorter handlers, step 3 of the [plan](../../docs/en/project.md#plan) |
| 8 first start after connecting the battery | Behaviour, not an error in the code. Turning the key on two seconds before the starter avoids it |
| 11 EGR bit, 15 empty tank | The first is a decision of the calibration, the second is intended |
| Other races of the [list](../../docs/en/isr_races.md) | No effect on driving, or they repair themselves |

Finding 3 was on the list for this build. It fell out because its cause was an error of the simulator, see the note [there](../../docs/en/stock_findings.md#3-lost-crank-edges-at-high-speed).

## Limits

The simulator executes the real instructions of the image with correct timing, but engine, companion chip and I/O device are models. Before an engine runs on it: bench, then a comparison with the original chip in the same car.
