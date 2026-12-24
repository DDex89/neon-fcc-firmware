# Diagnostics and communication

The controller has two diagnostic links on the same SCI port (connector pins 9 receive and 30
transmit). One is the Chrysler DRB protocol, used by the DRB II/III scan tool, MP Scan-type loggers
and code download. The other is ISO 9141 for generic OBD-II scan tools. The fault codes themselves are
listed in [fault_codes.md](fault_codes.md).

Confidence: **[code]** = follows directly from the code, **[inferred]** = likely, not yet confirmed.

## Serial settings

| Mode | `BAUD` | Rate (8 MHz crystal, E = 2 MHz) | |
|---|---|---|---|
| DRB normal | `$22` | 7812.5 baud | [code] |
| DRB high speed (command `$12`) | `$01` | 62500 baud | [code] |
| ISO 9141 | `$12` | 10417 baud (10.4 kbaud) | [code] |

The rates match the known Chrysler SCI and ISO 9141-2 rates, which also confirms the 8 MHz crystal.

## DRB protocol

`DRBIISerialCommunications_MM` ($4FDB) runs from the main loop. It echoes every received byte. A
command byte from `$10` to `$25` is kept in `DRBPointer1`. `DRBSerialToggles` says how many parameter
bytes follow (one or two), and these go to `DRBPointer2` and `DRBPointer3`. `DRBIIOuput_MM` ($5061) then
calls `DRBFunctionTable[command - $10]`.

| Cmd | Handler | Function | |
|---|---|---|---|
| `$10` | `OutputErrorCodes` | Sends the stored fault list (`$001B`-`$0022`): the [descriptor numbers](fault_codes.md), not the flash codes, for example `$3A` for code 22 / P0118. Then `$FE` and the sum | [code] |
| `$11` | `OutputErrorBits` | Sends the two faults that are maturing (`FaultMaturingSlot0`, `FaultMaturingSlot1`) | [code] |
| `$12` | `SetupHiSpeedDataTransfer` | Switches the SCI to 62500 baud for fast logging | [code] |
| `$13` | `SetupATM` | Starts actuator test *n* (parameter, up to `$40`); only with a stopped engine. A number without an output is answered with zero | [code] |
| `$14` | `SendDiagnosticDataToSCI` | Sends a live data value by ID: below `$40` from the pointer table at $4F39, `$40`-`$4A` from handlers. ID `$10` also starts the minimum idle air mode (throttle closed, no gear engaged) | [code] |
| `$15` | `SendECUIDToSCI` | Reads one byte at a 16-bit address (including RAM and ROM); `$B600`-`$B7FF` waits until no EEPROM write runs (PPROG bit 1) | [code] |
| `$16` | `SendConstValues` | Sends four identification bytes and their sum: `$80` part number (from EEPROM when `$B7EF` = `$55`), `$81` and `$82` the other identification groups | [code] |
| `$17` | `ClearErrorCodes` | Clears the stored faults and the freeze frame; engine stopped, the request must be repeated until `$E0` comes back | [code] |
| `$18`, `$19`, `$24` | `DRB_Return` | No function | [code] |
| `$1A` | `SwitchTest` | Sends one of six input or output bytes: switch inputs, `OutputDriverBits`, `$00EE`, … | [code] |
| `$1B` | `InitByteModeDownload` | Enters byte-mode code download | [code] |
| `$1C` | `DRB_ResetEMR` | Queues one EEPROM write: offset from `$B600`, value. Answers `$E2`, or 0 when a write is pending. The original name says emission maintenance reminder reset | [code] |
| `$1D`, `$1E` | `DRB_UseRAM…SpecialProgramRoutine` | Writes a byte into RAM at an offset from `$0000` or `$0438` (answers `$E5`) | [code] |
| `$1F`, `$20` | `DRB_WriteProgramBuffer`, `DRB_RunProgramBuffer` | `$1F` writes a program into RAM at `$021C` (`DrbRamBuffer`, `$021E` in B559); `$20` checks its length and sum, wants `$39` (RTS) as the last byte and runs it | [code] |
| `$21` | `DRB_SetTimingMode` | Basic timing mode on or off (parameter 0 = off). Answers `$01` accepted, `$02` throttle open, `$03` gear engaged | [code] |
| `$22` | `DRB_SendWordValue` | Sends a 16-bit value: `$01` engine speed, `$02` injector pulse width, `$03` target idle speed | [code] |
| `$23` | `DRB_ResetLearnedValues` | Engine stopped only: `$01` clear fault codes, `$02` clear the adaptive fuel cells and cylinder trims, `$03` reset the idle valve position counter, `$04` reset the lowest throttle value, `$0B` clear the learned camshaft offset (EEPROM `$B61D`). Answers `$F0` done, `$02` EEPROM busy, `$01` unknown | [code] |
| `$25` | `DRB_OverrideOutput` | Output override: target in `DrbOverrideTarget` (1 purge valve, 3 secondary air, 4 EGR; 2 is refused), state in `DrbOverrideState` (0 normal, 1 on, 2 off). Ends by itself after `$AE` passes without a new command | [code] |

