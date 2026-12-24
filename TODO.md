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

## Next on our side

- [ ] "OEM Bugfix" build: step 2 of the plan.
- [ ] Processor time: step 3. Enhanced C4 needs up to 5 points more than the original ([report](enhanced/engine-test/rev-c4-experiment/atmospheric-parity.md#processor-time)).

The long research log of FCC Enhanced is in [enhanced/TODO.md](enhanced/TODO.md).
