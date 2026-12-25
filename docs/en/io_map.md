# Input / output map

Reconstructed from the code: register accesses, A/D conversion sequences, the actuator tests
(`ATM_*`, each drives one output) and the routines that drive each output bit. The **Pin** column
is the 60-pin PCM connector ([pinout](pcm_connector.md), from the 1995 Neon wiring diagram, supplied
by the project owner). Confidence: **[code]** = follows directly from the code, **[inferred]** =
likely, still to be confirmed on the board. The internal wiring from a connector pin to the HC11 pin
is not traced, so a link between a connector pin and an HC11 pin is never better than [inferred].

The controller has three groups of I/O: the HC11's own pins, an **SPI output driver** for relays
and solenoids, and an **I/O companion chip** reached over the same SPI port. The companion chip
handles the CCD bus, the idle air stepper, the lamps and the switch inputs; see
[ccd_and_link.md](ccd_and_link.md).

## 68HC11 timer pins (port A)

| HC11 pin | Function | Use | Pin | |
|---|---|---|---|---|
| PA0 | IC3 | Crank sensor, falling edges (slot width) | 25 | [inferred] |
| PA1 | IC2 | Vehicle speed sensor | 5 | [code] |
| PA2 | IC1 | Crank sensor, rising edges: main engine event | 25 | [code] |
| PA3 | OC5 | Ignition coil of cylinders 1 and 4 (ATM test `$01`) | 21 | [code], cylinders and pin [inferred] |
| PA4 | OC4 | Knock window timer; also forced high at the start of an ISO 9141 session | — | [code] |
| PA5 | OC3 | Ignition coil of cylinders 2 and 3 (ATM test `$02`) | 1 | [code], cylinders and pin [inferred] |
| PA6 | OC2 / output | Intake air temperature sensor pull-up range: set selects the cold range (table `TMPTL1`), clear the hot range (`TMPTL2`); switched by `CheckAndFilterChargeTempSensor_SM` | — | [code] |
| PA7 | PAI | Cam sensor, both edges | 26 | [code] |

The cylinder pairs follow from the [simulator](../../emulator/README.md): with the crank and cam pattern of the Chrysler chart PA3 fires at the
dead centres of cylinders 1 and 4. The pins assume that Chrysler's coil #1 is the one of cylinders 1 and 4.

## A/D converter (port E)

Two scan modes are used: `ADCTL = $10` converts AN0-AN3, `ADCTL = $14` converts AN4-AN7. AN4 and AN5
are each fed by a 4-to-1 analog multiplexer; bits 0-1 of I/O register `$0400` select the input of
both at once. Results are stored as 16-bit pairs (ADR1:ADR2 and ADR3:ADR4).