## Actuator tests (command `$13`)

The test number is the parameter of command `$13`. `ActuatorTestMode_MM` ($552D) uses entry *n − 1*
of `ATMFunctionTable` and toggles the output at a few hertz until the test times out. The output bits
are listed in the [input / output map](io_map.md).

| Test | Output | |
|---|---|---|
| `$01` | Ignition coil on OC5 (PA3), single spark | [code] |
| `$02` | Ignition coil on OC3 (PA5), single spark | [code] |
| `$04`, `$05`, `$06`, `$1D` | Injector cylinder 4, 3, 2, 1 (2 ms pulse) | [code] |
| `$07` | AIS motor, open / close | [code] |
| `$08` | Radiator fan relay A | [code] |
| `$09` | A/C clutch relay | [code] |
| `$0A`, `$40` | ASD relay, cycling / on without cycling (coil outputs forced off with `$0A`) | [code] |
| `$0B` | EVAP purge valve at 50 % duty; the test number is read by `ControlPurgeSolenoid_MM`, so it does nothing in B4CC | [code] |
| `$0C` | Speed control servo, vacuum, hold and vent sequence | [code] |
| `$0D` | Alternator field (`$0400` bit 2 with the strobe `$0402` bit 2) | [code] |
| `$0E` | Tachometer | [code] |
| `$0F`, `$17` | TCC / PTU solenoid (`$00EE` bit 5) | [code] |
| `$10` | EGR solenoid | [code] |
| `$14`, `$18` | All solenoids and relays together, with the idle valve and the alternator field | [code] |
| `$15` | Secondary air output (`OutputDriverBits` bit 5) | [code] |
| `$1A`, `$1B` | Speed control solenoids, one at a time | [code] |
| `$1C`, `$33` | Fuel pump relay, on without cycling / cycling | [code] |
| `$2E`, `$2F` | Fan relay A alone / both fan relays | [code] |
| other | No output | [code] |

## OBD-II monitors

The code contains a complete set of OBD-II monitors driven from a table, `ObdMonitorTable` at $E939: ten
records of 14 bytes. Each record holds the monitor routine, its status byte in RAM, a scheduling mask, the
fault descriptor it reports and three calibration pointers for its enable conditions. `ObdMonitorScheduler`
($E9C5) walks the table, checks the enable conditions and calls each monitor whose status byte allows it.
`ObdMonitorInit` ($E8EA) prepares the status bytes; it is called (from `StoreMAPVoltsAndCalcMAPValue`). [code]

