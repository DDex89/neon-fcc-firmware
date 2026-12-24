# To do

[Русская версия](TODO.ru.md)

The order of the development steps is in the [project plan](docs/en/project.md#plan). This list holds what waits for something from outside.

## Waiting for Dmitry

- [ ] **Dump of 5293121 (code base B588).** The only known code base without an image, no dump exists in any of the repositories. Send the `.bin`; it is not committed. It is an older generation (1993), so the port will take
      more work than B559, B4F3 and B4C2. Then: transfer the annotations, rebuild byte for byte, compare
      the calibration, make the XDF, run the simulator checks.
- [ ] Open any `xdf/*.xdf` in TunerPro and see whether maps and axes read correctly. So far only checked by script.
- [ ] Measure the system clock of an SBEC3 (16.000 or 16.78 MHz). It decides the time constants in neon-sbec3-firmware, ReCore and the bench.
- [ ] Read the main loop time of a real FCC with the DRB command `$15 $04 $54` at idle and at 3000 rpm. The first number that shows how close the simulator is.
- [ ] When a bench with a real controller is ready: the OEM Bugfix image of 5007033 next to the original chip, the scenarios of its [README](enhanced/oem-bugfix/README.md#how-it-was-checked).

## Next on our side

- [x] "OEM Bugfix" build: step 2 of the plan, [done](enhanced/oem-bugfix/README.md) for all 17 images, simulator only.
- [x] Processor time: step 3, [done](enhanced/oem-fast/README.md) for all 17 images and, together with the repairs, for Enhanced C4. Simulator only.
- [ ] Preparation of the bench test (step 4): list of scenarios with expected values for original, OEM Bugfix and OEM Fast.

## For the SBEC3 project

Found here, to be carried over there; nothing in neon-sbec3-firmware was changed from this side.

- [ ] Check whether the 1996 program still has the errors that the [OEM Bugfix](enhanced/oem-bugfix/README.md) repairs in the FCC: limit of scan tool command `$14`, register Y after OBD-II service `$03`, step back of the knock retard and delay
      before idle control without interrupt protection, compare of the pending fault before the freeze frame is erased, map of the retard against driveline shock ([findings](docs/en/stock_findings.md) 4, 6, 14, 16, 17). Only one is settled: bit 7 of CCD message `$A4` is unused and always 0 in 05269833.
- [ ] The faster table lookups, scaling and filters of [OEM Fast](enhanced/oem-fast/README.md) may fit there too: same arithmetic, and the checker `emulator/equal_check.c` works for any HC11 routine.

The long research log of FCC Enhanced is in [enhanced/TODO.md](enhanced/TODO.md).