| Channel | Signal | Stored in | Pin | |
|---|---|---|---|---|
| AN0 | MAP sensor (crank-synchronous scan) | `MapVolts` | 29 | [inferred] |
| AN1 | Battery voltage | `BatteryVolts` | 11 (fused B+) | [code] signal, [inferred] pin |
| AN2 | Upstream O2 sensor, 5/255 V per count, compared with 4.5 V in the key-off heater test as the downstream one below | `O2SensorVolts` | 8 | [code] |
| AN3 | Knock signal, single conversion in `Isr_TOC4_KnockSample` (`ADCTL = $03`), probably after an interface circuit | | 27 | [code] |
| AN4, select `00` | Coolant temperature; the pull-up range is switched with `$0400` bit 7 | `LastCoolantTempVolts` ($016C) | 28 | [code] |
| AN4, select `01` | Read but never used | `AnalogMux01_AN4` ($016E) | ? | [code] |
| AN4, select `10` | Fuel level sensor, evaluated relative to the battery voltage. High voltage = tank empty (5013113: low voltage), see [below](#fuel-level) | `FuelLevelVolts` ($0170) | 13 | [code] use, [inferred] signal and pin |
| AN4, select `11` | Read but never used | `AnalogMux11_AN4` ($0172) | ? | [code] |
| AN5, select `00` | Intake air temperature (`ChargeTemp` in the original names); the pull-up range is switched with PA6 | `LastChargeTempVolts` ($016D) | 6 | [code] signal, [inferred] pin |
| AN5, select `01` | Downstream O2 sensor, 5/255 V per count. The key-off heater test compares it with 4.5 V (`LCCA8`), so the converter must see more than the 1 V of the sensor; how far the board lets it rise is not measured | `DownstreamO2Volts` ($016F) | 7 | [code] |
| AN5, select `10` | Temperature input checked by fault code 44 (`AmbientAirTempVolts` in the original names) | ($0171) | 49? | [inferred] |
| AN5, select `11` | Battery temperature (fault code 44) | `BatteryTempVolts` ($0173) | 49 | [inferred] |
| AN6 | Throttle position (TPS) | `LastTpsVolts` ($0174) | 10 | [code] |
| AN7 | Speed control switches (one resistor ladder) | `CruiseControlSwitchStateAnalog` ($0175) | 31 | [code] |

### Fuel level

Until 24 December 2026 this page called the input "ASD relay output voltage". That was wrong. What the code does with it fits only the fuel level sensor:
its three faults are the three fuel level faults of flash code 42 (voltage too low, voltage too high, no change over miles), the last one counts speed sensor
pulses, and a "high" value blocks the OBD-II monitors, which is what a nearly empty tank does. The voltage behind the ASD relay is read as a
digital signal, bit 4 of the [I/O device](#external-io-device-at-0400).

| At 14.1 V battery | Neon (16 images) | 5013113 (Sebring, Avenger; CONFIG2 bit 5) |
|---|---|---|
| Valid range | 0.33 to 3.31 V | 0.60 to 3.86 V |
| Tank nearly empty: `SystemStatusFlags` bit 5, no OBD-II monitor runs (B559, B4F3, B4C2) | above 3.14 V | **below** 2.80 V |
| Enough fuel again | below 3.11 V | above 2.86 V |

All limits move with the battery voltage, because the sensor is fed from it. The faults for the voltage range are disabled in the calibration, only "no change over miles"
is active: 22 x 65536 speed pulses, 180 miles with a nearly empty tank and an unchanged reading. On a Neon image 0 V means a full tank and stores nothing.
For a test bench: 1 to 2.5 V, with 5013113 3.4 V.

## Discrete inputs

| Input | Where the code reads it | Pin | |
|---|---|---|---|
| Switch byte from the companion chip (reply decoded as register `$48`) | `SwitchInputs` ($00ED). **Bit 5: gear switch**, set with a gear engaged: only read with CONFIG bit 5 (automatic), selects the gear tables of idle and spark, speed control and the lock-up need it. **Bit 6: brake**, set with the pedal pressed: it switches speed control off, starts the self-calibration of the lowest throttle value on deceleration and arms the stuck throttle check. **Bit 7: power steering pressure switch**: debounced, adds idle air, fault P0551 | 50 (bit 5), 32 (bit 6), 56 (bit 7) | bits [code], pins [inferred] |
| Second input word from the companion chip (reply decoded as register `$50`) | `LinkInputWordHi/Lo` ($00F0/$00F1); bits 0 and 3 confirm `OutputBits2` bits 0 and 3 during the key-off O2 heater test | ? | [code] |
| `$0409` bit 1 | Alternate speed control switch input, used when CONFIG2 bit 5 is set | ? | [code] |
| `$0409` bit 2 | A/C request switch, debounced in `DebounceAcAndPowerSteeringSwitches_SM` (polarity set by CONFIG2 bit 5); without a request `BitFlags67` bit 2 is set and the clutch opens | 33 | [code], pin [inferred] |
| `$040E` bit 0 | Copied to `BitFlags67` bit 1, which nothing reads | ? | [code] |
| `$040E` bit 3 | Diagnostic line comparator: 0 = an ISO 9141 tester holds the K-line high. Then the DRB commands are not received (`GearLeanBankFlags049E` bit 0) and the ISO start is watched | 9 | [code], meaning confirmed in the simulator |
| `$0400` bit 6 | Ignition switch: 1 = key off, starts the shutdown (`GetControlFeedback_DetermineIfShutdownRequired_MM`) | ? | [code] |

Bits 0-4 of `SwitchInputs` are never read, so the reverse lamp sense (pin 55) has no use in this code.

## Serial interfaces

| Interface | Use | Pin | |
|---|---|---|---|
| SCI (PD0/PD1) | Diagnostic link: DRB protocol (7812.5 / 62500 baud), ISO 9141 (10.4 kbaud), code download. See [diagnostics.md](diagnostics.md) | 9 RX, 30 TX | [code] |
| SPI (PD2-PD5) | Master, CPHA = 1, 1 MHz (`SPCR = $54`). Shared by the SPI output driver (chip select `$0403` bit 2) and the companion chip (handshake on `$0400` bit 3 and `$0402` bit 3, PD5 as frame select) | — | [code] |

## External I/O device at $0400

| Register | Bits | Use | |
|---|---|---|---|
| `$0400` (write) | 0-1 | Select for the AN4 / AN5 analog multiplexers | [code] |
| | 2 | Generator field driver (`TurnAlternatorOn` / `TurnAlternatorOff`, ATM test `$0D`), latched by a pulse on `$0402` bit 2. The same bit reads back the state: `CheckGeneratorFieldFeedback_SM` compares it (code 41) | [code] |
| | 7 | Coolant sensor pull-up range: set selects the cold range (`TMPTL1`), clear the hot range (`TMPTL2`); switched after four readings beyond $40 / $DC | [code] |
| `$0400` (read) | 3 | Companion chip ready: every link byte waits for this bit to clear | [code] |
| | 4 | 1 = voltage behind the ASD relay (supply of coils and injectors). 0 with the engine running stores the ASD relay fault; without it no injector check is made | [code] |
| | 6 | 1 = key off | [code] |
| `$0401` (read) | 4-7 | Injector outputs that are on; the driver check waits for all to be off | [code] |
| `$0402` | 2 | Strobe for `$0400` bit 2 | [code] |
| | 3 | Clock pulse for each companion chip byte | [code] |
| `$0403` | 0 | Set at reset and after each link frame | [code] |
| | 1 | Tachometer output, pin 48 | [code] |
| | 2 | Chip select of the SPI output driver | [code] |
| | 3 | Knock window gate: set in crank phase 3, cleared when the knock sample is taken | [code] |
| `$0409` | 3 | Companion chip reset: pulsed low after ten failed link frames | [inferred] |
| | 4 | Heartbeat, toggled every main-loop pass (external watchdog) | [code] |
| | 1, 2 (read) | Inputs, see above | [code] |
| `$040E` (read) | 0, 3 | Inputs, see above | [code] |
| `$0410` | 1 | Event "ignition coil current reached", cleared by writing 1 after each spark. If it is missing (above 8.1 V, below 4480 rpm, steady speed), a coil fault of that pair is counted | [code] |
| | 2 | Event "injector turn-off seen" (flyback), cleared by writing 1 when a pulse longer than 0.5 ms starts. If it is missing once all injectors are off, the injector driver fault (code 27) is counted | [code] |
| `$0424`, `$0428`, `$042C`, `$0430` | 16 bit | Injector pulse width, cylinders 1, 2, 3, 4; pins 4, 23, 3, 24. Writing starts the pulse, reading returns the time that is left | [code], unit 4 us [inferred] |
| `$0404`-`$0408`, `$040A`-`$040D`, `$040F` | | Set once by `InitPeripheralRegisters` ($0407 = $1B, $040D = $33, …); meaning not known without the device's documentation | |

## SPI output driver: `OutputDriverBits` ($003A, `PIA2_Buffer` in the original disassembly)

`SendOutputDriverByte` ($5A29) pulls `$0403` bit 2 low, shifts this byte out over SPI and stores
the byte shifted back in (`OutputDriverStatus`), which is the driver's fault status. This behaviour
matches an octal serial low-side switch with diagnostics. [code]

| Bit | Output | Evidence | Pin | |
|---|---|---|---|---|
| 0 | A/C compressor clutch relay | ATM test `$09`, air conditioning routines | 59 | [code] |
| 1 | EGR solenoid | `ExhGasRecirc_MM`, ATM test `$10` | 39 | [code] |
| 2 | ASD relay | Switched together with bit 4 by `ControlAsdRelay_MM`; ATM test `$0A` | 18 | [inferred] |
| 3 | Radiator fan relay | ATM test `$08` | 19 | [code] |
| 4 | Fuel pump relay | Switched together with bit 2 by `ControlAsdRelay_MM` | 38 | [inferred] |
| 5 | Secondary air pump output. The driver fault of this bit is code 36, P0412; OBD-II PID `$12` reports it as secondary air status | `ControlSecondaryAir_MM` ($B290), ATM test `$15`, DRB override target 3 | no pin on the Neon connector | [code] |
| 6, 7 | Speed control: bit 6 vent, bit 7 vacuum solenoid. Both 0 = vacuum, `$80` = hold, both 1 = vent; the order follows from the hold state, in which only the vent solenoid is energised (closed) | Speed control routine, ATM tests `$0C`, `$1A`, `$1B` | 40, 60 | [code] |

## Companion chip outputs: `OutputBits2` ($00EE)

`OutputBits2` (`StartupSwitchMirror2` in the original disassembly) is sent to the companion chip
with register header `$50` by `LinkRegisterUpdate` (see [ccd_and_link.md](ccd_and_link.md#register-frames)). Bit 6 is reported as "lamp on" on CCD when it is clear, so
the outputs may be active low.

| Bit | Output | Pin | |
|---|---|---|---|
| 0 | Power hold after key-off for the O2 heater test (confirmed by `LinkInputWordHi` bit 0); with the engine running the test load for the O2 sensor circuit check | — | [inferred] |
| 3 | Load switch on the O2 sensor lines for the heater test (confirmed by `LinkInputWordHi` bit 3) | — | [inferred] |
| 4 | Charge indicator lamp (driven by charging-system faults through `$0070` bit 7). With CONFIG2 bit 6 this bit is the second radiator fan relay instead | 37 | [code], pin [inferred] |
| 5 | TCC / PTU solenoid (`PTU_SetPTUBits`, ATM tests `$0F`, `$17`) | 17 | [code] |
| 6 | Check-engine lamp (toggled to blink flash codes) | 36 | [inferred] |
| 7 | EVAP purge solenoid off. The duty goes to the chip in register frame `$58` (`$0176` off time, `$0177` on time; the sum is `$C3` or `$62`). Fault of this output: code 31, P0443. Driven by `ControlPurgeSolenoid_MM` ($9C6A), DRB override target 1, ATM test `$0B`. Base B4CC never calls the routine, so its purge valve stays closed | 16 | [code], pin [inferred] |

The second byte of the frame, `OutputBits2Lo` ($00EF), has two outputs: bit 4 speed control lamp (CONFIG2 bit 5 clear) and bit 7 second fan relay (CONFIG2 bit 5 set). [code]

## Other outputs and supplies

| Output | Driven by | Pin | |
|---|---|---|---|
| Idle air control stepper, 4 drivers | Companion chip, phase commands from `AisDriveRoutine` | 35, 14, 15, 34 (IAC #1-#4) | [inferred] |
| Generator field | `ControlAlternator`, duty cycle timed in `Isr_TOC1_Periodic`; register `$0400` bit 2 with the strobe `$0402` bit 2 | 41 | [code], pin [inferred] |
| Sensor supplies | 5 V (43), 8 V (44), sensor ground (51) | | |
| Power and ground | Fused B+ (11), ignition (54), speed control supply (47), grounds (2, 22, 52) | | |
