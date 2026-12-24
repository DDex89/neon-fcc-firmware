# To do

[Русская версия](TODO.ru.md)

The order of the development steps is in the [project plan](docs/en/project.md#plan). This list holds what waits for something from outside.

## Waiting for Dmitry

- [ ] **Dump of 5293121 (code base B588).** The only known code base without an image, no dump exists in any of the repositories. Send the `.bin`; it is not committed. It is an older generation (1993), so the port will take
      more work than B559, B4F3 and B4C2. Then: transfer the annotations, rebuild byte for byte, compare
      the calibration, make the XDF, run the simulator checks.
- [ ] Open any `xdf/*.xdf` in TunerPro and see whether maps and axes read correctly. So far only checked by script. *(planned for the next days)*
- [ ] **System clock of an SBEC3**, 16.000 or 16.78 MHz. Needs neither engine nor bench: ChryslerScanner on a car or a table with a 128 KiB SBEC3, key on, engine off, then `python3 tools/fcc_peek.py sbec3-clock --port COM5` for a minute. It only reads ([how it works](#sbec3-clock)).
- [ ] **FCC on the table**, level A of the [test with a real controller](docs/en/bench_test.md#level-a-on-the-table): supply, scanner and two LEDs, no engine and no bench. Settles above all the order of the interrupts (`$15 $10 $3C`).

### Parked

Not possible at present, not to be asked again until the condition is met.

- [ ] Dump of 5293121 (B588), see above: until a chip or a file turns up. If a controller turns up, try `fcc_peek.py dump` first, it reads the program through the scan tool line.
- [ ] Main loop time of a real FCC at 900, 3000 and 6000 rpm (level B): needs a turning crank signal. The FCC cannot go into the running car, which has an SBEC3. Until the bench generates the [Neon pattern](docs/en/bench_test.md#level-b-crank-and-cam-generator).
- [ ] The OEM Bugfix image of 5007033 next to the original chip (level C): until the bench has sensor voltages and loads.

## Next on our side

- [x] "OEM Bugfix" build: step 2 of the plan, [done](enhanced/oem-bugfix/README.md) for all 17 images, simulator only.
- [x] Processor time: step 3, [done](enhanced/oem-fast/README.md) for all 17 images and, together with the repairs, for Enhanced C4. Simulator only.
- [x] Preparation of the bench test (step 4): [scenarios with expected values](docs/en/bench_test.md) for all 17 images, original, OEM Bugfix and OEM Fast, and a [reading tool](tools/fcc_peek.py) that compares by itself.
- [ ] Driveline shock retard ([finding 17](docs/en/stock_findings.md)): one wrong byte in 11 images. Not repaired because the calibration was tuned with it; as a separate option only if Dmitry wants it.

## For the bench project (ECU-Test-Bench)

- [ ] The pattern `RUN LAB` does not synchronise an FCC: P0340, wrong spark angles, coils on for 26 ms. [neon95.h](emulator/patterns/neon95.h) replaces `engine::sample` (same arguments and bits) for the profiles FCC and SBEC3; the steps of 10 us are fine enough
      ([details](docs/en/bench_test.md#level-b-crank-and-cam-generator)). Nothing in ECU-Test-Bench was changed from here.

## For the SBEC3 project

Found here, to be carried over there; nothing in neon-sbec3-firmware was changed from this side.

- [x] The errors that [OEM Bugfix](enhanced/oem-bugfix/README.md) repairs, checked there on 24 December 2026 ([result](https://github.com/DDex89/neon-sbec3-firmware/blob/main/docs/en/fcc-bugfix-crosscheck.md)): the lost step of knock retard is in all images, the freeze frame error in part of them, the others are not there.
- [ ] Still open from that list: the map of the retard against driveline shock ([finding 17](docs/en/stock_findings.md)), found later. Does `SurgeControl` use both rows of its maps?
- [ ] The faster table lookups, scaling and filters of [OEM Fast](enhanced/oem-fast/README.md) may fit there too: same arithmetic, and the checker `emulator/equal_check.c` works for any HC11 routine.

<a id="sbec3-clock"></a>
**SBEC3 clock without an engine.** In the 128 KiB SBEC3 images the timer `TCNT` counts every 16 system clocks and runs from key-on. The scan tool command `$26` reads its high byte (`$FF90A`) without unlock. One turn of the byte takes 65.5 ms at 16.000 MHz and 62.5 ms at 16.777 MHz; read
for a minute with the clock of the PC beside it, the two differ by more than 40 turns. The tool also reads `SYNCR` (`$FFA04`, the multiplier) and `TMSK2` (the prescaler of the timer) and stops if they are not as in the code. Tested with simulated answers, not yet with a controller. The code already speaks for 16.000 MHz ([reasons](https://github.com/DDex89/neon-sbec3-firmware/blob/main/docs/en/fcc-crosscheck.md)).
An independent look with a scope or logic analyser on pin 7 of the OBD connector: one bit at 7812.5 baud lasts 128 us at 16.000 MHz, 122 us at 16.777 MHz.

The long research log of FCC Enhanced is in [enhanced/TODO.md](enhanced/TODO.md).