**Nothing calls `ObdMonitorScheduler` in B4CC.** There is no JSR, JMP or pointer to $E9C5 anywhere
in the ROM, so in 5269718 and 5007033 none of these monitors runs, although most of their fault descriptors
are enabled. [code] The factory code bases B559, B4F3 and B4C2 call it from MainSubLoop on every pass, so in the
factory 1995 calibrations the monitors do run; see [code_bases.md](code_bases.md#b559-compared-with-b4cc). [code] The one exception is the O2 heater test, which runs from the key-off sequence;
its result is stored but never processed into a code. This is the main piece of work for an OBD-II "Enhanced Edition": the monitors exist,
they only need to be scheduled, checked against the calibration and tested.

| # | Routine | Address | Monitor | Fault | Status byte |
|---|---|---|---|---|---|
| 0 | `MonitorO2HeaterUp` | $9449 | Upstream O2 heater | P0135 | `$0113` |
| 1 | `MonitorO2HeaterDown` | $945E | Downstream O2 heater | P0141 | `$0114` |
| 2 | `MonitorO2Response` | $9881 | Upstream O2 response | P0133 | `$010E` |
| 3 | `MonitorSecondaryAir` | $2F58 | Secondary air | P0411 | `$0112` |
| 4 | `MonitorEvapPurgeFlow` | $A118 | EVAP purge flow | P0441 | `$0116` |
| 5 | `MonitorCatalyst` | $428A | Catalyst efficiency | P0422 | `$0111` |
| 6 | `MonitorEgrFlow` | $6A22 | EGR flow | P0401 | `$0115` |
| 7 | `MonitorFuelSystemRich` | $A337 | Fuel system rich | P0172 | `$0117` |
| 8 | `MonitorFuelSystemLean` | $A55F | Fuel system lean | P0171 | `$0118` |
| 9 | `MonitorMisfire` | $AE3F | Misfire | P0300-P0304 | `$0119` |

### How the OBD-II executive works

Each monitor's status byte uses the same bits: 7 enabled this trip, 6 completed, 4 failed once
(pending), 5 confirmed, 3 failed this trip, 2 test running, 0 fault to report. [code]

- **Scheduling.** `ObdMonitorScheduler` runs a monitor when its status bit 7 is set and its mask at
  `$E931` allows this main-loop pass. Before each monitor it evaluates three condition lists from the
  calibration (`EvalConditionList`): the first suspends the monitor while the MIL is on, the other
  two set `ObdStatusFlags` bits 0 and 1 for the monitor to use.
- **Two-trip confirmation** (`ObdProcessMonitorResult`). A first failure sets the pending bit and
  stores a freeze frame with priority 1 (2 for misfire and fuel system). A second failure on a later
  trip turns the MIL on (`ObdStatusFlags` bit 7), stores the code through `ThrowNonCriticalError` and
  a freeze frame with priority 3 (4).
- **Similar conditions.** Misfire and fuel system faults keep the RPM, MAP and closed-loop state of
  the failure (records at `$0129` and `$012D`). They heal only when the engine runs under similar
  conditions again (`ObdSimilarConditions`: MAP within `$18`, RPM within `$0C`).
- **Warm-up cycles.** A trip counts as a warm-up cycle when coolant has risen by `$16` from the start
  value and reached `$C7` (`ObdWarmupCycleCheck`). After 40 warm-up cycles without the MIL the codes
  are erased (`ObdAutoClearCodes`).
- **MIL off.** After 3 good trips without a pending misfire or fuel system fault, the MIL goes off
  (`ObdMisfireMilLogic`). A catalyst-damaging misfire sets `ObdStatusFlags` bit 3 (blink).
- **Readiness.** `ObdUpdateReadiness` keeps `ObdMonitorsComplete` in J1979 PID `$01` order and clears
  a bit when its monitor completes.

### The monitors

| Monitor | Runs when | Method | Verdict |
|---|---|---|---|
| O2 heaters (P0135, P0141) | After key-off, power held (`KeyOffO2HeaterTest`), battery `LCC95`, engine ran for `LCC96` | Heaters off: the sensors cool and their reading under a test load rises. Then ASD relay on: the heaters work and the reading must fall again | Passes when the reading falls by `LCCA4`/`LCCA5` or in `LCCA6`/`LCCA7` samples. This test **does run** at each key-off, up to 5 minutes; in B4CC its result is never reported because the scheduler is dormant |
| O2 response (P0133) | Warm engine, has driven above `LCCAD` for a while, then idle cell `LCCB4`, closed loop, rpm window, purge off | Counts large voltage steps (`LCCC1`) and lean/rich switches with its own switching points | Pass on `LCCC2` steps or `LCCC4` switches; fail when `LCCC5` elapses first |
| Catalyst (P0422) | Warm engine, catalyst warm estimate (driving with open throttle above `LCB6E`), MAP/RPM windows, closed loop | Settle `LCB6C`, then count for `LCB74` how often the downstream and the upstream sensor switch | Fails when downstream / upstream exceeds `LCB76`, which gets stricter after earlier failures. Several failed measurements make one failed trip |
| EGR flow (P0401) | Warm engine, speed, closed loop, EGR active, vacuum and MAP/TPS/RPM windows | Mean short-term trim with EGR on, then the valve is closed and the trim is averaged again | Flow is there when the trim rises by `$CB59` to `$CB5A` (+7 to +18 %); fault after `LCB5B` failed tries |
| EVAP purge flow (P0441) | Idle in adaptive cell `LCD39`, stable battery and AIS loads | Purge duty ramped up from closed | Change in AIS position, O2 trim or RPM = flow; no change by duty `LCD35` = fail |
| Fuel system rich / lean (P0172, P0171) | Closed loop, steady state | (1 + short-term trim) x (1 + long-term trim) against coolant-dependent limits: in most images 0.71 rich, 1.40 lean on a warm engine | Lean: fails after `LCD28` passes. Rich: the short-term trim is set to 0 and must run away again (`LCD2C` readings below the limit of 0.75 within `LCD2B` passes). Heals under similar conditions |
| Misfire (P0300-P0304) | Not during a cold start | Crank-synchronous code counts misfires per 100 crank events | More than `LCBD2` per 100 = catalyst damaging (blink); more than `LCBD3` per 500 = emission failure |
| Secondary air (P0411) | CONFIG2 bit 7 clear | State machine at `POINTER2f3a` | Descriptor disabled on the Neon |

The variables of each monitor are named in the [RAM map](ram_map.md) (`Cat…`, `Evap…`, `Egr…`,
`O2Resp…`, `FuelSys…`, `Misfire…`). Thresholds are calibration bytes in the `$CB44`-`$CD41` range;
most have no MP Tune name.

**[obd_monitors.md](obd_monitors.md)** lists the drive cycle and what blocks each monitor, for every image. No monitor runs while the [fuel level](io_map.md#fuel-level) reads "nearly empty".

### The mileage record

The images with monitors also keep the mileage. Every 65,536 pulses of the speed sensor (8.192 miles) `OdometerInitAndEmrCheck_MM` writes the next number into a ring of eight words in the internal EEPROM,
`$B600`-`$B60F`; the newest is the highest one whose predecessor is one lower. Read it with DRB command `$15 $B6 $00` … `$0F`; number x 8.192 = miles, x 13.18 = kilometres. At 7,324, 10,071 and
14,648 (60,000, 82,500 and 120,000 miles) the emission maintenance reminder is set. A blank or damaged ring stores code 62. 5269718 and 5007033 do not count. [code, sim]

## ISO 9141 / SAE J1979 (generic OBD-II)

`HanldeISODiagnosticComs` ($1ABA) is a state machine of 20 steps (`DiagnosticRoutineTable`). At the
start of a session it sets the SCI to 10.4 kbaud, forces OC4 (PA4) high and sends `$55`, the
ISO 9141-2 sync byte. Requests are collected in a buffer at `$048E`. [code]

Start of a session (checked in the [simulator](emulation_results.md)): the tester sends address `$33` at 5 baud, the
controller answers `$55 $08 $08`, the tester returns `$F7`, the controller confirms with `$CC`. Without requests the
session ends after about 5 s. While an ISO tester holds the K-line high (`$040E` bit 3 = 0), DRB commands are not
received.

`IsoValidateRequest` ($1E18) accepts a request only with the J1979 header `$68 $6A $Fx`, a correct
sum checksum and the right length for the service. `IsoBuildResponse` ($1EEB) answers with the header
`$48 $6B $40`. [code]

| Service | Function | Conditions |
|---|---|---|
| `$01` | Current data, PID table at `$1AEA` | PID `$12` only with CONFIG2 bit 5 |
| `$02` | Freeze frame, PID table at `$1B16` | Frame 0 only |
| `$03` | Stored emission codes | Only when `ObdDtcCount` is not zero |
| `$04` | Clear codes (`EraseErrorCodes`) | Engine stopped only |
| `$05` | O2 sensor test results | O2 sensor 1 or 2 |

Service `$01` PIDs (handlers `ObdPid…`):

| PID | Value | Source |
|---|---|---|
| `$00` | Supported PIDs `$BE $3E $B8 $00` (`$F8` in the third byte with CONFIG2 bit 5) | constant |
| `$01` | Code count and MIL bit; supported and completed monitors | `ObdDtcCount`, `ObdStatusFlags` bit 7, calibration `$B81F`/`$B820`, RAM `$0100` |
| `$03` | Fuel system status | `FuelSystemStatus` ($043B) |
| `$04` | Calculated load | `MaxRPMxMaxMAPFraction` |
| `$05` | Coolant temperature | `CoolantTempUnfiltered` − `$58` |
| `$06` | Short-term fuel trim | O2 feedback counter |
| `$07` | Long-term fuel trim | `ValueFromAdaptiveMemory` |
| `$0B` | MAP | `$0219` × `$69` / 256 |
| `$0C` | Engine RPM | `EngineRpm_HB` |
| `$0D` | Vehicle speed | `VehicleSpeed_HB` |
| `$0E` | Spark advance | `AdvanceTemporary` + `$80` |
| `$0F` | Intake air temperature | `ChargeTempUnfiltered` − `$58` |
| `$11` | Throttle position | `LastTpsVolts` |
| `$12` | Secondary air status | `OutputDriverBits` bit 5 |
| `$13` | O2 sensors present | `$03` (bank 1, sensors 1 and 2) |
| `$14`, `$15` | O2 sensor 1 / 2 voltage | `O2SensorVolts`, `DownstreamO2Volts` |

Service `$02` (freeze frame) supports PIDs `$00`, `$02` (code that stored the frame), `$03`-`$07`,
`$0B` and `$0C`, read from the frame that `CaptureFreezeFrame` keeps at `$011E`. [code]

The calibration declares which monitors PID `$01` reports as supported: `$B81F` = `$07` (misfire,
fuel system, components) and `$B820` = `$61` (catalyst, O2 sensor, O2 heater) in 5269718; `$00` and
`$E1` (adds EGR) in 5007033. In B4CC the monitors themselves are dormant (see above), so a scan tool would
never see them complete. [code]

## Lamps

The check-engine lamp (pin 36) and the charge indicator lamp (pin 37) are controlled through bits 6
and 4 of `$00EE` (`OutputBits2`, called `StartupSwitchMirror2` in the original disassembly). Flash codes are
blinked by toggling bit 6, so bit 6 is the check-engine lamp. [inferred] Bit 4 is set from `$0070` bit 7,
which only charging-system faults set (flag bit 5), so bit 4 is most likely the charge lamp.
[inferred] `$00EE` is sent to the I/O companion chip in the register frame with header `$50`; see
[ccd_and_link.md](ccd_and_link.md).

## Related SBEC3 research (different controller)

[1996/1997 SBEC3 SCI/PIT audit](https://github.com/DDex89/neon-sbec3-firmware/blob/e7c7329f2c03d9ffae708ece49685af59bead037/docs/en/sci-obd-128k.md) documents a conditional Scratch0 conflict in stock 68HC16 ROMs 04887050 and 05293013AC. It is not evidence of the same issue in 68HC11 FCC: different SCI/DRB implementation and memory map. No FCC code or labels changed on this basis.
