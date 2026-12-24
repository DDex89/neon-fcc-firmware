# Test with a real controller

[Русская версия](../ru/bench_test.md)

Everything in this project was checked in the simulator only. This page is step 4 of the [plan](project.md#plan): what to measure on a real FCC, with which equipment, and which number the simulator expects. The expected values are calculated by
`emulator/bench_expect.py` under exactly these conditions, for all 17 images and for original, OEM Bugfix and OEM Fast ([bench_expected.json](../../emulator/bench_expected.json)).

**No engine is needed, and the first level needs no bench.**

| Level | Equipment | Settles |
|---|---|---|
| **A, table** | 13.5 V supply, ChryslerScanner, two LEDs | Order of the interrupts, length of the main loop slot, relay outputs, what open inputs read |
| **B, generator** | A and a crank and cam generator, for example an ESP32 with two transistors | Polarity of crank and cam, processor load at 900, 3000 and 6000 rpm |
| **C, bench** | B and voltages for MAP, TPS, coolant and intake air, loads on coils and injectors, a scope | Pulse width, spark angle, dwell, speed limiter |

## What is at stake

| Assumption of the simulator | Seen in | If the controller shows something else |
|---|---|---|
| The crank interrupt is served before the 1.9 ms tick, because the HC11 ignores the write of `$2B` to `HPRIO` | A2 | `$xB` instead of `$x2`: the tick comes first, crank edges are lost much more often than [finding 3](stock_findings.md#3-lost-crank-edges-at-high-speed) says, and the numbers there and in OEM Fast must be measured again |
| CPU at 2 MHz, main loop slot of 10.75 ms | A4 | All times in the documentation shift by the same factor |
| Bits 2 and 4 of the output driver are the ASD relay and the fuel pump relay | A5 | The [pin table](io_map.md) is wrong there |
| Crank low and cam high inside the controller where the sensor line is high and low | B1 | No speed is shown: invert the crank, then the cam, and note which combination runs |
| Time of the interrupts and of the main loop | B2, B3 | A longer mean pass means less reserve than calculated. [Finding 2](stock_findings.md) and the gain of OEM Fast change by this factor |
| One pulse width count is 4 us, one spark count 0.5° | C1-C6 | The units of the tables change, not the program |

The answer time of the companion chip, a guess in the simulator, does not show from outside: with 5 to 300 us per byte the mean pass at 6000 rpm stays between 31 and 35 ms (`bench_expect.py 5007033 --link`). That takes a probe on the SPI lines.

## Level A: on the table

### Wiring

| FCC pin | To | |
|---|---|---|
| 11 (B+), 54 (ignition) | + 13.5 V, pin 54 through a switch | current limit 1 A |
| 2, 22, 52 (ground) | supply minus, and pins 4 and 5 of the scanner | |
| 30 (SCI transmit) | pin 7 of the OBD connector of the scanner | |
| 9 (SCI receive) | pin 6 of the OBD connector of the scanner | configuration A of the scanner; in configuration B it is pin 12 |
| 18 (ASD relay), 38 (fuel pump relay) | an LED with 1 kOhm to + 13.5 V each | the outputs switch to ground |

Pins 43 (5 V), 44 (8 V) and 51 (sensor ground) are outputs of the controller: feed nothing in there. All other pins stay open. The controller then stores codes for the missing sensors, which harms nothing.

### Steps

1. Close the program of the scanner. Key off for ten seconds, then key on.
2. Watch the two LEDs: both go on with the key and off again after about a second (A5). A phone video is exact enough.
3. A minute after key-on: `python3 tools/fcc_peek.py table --port COM5 --set-sci A`. It reads the part number (A1), `HPRIO` (A2), the longest pass (A3), counts the main loop passes for a minute (A4), and reads the codes (A6), and
   prints the values next to those of the simulator.
4. With a multimeter against pin 51: the voltage at the open pins 6, 8, 10, 25, 26, 28 and 29 (A7). The simulator does not know them. They show which inputs have a pull-up inside, among them those of crank and cam, which level B needs. The RAM does not help here, because the program replaces implausible
   sensor values by its own.

[`fcc_peek.py`](../../tools/fcc_peek.py) only reads: DRB commands `$10`, `$15` and `$16`, no write, no actuator test. `python3 tools/fcc_peek.py selftest` runs it without hardware against the simulated controller; it has not yet been used with a real one. By hand the
same works in any program that sends raw bytes: `$15 $10 $3C` returns `HPRIO`, `$15 $04 $54` the longest pass.

**A3 is only a rough sign of the load.** With a standing engine the pass waits for its slot, and an image that is fast enough shows `$15` whatever the load is: 5007033, 5269718 and the OEM Fast builds. Most other originals overrun the slot now and then even with a standing engine and show
`$16` to `$19`. A real measure of the load comes only when the crank turns (level B).

### Reading the chip without opening the controller

`python3 tools/fcc_peek.py dump --port COM5 --out chip.bin` reads the whole program over the same two wires, about 50 ms per byte, so 50 minutes; after an interruption the same command continues. The command `$15` exists in all four known code bases. Whether the older
5293121 (B588) has it is unknown, but it is worth the try when one turns up: no chip has to be removed.

## Level B: crank and cam generator

Two transistors to ground, one on pin 25 (crank) and one on pin 26 (cam), as an open collector sensor. If the line does not rise to about 5 V when the transistor is off, add 4.7 kOhm to pin 43.

The signal must have the geometry of the Neon: [neon95.csv](../../emulator/patterns/neon95.csv) (levels at the connector over 720 degrees), as code for a microcontroller [neon95.h](../../emulator/patterns/neon95.h). A resolution of 10 us is enough: the simulator runs the same
with it at 900, 3000 and 6000 rpm.

> **The pattern "LAB" that ECU-Test-Bench generates today does not work with an FCC.** In the simulator the controller shows 337 rpm at 900, stores P0340 and gives sparks at wrong angles, and the coils stay switched on for 26 ms instead of 3.4. It lacks the 60 degree pulse before every second
> group and the two cam windows. Connect no coils with it. The header above is a drop-in replacement for `engine::sample`; the geometry is that of the research profile `NEON_420A_CANDIDATE_01` there, on which the SBEC3 decoder locks as well.

1. Key on, five seconds later 250 rpm, after two more seconds the speed of the scenario.
2. After one minute: `python3 tools/fcc_peek.py check B1 --port COM5`, the same with B2 (3000) and B3 (6000). Key off for ten seconds between them, because the longest pass is only cleared by that.
3. B4: stop the generator at 900 rpm and measure how long the two LEDs stay on.
4. B5: disconnect the cam before starting. The original runs with the crank alone and stores P0340.

The **mean** pass is the number that counts, the longest one depends on chance. The speed reads up to 2 % high with this signal. That is no error: the constants of the firmware expect one edge per turn 1.13 degrees early, the generator gives exact ones.

## Level C: sensors and loads

As level B, and in addition 1.50 to 4.50 V at MAP (pin 29) and 0.75 to 4.20 V at TPS (pin 10) as listed, 2.5 V at the intake air sensor (pin 6), 0.45 V at the upstream O2 sensor (pin 8), a resistor at the coolant sensor (pin 28) that makes the
controller read 85 °C (`CoolantTemp`, RAM `$0090` = 213), + 13.5 V at pin 42 through the ASD relay.

Read two minutes after the speed is reached: `check C1` to `check C6`. The enrichment after the start still fades during this time, so the moment matters for the pulse width. For C7 raise the speed slowly from 6400 rpm at full throttle until the injection stops.

What only a scope shows: the angle of the spark against the crank. The original does not hit its own calculated angle exactly, see [the note in the findings](stock_findings.md#behaviour-that-looks-like-an-error-but-is-not); scatter of a few degrees at high speed belongs to it.

## Expected values

Passes: longest as the byte at `$0454` (units of 0.512 ms), mean from the pass counter `$00B2`. How much one run differs from the next in the simulator: mean pass 5 %, pulse width 5 %, spark 1.5°, near idle 2.5°. OEM Bugfix gives the values of the original in level C.

<!-- expected:start (generated by emulator/bench_expect.py, do not edit) -->

### 5007033

| | Original | OEM Bugfix | OEM Fast |
|---|---|---|---|
| A2 `$15 $10 $3C` | `$22` | `$22` | `$22` |
| A3 longest pass, key on for a minute | `$15` | `$15` | `$15` |
| A4 mean pass, ms | 10.75 | 10.75 | 10.75 |
| A5 relays on after key-on, s: coolant input open / 85 °C | 0.98 / 0.48 | 0.98 / 0.48 | 0.98 / 0.48 |
| B1 900 rpm: longest pass / mean pass, ms | `$17` / 10.8 | `$17` / 10.8 | `$15` / 10.8 |
| B2 3000 rpm: longest pass / mean pass, ms | `$25` / 15.1 | `$24` / 15.1 | `$1F` / 12.0 |
| B3 6000 rpm: longest pass / mean pass, ms | `$49` / 31.5 | `$4C` / 31.5 | `$2F` / 18.9 |
| B4 relays off after the crank stops, s | 0.61 | 0.61 | 0.61 |

| | rpm, MAP V, TPS V | Longest / mean pass, ms: original | OEM Fast | Pulse width, ms: original | OEM Fast | Spark, degrees: original | OEM Fast |
|---|---|---|---|---|---|---|---|
| C1 | 900; 1.5; 0.75 | `$1B` / 10.9 | `$17` / 10.8 | 3.21 | 3.21 | 1.8 | 1.3 |
| C2 | 2000; 2.0; 1.1 | `$1D` / 12.0 | `$1B` / 10.9 | 4.54 | 4.64 | 16.7 | 16.7 |
| C3 | 3000; 2.5; 1.5 | `$27` / 15.8 | `$21` / 12.4 | 6.69 | 7.01 | 34.5 | 34.5 |
| C4 | 3000; 4.5; 4.2 | `$27` / 16.5 | `$21` / 12.7 | 13.82 | 13.74 | 25.0 | 25.0 |
| C5 | 4500; 4.5; 4.2 | `$34` / 22.0 | `$26` / 15.3 | 14.08 | 13.77 | 27.0 | 27.0 |
| C6 | 6000; 4.5; 4.2 | `$57` / 34.8 | `$31` / 19.8 | 15.28 | 14.97 | 27.0 | 27.0 |

- C7, injection at the speed limiter, within 40 rpm. Original: stops at 7120, returns at 7140. OEM Fast: stops at 7200, returns at 7180.
- Coil dwell in C1 / C3 / C6: 3.42 / 3.54 / 3.96 ms (original).
- Codes after a minute of level A: 22/P0118, 23/P0113, 44/P0000; depending on what the open MAP and TPS inputs read: 24/P0122, 24/P0123.

### 4874159

| | Original | OEM Bugfix | OEM Fast |
|---|---|---|---|
| A2 `$15 $10 $3C` | `$22` | `$22` | `$22` |
| A3 longest pass, key on for a minute | `$16`-`$17` | `$16`-`$18` | `$15` |
| A4 mean pass, ms | 10.75 | 10.75 | 10.75 |
| A5 relays on after key-on, s: coolant input open / 85 °C | 0.98 / 0.48 | 0.98 / 0.48 | 0.98 / 0.48 |
| B1 900 rpm: longest pass / mean pass, ms | `$18` / 10.9 | `$18` / 10.8 | `$16` / 10.8 |
| B2 3000 rpm: longest pass / mean pass, ms | `$24` / 15.8 | `$25` / 15.8 | `$1F` / 13.1 |
| B3 6000 rpm: longest pass / mean pass, ms | `$45` / 31.4 | `$49` / 31.4 | `$30` / 21.0 |
| B4 relays off after the crank stops, s | 0.62 | 0.62 | 0.61 |

| | rpm, MAP V, TPS V | Longest / mean pass, ms: original | OEM Fast | Pulse width, ms: original | OEM Fast | Spark, degrees: original | OEM Fast |
|---|---|---|---|---|---|---|---|
| C1 | 900; 1.5; 0.75 | `$23` / 13.8 | `$1F` / 12.5 | 3.22 | 3.22 | 4.5 | 6.5 |
| C2 | 2000; 2.0; 1.1 | `$2E` / 18.4 | `$29` / 16.6 | 4.17 | 4.17 | 21.7 | 21.7 |
| C3 | 3000; 2.5; 1.5 | `$36` / 21.7 | `$2F` / 18.9 | 6.43 | 6.42 | 30.8 | 31.8 |
| C4 | 3000; 4.5; 4.2 | `$35` / 21.4 | `$2A` / 18.0 | 13.74 | 13.27 | 24.7 | 24.7 |
| C5 | 4500; 4.5; 4.2 | `$40` / 27.8 | `$31` / 21.3 | 13.96 | 13.72 | 20.0 | 20.0 |
| C6 | 6000; 4.5; 4.2 | `$61` / 42.6 | `$3F` / 26.5 | 15.41 | 15.31 | 25.0 | 25.0 |

- C7, injection at the speed limiter, within 40 rpm. Original: stops at 6600, returns at 6040. OEM Fast: stops at 6580, returns at 6060.
- Coil dwell in C1 / C3 / C6: 3.54 / 3.49 / 3.89 ms (original).
- Codes after a minute of level A: 22/P0118, 23/P0113, 44/P0000; depending on what the open MAP and TPS inputs read: 24/P0122, 24/P0123.

<!-- expected:end -->

## Order of the images

1. The original chip through all levels. Only when it agrees with the simulator does the comparison of the builds mean something.
2. OEM Bugfix: same values as the original.
3. OEM Fast: same values, mean pass shorter as listed.
4. Enhanced C4 only after that.

Before an engine runs on a changed image: level C passed, and the original chip at hand.
