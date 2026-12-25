# Routine descriptions

Each `## ADDR Name` section names a routine (the name replaces any earlier label) and gives the text
that `tools/gen_source.py` puts in the routine's header comment. The first sentence is also used as
the inline comment on every `jsr`/`bsr` to that routine.

Status tags used below:
- **[reviewed]** - the code was read and the description checked against it.
- **[from name]** - the description follows the original disassembly's naming and has not been
  re-verified instruction by instruction yet.

Timing assumes the usual 8 MHz crystal (2 MHz E-clock). TMSK2 = $11 selects a /4 timer prescaler,
so one TCNT tick is 2 us. This matches the "x 11 ms" units used by many calibration constants:
the main loop period is $1500 ticks = 10.75 ms.

## 8DEB ResetInterrupt
Power-on / reset entry point. [reviewed]

Disables interrupts, puts the stack at $04FF and programs the 68HC11 system registers: OPTION
($B9: A/D powered, IRQ edge-sensitive, clock monitor on, COP rate select 01), TMSK2 ($11: PAI interrupt enable, timer prescaler /4),
BPROT (EEPROM unprotected), PACTL, HPRIO, OC1M, TCTL1/TCTL2 (output-compare pin actions and input
capture edges) and CFORC.

RESET sums retained RAM with CountRamValuesFrom05to38 and compares RetainedRamSum_HB/LB. A match generates marker $AAA5 and selects warm retention; otherwise cold defaults are loaded. $AAA5 is not a valid sum (maximum $7F80). Trap recovery tests the existing marker separately.

Next it initialises the external I/O device at $0400 from the (offset, value) table that follows
the code, sets up the SCI/SPI pins on port D, kicks the COP watchdog, starts the first A/D
conversions (O2, MAP, ...) and falls into the main loop.

## 8D7F Trap_SCI_SPI_RTI
Unexpected-interrupt trap for the SCI, SPI and real-time interrupt vectors (cause code $01). [reviewed]

None of these interrupts is enabled in normal operation. Like all Trap_* stubs it loads its cause
bit into B and joins Trap_IRQ, which records the cause and restarts the controller.

## 8D83 Trap_XIRQ
Unexpected XIRQ trap (cause code $02). [reviewed]

## 8D87 Trap_COP
COP watchdog timeout trap (cause code $04): the main loop stopped kicking COPRST. [reviewed]

## 8D8B Trap_ClockMonitor
Clock monitor failure trap (cause code $08). [reviewed]

## 8D8F Trap_IllegalOpcode
Illegal opcode trap (cause code $10), for example after a jump into data. [reviewed]

## 8D93 Trap_SWI
Software interrupt trap (cause code $20). SWI is not used by the firmware. [reviewed]

## 8D97 Trap_TOC2
Output compare 2 interrupt trap (cause code $40). OC2 is used as an output, not as an interrupt. [reviewed]

## 8D9B Trap_IRQ
Common trap handler; the IRQ pin itself enters here with cause code $80. [reviewed]

ORs the cause into TrapCause. TSX sets X=SP+1; LDD 08,X reads the saved PCL and adjacent byte, not full PC, for a standard 9-byte interrupt frame. COP/clock reset entries have no ordinary interrupt frame. Resets SP and enters common init; warm retention requires existing RetainedRamSum_HB=$AAA5, without computing the checksum. The crank sensor is handled by Isr_TIC1_CrankEvent.

## 1219 Isr_TOC1_Periodic
Output compare 1 interrupt: periodic tick every $03B9 timer counts (about 1.9 ms). [reviewed]

Re-arms TOC1, clears its flag and runs jobs that need a faster rate than the 10.75 ms main loop,
starting with the alternator field duty-cycle timer (Timer_AlternatorDutyCycle).

## 78EC Isr_PAI_CamPhase
Camshaft edge (PA7, pulse accumulator input, both edges): fixes the position in the 720 degree cycle. [reviewed]

The edge counts only if the pin has the level that belongs to the armed edge. The level of the crank signal on PA2 at that
moment selects the position: on the rising cam edge a high crank level gives CrankEventCounter 7 and SyncFlags74 = 1, a low
level (inside a slot) 15 and SyncFlags74 = 3; both set the sync bits 6 and 7 of $75. A falling cam edge sets the low bits of the
counter to 3. In all cases $75 bit 5 (synchronised) and phase 3 are set, so the next crank edge is phase 0 of a group.
At the first synchronisation a running actuator test is stopped. CamCrankBalance loses 4 counts here and gains one per
crank edge; the check in CheckCamCrankAlignment_SM finds a missing signal from it.

## 7956 Isr_PAOV
Pulse accumulator overflow interrupt: counts overflows in $047B. [reviewed]

## 7965 Isr_TIC3
Input capture 3 interrupt: restarts the timer-overflow count ($0478) used to measure long periods. [reviewed]

Clears $0478, enables the timer overflow interrupt and corrects the count if TCNT has already
wrapped past the TIC3 capture. Together with Isr_TOF this gives a period measurement longer than
one 131 ms timer cycle (needed during cranking).

## 797D Isr_TOF
Timer overflow interrupt: increments the overflow counter $0478 used with input capture 3. [reviewed]

## 798E Isr_TIC1_CrankEvent
Crankshaft edge (PA2, input capture 1, rising edge at the end of a slot): the main event of the program. [reviewed]

1. The slot width is TIC1 - TIC3 (IC3 sees the falling edge at the start of the slot). Slots shorter than 48 us (24 us when the
   engine turns fast) are noise and ignored.
2. With a camshaft fault stored ($5A bit 3) the position is taken from the crank signal alone: a slot longer than a quarter of the
   edge period is the 60 degree one and starts the count.
3. Otherwise the phase in $75 bits 0-1 is advanced. While cam edges are being used the level of PA7 must agree with the
   expected half of the cycle; if not, $75 bits 5 and 6 (synchronised) are cleared, $71 bit 1 (direct coil mode) is set and the
   cam edge is waited for again.
4. When synchronised, CrankEventCounter is increased and one of four handlers is called from CrankPickupIntrAddressTable: phase 0
   CrankInterrupt_FallingEdge (69 degrees BTDC), 1 ..._HandleCamSensorRisingEdgeA (49), 2 ..._HandleCamSensorRisingEdgeB (29),
   3 CrankInterrupt_CalculateFuel (9).
It runs with interrupts masked for up to 1.8 ms.

## AE1D Isr_TOC4_KnockSample
End of the knock window: one A/D conversion of AN3 into KnockVolts, zero with a stopped engine; closes the window gate
$0403 bit 3. [reviewed]

## AC21 Interrupt_DwellTimerA
Output compare 3, coil of cylinders 2 and 3 (PA5): after the dwell has started, sets the time of the spark. [reviewed]

Nothing is done without synchronisation, in slow mode, for the other coil, or while the phase for the final correction is still to
come (advance above 49, 29 or 9 degrees decides how many phases to wait). Otherwise the pin action is changed from start to fire and dwell is
added to the compare value. The interrupt is switched off again.

## AC6F Interrupt_DwellTimerB
Output compare 5, coil of cylinders 1 and 4 (PA3). Same as Interrupt_DwellTimerA. [reviewed]

## AFFA Interrupt_SpeedometerSignal
Input capture 2: vehicle speed sensor pulse. [reviewed]

Counts pulses in Counter_SpeedSensorInterrupt (two counts per pulse when CONFIG2 bit 5 is set),
measures the time between pulses with the timer overflow count, steps VehicleSpeed by $5C and
updates VehicleSpeedScaled (0.5 mph per count, $FF above $1FD0). It also filters out pulses that
come too soon for the current speed (BitFlags73).

## 9280 MainProgramLoop
Main program loop, paced to one pass every $1500 timer ticks (10.75 ms). [reviewed]

Each pass calls MainSubLoop, then runs at most one of the eight sub-loops listed in SubLoopList:
the request bits in SubLoopRequests are scanned from bit 0 upward and the first set bit is cleared and its
routine is called, so the slower jobs are spread over consecutive passes. Finally it measures how
long the pass took (LoopTimeLast, worst case in LoopTimeWorst) and waits until TCNT reaches the next slot stored
in MinimumTimerCountBeforeMainloopCanContinue.

## 92D9 MainSubLoop
Work done on every main-loop pass (10.75 ms). [reviewed]

Kicks the COP watchdog (writes $55/$AA to COPRST), toggles bit 4 of the I/O device register $0409
(external watchdog / heartbeat), updates the cam and vehicle-speed period measurements, samples
battery voltage, TPS and the cruise switch, runs the throttle checks and barometric read logic,
calculates cranking fuel and continues with further always-run tasks (see the call list in the
source).

## 93A1 SubLoopA
Sub-loop A of the round-robin scheduler, requested every 21.5 ms (at most one sub-loop per main-loop pass). [reviewed]

Calls ResetCOPTimer, PrepareCCDDataForXmit_MM_1, DebounceAcAndPowerSteeringSwitches_SM, CheckParkNeutralSwitch_MM, UpdateIsoSessionTimer_SM (B559, B4F3, B4C2 add CheckErrorMaskingAndSetCodes_MM).

## 93B1 SubLoopB
Sub-loop B of the round-robin scheduler, requested every 43 ms (at most one sub-loop per main-loop pass). [reviewed]

Calls ResetCOPTimer, IncrementDeltaRPMCounter_SM, LookupValueFor0476_SM, CheckCamCrankAlignment_SM, CalculateAverageKnockVolts_SM.

## 93C1 SubLoopC
Sub-loop C of the round-robin scheduler, requested every 86 ms (at most one sub-loop per main-loop pass). [reviewed]

Calls ResetCOPTimer, CalculateMaxRPMxMaxMAPFraction_MM, TrackLowFuelLevel_SM, coolant and charge temperature A/D and limp-in, Set_ErrorBits_16_MM, IncrementOrClearDiagFaultCounter_SM, and CheckTcmMessages_MM when CONFIG2 bit 5 is set (B559, B4F3, B4C2 add the MAP and knock signal checks).

## 93E4 SubLoopD
Sub-loop D of the round-robin scheduler, requested every 172 ms (at most one sub-loop per main-loop pass). [reviewed]

Calls ResetCOPTimer, Load05Into0167_SM, DrbOverrideTimeout_MM, IncrementBatteryVoltsOKCounter_MM.

## 93F1 SubLoopE
Sub-loop E of the round-robin scheduler, requested every 344 ms (at most one sub-loop per main-loop pass). [reviewed]

Calls ResetCOPTimer and CoilDwellDecay_SM.

## 93F8 TempSensorSubLoop_F
Sub-loop F of the round-robin scheduler, requested every 0.69 s (at most one sub-loop per main-loop pass). [reviewed]

Calls ResetCOPTimer, the coolant, charge and ambient temperature filters and checks, and fifteen status checks.

## 9429 SubLoopG
Sub-loop G of the round-robin scheduler, requested every 1.38 s (at most one sub-loop per main-loop pass). [reviewed]

Calls ResetCOPTimer, the purge on/off logic at $B290, two counters and the fuel level processing FilterFuelLevel_SM.

## 9439 SubLoopH
Sub-loop H of the round-robin scheduler, requested every 2.75 s (at most one sub-loop per main-loop pass). [reviewed]

Calls ResetCOPTimer, DecrementAdaptiveRetardFactor and four counters.

## 7B7A ScheduleIgnitionCoils
Sets the coil timers for the coming spark (phase 0). [reviewed]

The advance is limited to -20..+54 degrees and may be replaced in development mode. Slow engine ($71 bit 1, crank period above
LB822 or not yet below LB821 / LB823 for LB824 / LB825 events): nothing is timed here, the coils are switched directly at the crank
edges. Otherwise spark time = edge + period x (69 degrees - advance) / 180 degrees, dwell start = spark time - dwell, dwell = 3.0 ms +
CoilDwellTime x 16 us. $74 bit 0 selects the coil: 0 = PA3 (OC5, cylinders 1 and 4), 1 = PA5 (OC3, cylinders 2 and 3). The
other coil gets the start of its next dwell half a turn later. TOC compare values, pin actions in TCTL1 (1 = start, 0 = fire) and
CFORC for times that have already passed.

## 7AC8 CrankInterrupt_FallingEdge
Crank event phase 0, 69 degrees BTDC: start of a cylinder group. [reviewed]

- serves the watchdog above 5504 rpm, because the main loop is then too slow;
- cuts fuel at once at REVLMT6;
- advances the cylinder number (SyncFlags74 bits 0-1) and closes the measurement of the cam position;
- starts the A/D scan of AN0-AN3, measures the time of the last 180 degrees;
- spark = CalculatedSparkAdvance - min(KnockRetardSum_AllCyls, KnockRetardLimit), then the idle correction (HandleSparkScatter),
  and falls into ScheduleIgnitionCoils;
- at $7CE8: takes the MAP reading, looks for a MAP signal that does not move (MPDELT, MPDELA, MPRPML..MPRPMH, MPDAGL..MPDAGH)
  and continues with the injection timing at $7F35.

## 7DD3 CrankInterrupt_HandleCamSensorRisingEdgeA
Crank event phase 1, 49 degrees BTDC: corrects the spark time and starts injections. [reviewed]

Repeats the spark calculation with the time of the last 20 degrees (49 degrees - advance) x 8 / 256 of that time, so a change of speed
is followed (of eight times that time only the high byte enters, up to 12 % too short: finding 18), and handles the case that the compare time has passed or that the coil has to be switched directly. A 20 degree
time above 10.2 ms sets the direct mode. Without cam signal it also checks that the wide slot is where it should be.
The part from $7F35 on is common to phases 0, 1 and 2: the injection timing code (InjTimingCode) and CrankEventCounter are compared with the
table at $822D; the cylinder whose turn it is gets its pulse. $CD marks cylinders already served, $CE those served by the early
timing. With a fuel cut the skip pattern (LC549, LC554, LC55F) decides whether this cylinder is left out. The first pulses after a start go to
all cylinders (StartInjectionStep).

## 8275 CrankInterrupt_HandleCamSensorRisingEdgeB
Crank event phase 2, 29 degrees BTDC: last correction of the spark time, start-to-run decision, injections. [reviewed]

Same spark calculation as phase 1 with 29 degrees. Here too only the high byte of the period enters (finding 18). Then the marks in $CD of the cylinder that has finished are cleared (table $826D).
When the crank period falls below LBD72 while the engine counts as stopped ($71 bit 7), the engine is running from now on:
run time = 0, the idle feedback delay is loaded from LC582, and ARSUB2 is taken from the learned knock retard. A period above LBD73 sets
the stopped state again. Continues at $7F35 with the injections.

## 83E4 CrankInterrupt_CalculateFuel
Crank event phase 3, 9 degrees BTDC: speed, MAP, knock and the new pulse width; the longest part of the crank work. [reviewed]

In this order: start of the cam position measurement; A/D scan; direct switching of the coil in slow mode; knock window (TOC4 = edge +
2 x time of the last 60 degrees x TimeToAngleAdvanceConvFactor / 256); event counters; MAP mean of two samples, or the substitute
SimulateMapReadingFromTPSandRPM when the sensor failed or is out of range between 384 and 1472 rpm with a closed throttle; engine speed; the
misfire monitor (without effect in B4CC, because its flags are never set); tachometer pulse; coil current check ($0410 bit 1): a missing event adds 6 to the
dwell of that coil or, in slow mode, reports the coil; knock retard ($8936); filters of throttle, MAP and speed; the pulse
width ($8A95) and IncludeInjectorLatency.

## 8B4D IncludeInjectorLatency
Finishes the pulse width and starts the injections of phase 3. [reviewed]

pulse x FuelPressureFactor, development override, stored as InjectorPulsewidth (4 us per count, without dead time); the extra fuel for the
idle valve falls by AisEnrichmentDecayStep. Then the cylinders for this event are found from InjTimingCode and
CrankEventCounter ($822D), or, with timing code bit 7, for the early injection after a throttle change with the factor LBD9B over rpm.
Cylinders left out by the fuel cut pattern are removed from InjCylinderMask. The dead time InjectorLatencyPW x 4 is added
and the result written to $0430 (cylinder 4, mask bit 0), $0428 (2, bit 1), $0424 (1, bit 2), $042C (3, bit 3). The write
starts the pulse, the device ends it. With a pulse above 0.5 ms and ASD voltage present $0410 bit 2 is cleared for the
turn-off check.

## 8A95 CalculateInjectorPulsewidthForEngineRunning
Running fuel: base injector pulse width from MAP and RPM, then all multiplicative corrections. [reviewed]

Not called: execution falls into this code from the end of CrankInterrupt_CalculateFuel, so the
running pulse width is computed once per cylinder event, at the 9 degree BTDC slot, from factors
that the main loop prepares every 10.75 ms.

Speed-density calculation:
1. MAP is rescaled through MAPHI to the row coordinate of the 3D tables (MAPRescaledfor3D).
2. T = max(MAP - MAPMIN, 0) x DFPART; Temp5 = floor(T/2). The full T is saved on the stack.
3. PRTTBL (RPM x MAP, 3D) adds a correction to the half-product:
   base = min(65535, Temp5 + round(T x PRTTBL / 256)) -> BaseInjectorPulsewidthX.
4. The throttle-enrichment factor (part throttle / WOT blend, scaled by WOTMUL) is combined with
   BaseFuelModifier, then multiplied by SumOfFuelModifiers (temperature, barometric, charge-air,
   closed-loop and adaptive corrections) and by the base pulse width.
5. During knock or after an off-throttle event, extra enrichment is added from the total knock
   retard (KNNRCH, limited by MAXKNR).
Injector latency (BATOFF vs battery voltage) is added afterwards in IncludeInjectorLatency.

## 6F7F CalculateInjectorPulsewidthForStarting_MM
Cranking fuel, main loop, only while the engine is not running. [reviewed]

STRTFL(coolant)^2, with a closed throttle not colder than STRLMT and after a short stop with the heat-soak correction; x factor over rpm
(STFLID open, STFLOI closed throttle); x (1 - EPPMUL(events) x STFTMP(coolant)); x (1 - STFBAR(baro) x STFTM2(coolant)); x 4. No fuel with
the throttle more than UNLOAD above its closed value (clear flood). SFDCAY gives the rate at which this value turns into the running
fuel. Leaves the coolant temperature of the last pass in CoolantTempCopy1 for the closed-loop delay.

## 76A1 CalculateSumOfAllFuelModifiers_MM
Product of all slow fuel corrections, stored in SumOfFuelModifiers; factors are 1 + n/256 unless noted. [reviewed]

1. FuelTrimSum = long-term trim of the active cell + share of the learned cylinder trims that is still being faded out after a warm start (CylTrimRampA / B).
2. BaseFuelModifier = 1 + (CLDLDx / 64 + CURV3D / 128) x (0.5 + BAROCP / 256). CLDLDx: CLDLDP, closed throttle CLDLDI, over coolant and MAP; CURV3D over coolant (after
   the heat soak correction) and time since start; BAROCP = 128 changes nothing.
3. x altitude: BARENR(baro) x BARMAP(MAP) x BARRPM(rpm).
4. x charge temperature: AIRTMP(temperature) x AIRMAP(MAP) x AIRRPM(rpm).
5. x TransientLeanoutFactor / 256 while a closing throttle leans out; x rich idle request (Timer_RichIdle).
6. x FuelTrimSum / 2: not at full throttle ($65 bit 0), during throttle enrichment only when it enriches. x short-term trim / 2.
7. EGR open ($66 bit 0): minus PEFMUL(vacuum) x LC510(rpm), because exhaust gas takes the place of fresh air.
8. FuelPressureFactor = MAPFAC(vacuum), kept separately and applied to the pulse width later.

## 6D87 CalculatePartThrottleTransientFuel
Transient fuel for throttle, MAP and idle valve. [reviewed]

Rising MAP: (rise - MAPTRG, at most MAPMAX) x AESLOP(coolant); not with CONFIG bit 1 and a closed throttle. Opening throttle: (rise - POSTRG, at most
THRMAX) x POSSLP(coolant); both are added. The references MapPrevious and TpsAverageValue follow in the crank interrupt (rising) or here
every 8 passes (falling) with LC33D, LC348, LMAPTC, LOTIME, which sets the length of the enrichment.
Falling MAP: above LOTRPM, on the move, in gear (automatic), a fall beyond DECTRG or DTRG2 gives the lean-out factor DECEL(coolant); falling
throttle beyond LOTTRG or LOTRG2 the factor LOTTHR; the product goes to TransientLeanoutFactor and opens the loop, DCELTM holds it open.
When the idle valve has to open by at least POSTIG steps with a closed throttle: extra fuel = (AISPL2(coolant) x LC43A(steps) / 64 + AISPL2) x 16
counts of 4 us; it falls by AISNLC(coolant) per cylinder event. A closing valve changes nothing.

## 72F8 CalculatePartThrottleEnrichmentAndLatency_MM
Throttle enrichment, injector dead time and injection timing code. [reviewed]

Part throttle: MAP above RPMMAP(rpm) lets ThrottleEnrichmentRamp rise by one every PTENRP crank events up to LC090 (at once above LC08E rpm, else after LC08F
steps), below it falls every PTENRN events by PTENRD. The enrichment is the smaller of ramp and map PTEADJ(rpm, MAPPTE). Full throttle
($65 bit 0): WOTENR(rpm, MAPWOT), plus LC0BB after a long time at high rpm with a hot engine. The result in ThrottleEnrichmentFactor acts as
1 + n / 256; at full throttle the loop is opened and the short-term trim cleared.
InjectorLatencyPW = BATOFF(battery). The rest ($7459) selects InjTimingCode from coolant, idle state, rpm and MAP bands (LBD71-LBD9A).

## 704C ControlEngineCutout_MM
Decides whether fuel is cut: rev limit, speed limit, closed-throttle cut, deceleration cut, high MAP. [reviewed]

$69 bit 2 = fuel is cut, bit 3 = the reason is the deceleration cut on the move. While fuel flows the cut starts when
- the closed-throttle request ($6A bit 1, DecideToUseDecelFuelCut) stands and the engine speed is COMNRP above the target;
- MAP exceeds barometric pressure by MPSHFT for TRNTIM passes, or by MPSHFT + MPSHFA at once (reports $D51B);
- the speed reaches VariableRevLimit (never in B4CC) or the rev limit that applies: REVLMT2 with a failed MAP sensor and
  the throttle THRTHR above its closed value; REVLMT4 when MAP is above 3/4 of barometric pressure although the throttle
  reads closed, or with a failed throttle sensor below RVLSPD; REVLMT6 otherwise;
- the speed reaches SPDLMH and the engine speed SPDRPM;
- on the move ($66 bit 6): rpm, vehicle speed, coolant and run time above DFRPM2, DFS20M, DFSTMH, DFSTMRH, MAP not above
  DFSMPH, no sensor fault, and the A/C clutch open unless LC8F3 bit 5 is set.
Each has its own lower limit for the return of the fuel (DFRPM1 / DFRPMX over coolant and alternator load, DFS20L, DFSTML,
DFSMPL, REVLMT / REVLMT3 / REVLMT5, SPDLML, SPDRPM2). A deceleration cut also resets the short-term trim. With the engine
stopped the flags are cleared. The cylinders are masked in the crank interrupt (CylinderCutCounters, FuelReturnEvents).

## 8B38 HandleTransitionFromStartToRun
Blends cranking fuel into running fuel after the engine starts. [reviewed]

While the start flag (BitFlags71 bit 4) is set, the larger of the running pulse width and the
decaying start pulse width (InjectorPulsewidth_HB minus Factor_StartFuelDecayIntoRunFuel) is used.
When the decaying start pulse falls below the running value the flag is cleared and only running fuel
remains. Falls through into IncludeInjectorLatency.

## 689B DebugMode_InjectorOverride
Diagnostic override of the injector pulse width. [reviewed]

If calibration byte $D03E is non-zero and DebugRAM bit 2 is set (through the diagnostic link), the
computed pulse width is replaced by DebugTemp1 (a word, or a byte times 256 if bit 3 is set, then
halved). Normally the routine returns the value unchanged.

## 3997 DecideToUseDecelFuelCut
Closed-throttle fuel cut: decision with hysteresis. [reviewed]

Not with a throttle fault, not with an engaged gear (automatic), only after DCLMER run time and above DCLMCT. More than DCLRPH above the target speed sets the
request $6A bit 1; it stays until the difference is down to DCLRPL. With the A/C clutch on (and LC5D6 bit 3 clear) the clutch is opened first: LC57F is
loaded into AcClutchOnDelay and no request is made. While the request stands, and in the A/C case, $76 bit 4 restarts the filter of the idle control.
ControlEngineCutout_MM makes the cut.

## 7832 AllowForHeatSoakAfterStall
Raises the effective coolant temperature after a short stall (RUNTMP vs time stopped, limited by RUNLMT). [reviewed]

## 4C69 DetermineRampCellFromRPMandMAP
Selects the O2 ramp cell: 3 RPM bands x 3 MAP bands, or the idle cell. [reviewed]

Closed throttle (neither BitFlags66 bit 6 nor BitFlags65 bit 7 set) selects the idle entry. Otherwise
two RPM breakpoints and two MAP breakpoints stored in the ramp table give cells 0-8; the result is
the offset of the cell's (rich kick, lean kick) pair in PRIRMP or SECRMP.

## 4D8B AdaptiveMemory_DetermineWhichCellApplies_MM
Selects the adaptive memory cell for the current operating point. [reviewed]

- Closed throttle and RPM below target idle + IDLOFS (+ HYTRPM hysteresis when already in an idle
  cell): idle cell 12, or cell 13 when BitFlags_GearSwitches bit 3 is set (a second idle load state).
- Otherwise: six MAP bands separated by MP1..MP5 (hysteresis DLTMAP) times two RPM bands separated by
  R1 (hysteresis DLTRPM) give cells 0-11.
When the cell changes, BitFlags37 bit 7 is set so the controller restarts its averaging.

## A74B CalculateSparkAdvance_MM
Spark advance calculation (main loop). [reviewed]

Every fourth main-loop pass it counts down GearChangeHoldTimer. Then BitFlags65 bit 7 (throttle
open / off idle - the same flag that selects the idle O2 cell) chooses the path:
- **off idle:** a temperature/charge correction is built first: BASADV (coolant temperature x
  MAPMOD) plus BASMAP x BASRPM plus BASMAP x BASCHG (charge-air temperature), saturated to a signed
  byte in Temp0. LookupNormalAdvance then adds the main map value;
- **idle (closed throttle):** CalculateIdleAdvance.
Both paths end in STORE_SPARK_ADV, which stores CalculatedSparkAdvance.

## A7AC CalculateIdleAdvance
Spark with a closed throttle. [reviewed]

HOTMRP(rpm, MAP) + IDLIAT(intake air) x ILDMAP(MAP) + IDLADV(coolant), or IDLAD2 above IDLADR rpm or just after a gear change (until the trend
of the speed has passed MDRPMA / MDRPMB or the hold time is over). In closed loop with a trim between ADO2CH and ADO2CL a correction from ADO2C1 / ADO2C2: spark is
added while the mixture is taken lean. Every sum is limited to one signed byte. While coasting (LBC34 and the limits before it allow it) a
correction from the change of speed LBD40 / LBD4B. CalculateSparkAdvance_MM adds the rest of the idle valve step above LB9D2 coolant.

## A8C8 LookupNormalAdvance
Off-idle advance: main map, vacuum adder, adaptive retard and the retard functions. [reviewed]

1. MaxAdvanceLookup = WOTMRP(RPM, MAPWOT(MAP)).
2. Wide open throttle (BitFlags65 bit 0): advance = WOTMRP + Temp0.
   Part throttle: advance = HOTMRP + ADOTFN(off-throttle enrichment timer) + Temp0; when MAP is at
   or above the RPMMAP switch point, MaxAdvanceLookup is lowered if the unsigned comparison allows it. No separate reader enforces this variable as a final ignition ceiling.
3. ADVNGM adds advance from manifold vacuum relative to baro (when BitFlags66 bit 0 is set).
4. Adaptive retard: (ARRPM + ARMAP) scaled by AdaptiveRetardIndex -> AdaptiveRetardValue_A.
5. Falls into CheckForOtherRetardFactors: TPS retard (TPSRT1 without / TPSRT2 with adaptive retard,
   inside the MAPLMx / RPMRTx / TPSLMx windows), retard from vehicle speed (RETSPD) and the
   delta-RPM (surge) retard, then signed-byte saturation (CheckAndSetMinSparkAdvance). The actual scheduler clamp follows at $7B7A.
Each addition saturates to a signed byte ($7F / $80).

## ACD9 CalculateKnockRetard_MM
Knock: limit, threshold, return and learning (main loop). [reviewed]

KnockRetardLimit: 0 below KNKRPM; KNKLIM below KLMRPM with the throttle more than THRKNK open; otherwise RETMAX(MAP), with a sensor fault its last value.
KnockSensorThreshold = AverageKnockVolts + DLTKNK(rpm), at most $FF. Every INCSRT passes the sum loses one count (0.5 degrees); a crank
interrupt in between can be lost (docs/en/isr_races.md). Learning: above ARMINT coolant and ARMPIC MAP, retard above TOTKRT for ARTM5P steps
raises AdaptiveRetardIndex by ARINDX; it falls by ARSUBC every 256 passes (DecrementAdaptiveRetardFactor).

## 8926 CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT
Adds knock retard (crank phase 3). [reviewed]

Entry of the coil fault report; from $8936 on: if the knock average was not updated in this pass ($6F bit 2), MAP is above KNKMAP, rpm above
KNKRPM and the throttle open, the part of KnockVolts above KnockSensorThreshold gives a value from RTRDRT, multiplied by
INNBNK (no retard so far) or INNBSK. It is added to KnockRetardSum_AllCyls, at most to MAXRTD(MAP). One sum for all cylinders. It
is taken back in CalculateKnockRetard_MM.

## AD7F CalculateAverageKnockVolts_SM
Average of the knock signal in quiet running, the reference for the knock threshold. [reviewed]

Updated only below KNAMAP, between KNARPM and KNARPX, above KNACLT coolant, below KNAIAT intake air and after KNAERT run
time, with a steady throttle (both filtered values within KNATPS), without a gear change and without a MAP or throttle fault.
First-order filter with weight KNADFT, limited to KNAMIN..KNAMAX. In 5007033 the rpm and coolant windows are set out of reach,
so the start value KNADF2 stays.

## 56E7 CaculateChecksum
ROM self test: 8-bit sum of $1200-$B5FF and $B800-$FFFF must equal the byte at $B805. [reviewed]

The sum skips the $B600-$B7FF window of the internal EEPROM. $B805 is the last byte of the part
number in the calibration header, so the checksum is adjusted with a spare byte (usually $FF50)
whenever the calibration is modified. A mismatch is reported through ThrowNonCriticalError with the
fault descriptor at $D4F3 (code 53, internal controller failure). In 5269718 and 5007033 that descriptor is disabled
(flag bit 7 clear), so nothing is stored; the engine runs normally either way.

## 5FEF CountRamValuesFrom05to38
16-bit sum of RAM $0005-$0036 and $0100-$014D, used to validate RAM on a warm start. [reviewed]

## 48E7 HandleO2Processing_MM
O2 control: open or closed loop, switching of the sensor, steps of the short-term trim. [reviewed]

1. Open ($66 bit 4) below MAPDEC, while a lean-out or its delay runs, or during enrichment.
2. Entry ($65 bit 4 clear): coolant above CLTEMP, delay CLTIME expired, sensor above O2HIGH or below O2LOW (at once) or beyond O2TLMH / O2TLML for
   O2TIME. A signal that stays between O2MIDL and O2MIDH leads back to the waiting state.
3. The sensor counts as rich above LC44D, lean below LC44E; in between nothing changes. The monitors use their own limits.
4. Learning is allowed ($66 bit 2 clear) between MAPDEC and MAPLIM, below RPMLIM / RPMLM2, without enrichment, and only when the trim exceeds
   CALTHP (idle CALTHN) in the present direction.
5. At a change of the sensor the trim goes back by the first step PRIRMP of the ramp cell less the count of steps made; while it stays on one side
   ModifyO2FeedbackCountVar... adds SECRMP after the time given there. Limits O2LIMH / O2LIML.
FuelSystemStatus for the scan tool: 2 closed, 4 open by load or deceleration, 8 open by a fault.

## 4CA9 AdaptiveMemory_UpdateCellIfRequired
Learns the long-term fuel trim and publishes the cell in use as ValueFromAdaptiveMemory. [reviewed]

X points to the cell chosen by AdaptiveMemory_DetermineWhichCellApplies_MM. During the cylinder trim phase of purge the
cells CL1PTR..CL3PTR are replaced by the three injector trims $26-$28, and the short-term trim starts from zero.
Every AMUPDT (closed throttle AMUPDI) crank events, if learning is allowed ($66 bit 2 and $49E bit 4 clear) and the pulse
is longer than PWMIN, the cell moves by CELCHG in the direction of the short-term trim, limited to AMLIMH / AMLIML. The
countdown AdaptiveCellEventCounter is taken in one step with interrupts masked. The secondary air monitor can replace the
published value by the trim of cylinder 2.

## 32E1 CalculateTargetIdleSpeed_MM
Target idle speed. [reviewed]

First part: normal or high idle ($77 bit 7). High idle whenever one of these holds: intake air above LC5D1, A/C or power steering in use or only just switched off, low battery or
high alternator duty, ambient or coolant temperature outside the limits LC5DA-LC5E1, run time below LC5D3, baro below LC5E7, mileage below LC5E4. LC5E7 = $FF
in 16 of the 17 images, so they always use the high idle; only 5013113 has real limits (LC5E4 = $0131, LC5E7 = $E0).
Second part: AISPN or, with a gear engaged, AISCLD over coolant; in high idle at least LC5BB / LC5C6 over intake air and LC5E8 / LC5E9; requests of the
transmission controller LC5EA, LC5EB; plus TIMED2 over run time. Rolling idle ($66 bit 3): offset LC886 / LC887, falling by ISPDCY. IDLDEF with a coolant fault
or in basic timing, 384 rpm in the minimum air mode. The scan tool can set the target. Unit 1/8 rpm.

## 3514 ControlAIS_MM
Idle air control dispatcher: runs the AIS state in the low nibble of AISSubIndex. [reviewed]

Forces state 0 or 1 while the engine is not running (by RPM against BYTEc581) and state 15 on a
MAP sensor failure, then calls AISSubroutineTable[state]. The running states (4-6 and 12-14) are
chosen by SelectAisStateA/B. State list: docs/en/engine_control.md.

## 1563 AisDriveRoutine
Tail of Isr_TOC1_Periodic: one AIS stepper step and one frame on the SPI link to the I/O companion chip, then RTI. [reviewed]

Steps CurrentAisPosition one step towards DesiredNewAisPosition (not below BTVAIS battery volts,
not during CountdownTimerFromKeyOn), taking the phase command from the four bytes at $1200
($B1, $AA, $A3, $9C) and pacing with AisStepDelay. Without a step the command is $B8 (hold), or
$95 once after start. The command goes into LinkCommandByte. Then one frame is exchanged: a long
frame if LinkRequestFlags asks for one (bit 5 frame C, bit 7 CCD transmit, bit 6 register frame)
and no crank event is pending (TFLG1 IC1F), otherwise the 1-byte command frame. Every link byte
waits for $0400 bit 3 (ready) and is clocked by a pulse on $0402 bit 3. A header byte carries a
3-bit field in bits 3-5 and its complement in bits 0-2; the reply header is checked the same way.
Reply status (bits 0-2): 6 = sets BitFlags69 bit 1 (if battery volts are OK), 5 or 7 = sets
BitFlags69 bit 4. Errors go to LinkError. See docs/en/ccd_and_link.md.

## B1C7 ExhGasRecirc_MM
EGR solenoid control: enables EGR within RPM, MAP, coolant and time windows. [reviewed]

Checks the conditions with the EGR21-EGR27 calibration constants (RPM window, MAP window
depending on baro, minimum coolant temperature, time since start) and switches the EGR solenoid.
Setting the thresholds to $FD/$FE keeps EGR permanently off (as Mopar did in 5007033).

## 6AE7 EGR_CheckHiLoLimits
Checks A against the low/high limit pair at 0,X and 1,X; aborts the caller (PULX) if outside. [reviewed]

## 9C6A ControlPurgeSolenoid_MM
Canister purge duty: on/off times for the companion chip register frame $58. [reviewed]

Works out EvapPurgeDuty from the purge tables and writes LinkReg58Data / LinkReg58DataLo, the two
times sent to the companion chip with register header $58 (period $C3, or $62 when BitFlagsE3 bit 1
is set). OutputBits2 bit 7 (DRB override target 1) forces fixed values. Not called in B4CC; B559,
B4F3 and B4C2 call it from MainSubLoop. In B4CC the two times keep their reset value. The separate
on/off logic at $B290 (OutputDriverBits bit 5, coolant / MAP / rpm windows $CAB6-$CAC5) runs in every
code base; which of the two switches the purge solenoid at pin 16 is not confirmed.

## 9F68 DetermineIndividualInjectorTrims_MM
Checks the learned fuel trims of cylinders 2, 1 and 3 against the long-term trim. [reviewed]

A trim that is larger than its memory cell (CLnPTR) by CLnLMT sets a bit in CylTrimFlags (bits 5, 4, 3); CLnINC is the hysteresis. The bits stop the EVAP monitor and
start the settling after a warm start. Not called in B4CC; B559, B4F3 and B4C2 call it from MainSubLoop.

## A677 ControlPTU_MM
Lock-up clutch of the torque converter, automatic without transmission controller (CONFIG bit 5, CONFIG2 bit 5 clear).
OutputBits2 bit 5 set = open. [reviewed]

Opens at once with a closed throttle, below PTUMTP coolant, without an engaged gear, when MAP rises by PTUMP3 within the
sample time (mask PTUCNI) below PTUMSP, or when MAP falls by the limit at $CAE6 (after a throttle opening of at least PTUDTP) or
$CAE7. Closes when the throttle lies between two curves over vehicle speed: upper limit $CB08, lower limit $CB1B while open, $CAEA
and $CAFD while locked (hysteresis), and after the wait PTUCNH / PTUCNL (above / below PTUMSP).

## 29EB ControlFan_MM
Runs the radiator fan state machine. [reviewed]

FanState ($1FB): bits 0-3 state, bit 4 engine running or cooling after a stop. With the engine stopped the state is
restarted at 1 when it was above; Timer_RadSteamingCountdown keeps bit 4 off while hot coolant is cooled down after the stop.
The state routine comes from the table at $2A25 (32 entries). Does nothing during the actuator tests 8 and $14. The states
wait until idle control has made the load step for the relay (AisLoadFlagsRequested / Applied bits 6 and 7).

## 250E ControlAirConditioning_MM
Runs the A/C clutch state machine. [reviewed]

AcState ($1FC): bits 0-3 state, table at $2420. If the engine is stopped or $6E bit 2 (A/C present) is clear, the clutch is
opened and the state set to 2 (minimum off time). Does nothing during the actuator tests 9 and $14. States: 0/4 wait until
the idle load step is gone, 1 open, 2 minimum off time, 3/7 off and waiting for a reason to switch on, 5/6 cut-out at open
throttle, $A/$B on.

## 1A1F ControlAsdRelay_MM
ASD and fuel pump relays (OutputDriverBits bits 2 and 4, switched together). [reviewed]

Also serves the DRB ATM tests $18 and $0A first. The relays are on while cam pulses arrive (the
half-period counter below a limit of 8, or 23 / 5 depending on battery voltage and state), the key-on
or running time is below $2D ($5B with coolant below $8F = 15 °C, the fuel pump prime) and
CrankActivityTimer is at most $D2. Sets BitFlags67 bit 7 once the engine has run for a while.

## 131E ControlAlternator
Alternator regulator, called from the 1.9 ms tick; also samples MAP for the scan tool. [reviewed]

Regulation starts above 672 rpm and stops below 448 rpm. The battery is read again at every call; the difference to TargetBatteryVolts
(1/16 V) gives the duty through the bits of Timer_AlternatorDutyCycle: 3 or more below the target = always on, 2 = 7/8, 1 = 3/4,
equal = on every second call, 1 above = 1/4, 2 above = 1/8, 3 or more = off. Below 65 counts (about 4 V) the field is only
switched on in a quarter of the main loop passes. BTVHYS catches a sudden drop of the reading while switching off.
The field output is $0400 bit 2 with a strobe on $0402 bit 2. Every 128 calls AlternatorDutyFiltered and AlternatorLoadFiltered
are updated. The second half ($1402) converts AN0, stores ObdMapValue, keeps the smallest and largest MAP between two events
(MAPTemp_A, MAPTemp_B) and continues with the ISO 9141 and DRB output handlers.

## FA9D Lookup4ByteTable
2D table lookup with linear interpolation ("point-slope" format). [reviewed]

Input: A = x, X = table. Table: count n, then n-1 records (x_i, y_i, slope_hi, slope_lo) and a final
(x_n, y_n). Returns y_0 for x <= x_0; otherwise finds the segment with x_i <= x < x_(i+1) and
returns y_i + (x - x_i) x slope / 256 in A (and B). Slope is a 16-bit value in 1/256 units.

## FBF2 Lookup5ByteTable
Curve with 16-bit results: records of 5 bytes (x, y high, y low, slope high, slope low). [reviewed]

In: A = x, X = first record. Below the first x its y is returned, else D = y + (A - x) x slope / 256. There is no count, so the
last x of a table must be $FF. Second entry Lookup5ByteTable_Enter.

## B3CA Lookup3DTableRoutine
3D table lookup with bilinear interpolation, variant with the column axis stored in the table. [reviewed]

Picks InterpSigned or InterpUnsigned from the table's sign byte (+2), searches B along the axis bytes
that follow the header, interpolates between the two columns and then along the rows by A. Used by
the cold-load fuel tables (CLDLDP/CLDLDI with CoolantTemp in B) and one spark table.

## B437 Lookup3DTableRoutine_2
3D table lookup with bilinear interpolation. [reviewed]

Input: A = row coordinate (0-255, e.g. MAPRescaledfor3D), B = column coordinate (0-255, e.g.
RPMRescaledfor3D), X = table. Table header: rows, cols, sign flag ($00 unsigned, $80/$FF signed),
then rows x cols bytes. The coordinates are spread over (rows-1) and (cols-1) intervals; the four
neighbouring cells are interpolated with InterpSigned or InterpUnsigned. Result in A.

## B4A8 InterpSigned
Interpolation step for signed cells: A = cell + (difference x fraction / 256). [reviewed]

On entry X points at the first cell, A holds the difference to the next cell and B the fraction
(0-255). The sign of the difference comes from the preceding compare (N xor V); the product is
rounded.

## B4AC InterpUnsigned
Interpolation step for unsigned cells: A = cell + (difference x fraction / 256). [reviewed]

Same as InterpSigned, with the sign of the difference taken from the carry of the preceding
subtraction.

## B4BB RescaleEngineRPM_MM
Converts engine RPM to the 3D-table column coordinate RPMRescaledfor3D. [reviewed]

Rounds EngineRpm to 32 rpm per count (EngineRpm_HB plus the carry of the low byte) and passes it
through the RPMSCL curve. The last routine of code part 1 in B4CC: the 307 bytes after it, up to
$B5FF, are $FF.

## FACF ScaleYbyA
Y = Y x A / 256, rounded (16 x 8 bit fractional multiply). [reviewed]

## FC0E ScaleYbyD_resultD
D = Y x D / 256 (16 x 16 bit fractional multiply), saturating at $FFFF. [reviewed]

Used to chain the 16-bit fuel factors.

## FADF ScaleXbyB_addingA_intoD
D = W x B / 256 where W is the 16-bit word at X; with A non-zero, D = W + W x B / 256 instead. [reviewed]

The sum saturates at $FFFF. Used to apply fuel modifiers as a fraction or as an added fraction.

## FBD5 ResetCOPTimer
Kicks both watchdogs. [reviewed]

Pulls IODev_SwitchesAndWatchdog bit 4 low for a short delay (the external heartbeat), writes $55, $AA to COPRST
(the 68HC11 COP) and sets bit 4 again. Every sub-loop starts with it.

## E229 A2DAndStoreBatteryVolts_MM
Battery voltage A/D. [reviewed]

Starts a multi-channel conversion of AN0-AN3 (ADCTL = $10), waits about 14 loops and stores ADR2
(AN1) in BatteryVolts and ADR3 (AN2) in the byte after it. Interrupts are off meanwhile.

## E8DF ConvertMAPVoltsToValue
MAP transfer function: A = (A x $F4 + $15DC) / 256, saturating at $FF. [reviewed]

That is MAP value = 0.953 x MAP volts count + 21.9. Used for MapValue and for the baro reading.

## 8F58 StoreMAPVoltsAndCalcMAPValue
Start-up: puts the first MAP reading into all MAP variables and sets the barometric pressure. [reviewed]

A = A/D value. BaroPressure takes the present MAP if it was zero (cold RAM), otherwise the default BARDFT. Then it starts the
A/D scan of AN4-AN7, sets SCI to 7812.5 baud and chooses the pull-up ranges of the two temperature sensors from their first
reading (below $40: hot range).

## E85D HandleBaroReadRequirement_MM
Barometric pressure: key-on reading and slow tracking while running. [reviewed]

With the engine not running and no key-on reading yet (BitFlags67 bit 6 clear) it waits for
MinTimerBaroRead_C, checks that the MAP voltage is steady (MAPOffsetForBaroRead, MAPTemp_A/B),
converts it and stores it through SaveBaroPressure, then sets BitFlags67 bit 6. While running it
steps BaroPressure by one count: up when MapValue + BARCMP(rpm) is above it (after MinTimerBaroRead_A),
down when it is not and the throttle is at least MaxTPSForBaroRead above MINTHR (after
MinTimerBaroRead_B). Timer_BaroReadInterval paces the steps.

## E4F7 CheckThrottleRoutine_MM
Throttle: sensor check, relative opening, full throttle, learning of the closed value. [reviewed]

1. A reading below THRLOW or from THRHIG on is a fault ($D5B3, $D5BB). With a stored fault MINTHR is $33 and the throttle is
   taken as closed or, when MAP is within MPTHR of barometric pressure, as fully open.
2. TPSOverMINTHR = TpsVolts - MINTHR. Full throttle ($65 bit 0) from MINTHR + DLTPRP(rpm) on, at most 4.1 V; it ends TPSOFS below.
3. Learning: at a start below 928 rpm MINTHR goes up by MININC if the reading is far enough above; a reading below MINTHR for
   CTMNTI passes takes it down by one, with a pause of MAXCNT; with the brake on, rpm above RPMTHR and MAP below MAPTHR (coasting) it goes
   up by one per closing, at most to MTHRMX.
4. $65 bit 7 = throttle open: set above MINTHR + MTHRCL, cleared below MINTHR + MTHROP. Opening sets the MAP reference OCTAE lower
   so that transient fuel starts at once; closing loads the idle feedback delay (DLYTIM, LC57C or DLYTM3 by vehicle speed and rpm).

## FC69 CalculateVariableRevLimit_MM
Variable rev limit. [reviewed]

Not called in B4CC (VariableRevLimit keeps $FF from reset); B559, B4F3 and B4C2 call it from MainSubLoop. With a failed throttle
sensor the limit is on at once, with a failed MAP sensor it follows the throttle curve $CDCF. Otherwise, above VarRevLimitRPMRef,
the MAP expected for rpm and throttle (map $CE21 with corrections for coolant, alternator duty, A/C and power steering) is compared with the
real MAP. If the real MAP stays above it for $CE76 passes, $36 bit 7 is set and the limit follows the throttle curve $CDCF: more air than
the throttle position explains, for example a throttle that sticks. MAP above VarRevLimitBaroFactor x barometric pressure with
a closed throttle limits to REVLMT4.

## 552D ActuatorTestMode_MM
Runs the DRB actuator test selected by ATMOffset (set by DRB command $13). [reviewed]

Called every main loop. Loads A = OutputDriverBits and B = OutputBits2, then jumps through
ATMFunctionTable with test number n using entry n-1 (the table base is loaded as $4EB9). Each test
toggles one output with Counter_MainLoop as the clock, so the output pulses at a few hertz. The test
ends when KeyOnOrEngineRunningTime reaches $99. Test numbers and outputs: docs/en/diagnostics.md.

## 4FDB DRBIISerialCommunications_MM
Receives DRB / SCI command bytes (7812.5 baud, BAUD = $22) and echoes each byte back. [reviewed]

A command byte $10-$25 is stored in DRBPointer1; DRBSerialToggles (indexed by command - $13) says
whether one or two parameter bytes follow (bit 5 / bits 4-5), which are stored in DRBPointer2 and
DRBPointer3. DRBIIOuput_MM then runs the handler. The routine also runs the alternate serial and
byte-mode download handlers first, and does nothing while a high-speed or download mode is active
(DRBSerialMode bits 6-7).

## 542C EraseErrorCodes
Clears the fault memory: the eight list places, the fault flags $58-$5A, the key-on counters, freeze frame, trip and warm-up
counters, results of the O2 tests and the bitmap $0135-$0148. [reviewed]

## 5A29 SendOutputDriverByte
Sends the relay/solenoid command byte to the SPI output driver and reads back its status. [reviewed]

Pulls $0403 bit 2 (chip select) low, writes OutputDriverBits to SPDR, waits for the transfer, releases the
chip select and stores the returned byte in OutputDriverStatus (the driver's fault status). OutputDriverBits bits:
0 A/C clutch relay, 3 radiator fan relay, 5 purge solenoid, 6-7 speed control solenoids (see
docs/en/io_map.md).

## 5B0A ThrowNonCriticalError
Reports a failed test for the fault descriptor at 0,Y; stores the fault when it has matured. [reviewed]

Descriptor (8 bytes at $D4E3 + index*8): index, maturing count, flash code, flags, bit mask, bitmap
offset, OBD-II code (BCD). Flags: bit7 enabled (when clear the routine returns at once with carry
clear), bit6 emission related, bit5 lamp request ($0070 bit7), bit4 always count, bit3 store at
once, bits 0-2 freeze frame priority. Faults that need maturing use one of two slots at $0054/$0055
with counters at $0056/$0057. A stored fault sets its bit at $0135 + offset, enters the list of the
last eight faults at $001B-$0022 and, if emission related, increments ObdDtcCount on first setting
and captures a freeze frame (CaptureFreezeFrame). Returns carry set when the fault was stored. See
docs/en/fault_codes.md.

## 5061 DRBIIOuput_MM
Dispatches the received DRB command: handler = DRBFunctionTable[command - $10]. [reviewed]

Waits until all parameter bytes have arrived (DRBSerialMode bits 4-5 clear). The command list is in
docs/en/diagnostics.md.

## EC86 CaptureFreezeFrame
Stores an OBD-II freeze frame for fault A at $011E-$0126 if its priority B is higher than the stored one. [reviewed]

Saves the fault index, $043B, MaxRPMxMaxMAPFraction (load), CoolantTempUnfiltered, the O2 feedback
counter (short-term trim), ValueFromAdaptiveMemory (long-term trim), $0219, EngineRpm_HB and
VehicleSpeed_HB. The priority is kept in FreezeFrame_Priority. EraseErorrCodes clears the frame.

## 9449 MonitorO2HeaterUp
OBD-II monitor, upstream O2 heater (P0135): only switches the monitor off. [reviewed]

While the check-engine lamp is on ($011A bit 7) and one of the faults $0142.6, $013B.6 or $013A.0 is stored, the enable bit of ObdMonStatus_O2HeaterUp is cleared. The test itself is
KeyOffO2HeaterTest. Status byte $0113: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## 945E MonitorO2HeaterDown
OBD-II monitor, downstream O2 heater (P0141): only switches the monitor off. [reviewed]

As MonitorO2HeaterUp, faults $0141.0 and $0143.6. Status byte $0114: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## 9881 MonitorO2Response
OBD-II monitor, upstream O2 response (P0133): counts how lively the sensor is while the car idles in gear. [reviewed]

Conditions, in this order: gear engaged (automatic); once per trip a speed of LCCAD for LCCAE samples; adaptive cell LCCB4 and not decelerating; wait O2RespSpeedTimer; run time LCCAB, coolant
LCCAC; no conflicting monitor; idle-up unchanged, otherwise wait LCCB3; long-term trim of the cell between LCCB0 and LCCAF; A/C clutch unchanged, otherwise wait LCCC9; no A/C request
(LCCA9 bit 7 drops this); closed loop; purge off; rpm LCCB2 to LCCB1. If one is lost the block is thrown away and the trim put back (LCCC6-LCCC8).

Every 64th pass: a voltage change of LCCC1 or more since the last pass counts as a step, a change of side as a switch. Only full blocks of LCCC0 samples count. **Passed** with LCCC2 steps or LCCC4
switches in all, if at least $1E samples ran and the voltage once exceeded LCCAA. **Failed** when LCCC5 is reached first, or when LCCAA was never exceeded. The test uses its own switching points
and ramps (LCCB6-LCCBF). Results for service $05: ObdO2Test1Result, ObdO2Test2Result (time / 4). Status byte $010E: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## 2F58 MonitorSecondaryAir
OBD-II monitor, secondary air (P0411): state machine SecAirTestState, table at $2F3A. [reviewed]

Off with CONFIG2 bit 7, which 16 images set, or without LCCF0 bit 0, which is clear in all 17: the test never runs and its constants are 0. After the start (states 0-5): while the pump runs the downstream
sensor must stay lean (at most LCCD3) for LCCDD, and after the pump has stopped it must rise above LCCD3 within the same time: passed. Otherwise the second test in closed loop (states 6-14): the short-term
trim is held at its value minus LCCDF until the downstream sensor stays rich (above LCCD2) for LCCDB; if it does not, steps with the O2 ramps LCCE0 / LCCE4, at most LCCEF. Then the pump output is switched on, and the
sensor must fall below LCCD3 within LCCD9: passed. LCCF2 failed tries make a failed test, LCCF3 of these the fault. The loss of a condition (SecAirTest_CheckConditions: closed loop, slow, warm, no gear, pump
off, catalyst warm) goes back to state 6. Status byte $0112: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## A118 MonitorEvapPurgeFlow
OBD-II monitor, purge flow (P0441): opens the purge valve at idle and looks for a reaction. [reviewed]

A cylinder trim above its limit (CylTrimFlags bits 3-5) ends the test as passed. Otherwise at idle in cell LCD39, after both trim phases of this cell (purge off, purge on), without power steering, no return to high
idle: alternator duty within LCD41 and battery within LCD40 of the start, no load step pending. After LCD3A and a mean value of trim and speed over LCD30 (both x 2.75 s, filter LCD2F) the duty EvapPurgeDuty rises by LCD31 every 4th pass.
**Passed** when the idle valve has closed by more than LCD32 steps, or the trim fell by more than LCD33, or the speed by more than LCD34. **Failed** when the duty reaches LCD35; LCD49 of these (EvapFailCount)
make a failed test. Status byte $0116: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## 428A MonitorCatalyst
OBD-II monitor, catalyst (P0422): compares the switches of the downstream sensor with those of the upstream one. [reviewed]

Conditions: coolant once above LCB61; CatWarmupEstimate above LCB71 (released below LCB73): it rises by LCB70 every 2.75 s with open throttle above LCB6E, else falls by LCB72, limit LCB6F; no conflicting
monitor; MAP and rpm in the window LCB64, once started LCB68; closed loop. From failure LCB83 on it uses O2 ramps of its own (LCB86, LCB8A). The secondary air output is set, wait LCB6C, count for LCB74.

ratio = downstream / upstream switches x 256. Above LCB76[number of failures, at most 2]: failed measurement; LE01E of these in a row make a failed test, LCB82 failed tests the fault. Below: passed; while the lamp is
on for this fault, the ratio must also be below LCB7C[CatPassTrips], otherwise it is measured again. Status byte $0111: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## 6A22 MonitorEgrFlow
OBD-II monitor, EGR flow (P0401): switches EGR off while driving and looks at the short-term trim. [reviewed]

Conditions: run time LCB44, coolant LCB5E, speed LCB5F (once started LCB60), closed loop, no conflicting monitor, EGR not switched by its own control ($DD bit 4), vacuum LCB45, no DRB test of the solenoid.
Phase 1, EGR on: MAP, throttle and rpm in LCB46-LCB4B, trim below LCB4E, LCB4C samples, mean value EGR_Temp_1 (filter LCB4F). Phase 2, status bit 2 makes ExhGasRecirc_MM close the valve: windows LCB50-LCB55, mean
value EGR_Temp_2. With flow the mixture gets leaner without the gas, so the trim rises. **Passed** when the difference lies between LCB59 and LCB5A at sample LCB56, otherwise a failed try; LCB5B tries
make a failed test. Leaving a window (EGR_CheckHiLoLimits drops the return address) starts from the beginning. Status byte $0115: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## A337 MonitorFuelSystemRich
OBD-II monitor, fuel system too rich (P0172). [reviewed]

FuelSysTrimSum = (1 + short-term trim / 512) x (1 + long-term trim / 512). Below 2 x LCCFA(coolant) counts as rich, once counted with the hysteresis LCD29. After LCD2A passes the short-term trim is set to 0 and the
test phase starts (status bit 2): the sum of the short-term trim and the largest of cell and cylinder trims is compared with LCD09(coolant). LCD2C passes below it: failed; otherwise the phase ends after LCD2B without a result. This separates a rich
mixture from purge vapour. Each result is followed by the pause LCD2D. Healing: with a stored failure, $1D passes under similar conditions (rpm, MAP, warm-up as in record $012D) count one good trip. Status byte $0117: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## A55F MonitorFuelSystemLean
OBD-II monitor, fuel system too lean (P0171). [reviewed]

FuelSysTrimSum as in the rich monitor; above 2 x LCD18(coolant) counts as lean, once counted with the hysteresis LCD27. LCD28 passes: failed, no second phase. Never sets "passed" except by healing under similar
conditions. Status byte $0118: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## AE3F MonitorMisfire
OBD-II monitor, misfire (P0300-P0304): evaluates the blocks of 100 crank events that the crank interrupt counts. [reviewed]

More than LCBD2 misfires in 100 events damages the catalyst: status bits 6, 3 and 0, ObdStatusFlags bit 4 (lamp blinks), report at once. More than LCBD3 in 5 blocks raises the emissions: bits 6 and 3, bit 0 only if
the monitor was pending. The cylinders are kept in the high nibbles of MisfireCylBits / MisfireCylConfirmed. A cold start below LCBE0 blocks the counting until the coolant has risen by LCBDF. Healing: with a stored
failure ($012B bit 7) the blocks under similar conditions are counted separately; 5 clean blocks count one good trip in MisfireCondCount, up to $7F. Status byte $0119: bit 7 enabled, 6 completed on this trip, 5 confirmed, 4 pending from an earlier trip, 3 failed, 2 test running, 0 fault to report. Called only by
ObdMonitorScheduler, which nothing calls in B4CC; B559, B4F3 and B4C2 run it.

## E9C5 ObdMonitorScheduler
Runs the ten OBD-II monitors from the table at $E939. Called from MainSubLoop in B559, B4F3 and B4C2; not called in B4CC. [reviewed]

Table: 10 records of 14 bytes from $E939 to $E9C4: +0 monitor routine, +2 status byte in RAM
($010E-$0119), +4 pointer to a scheduling mask ($E931-$E937, tested against Counter_MainLoop), +6
fault descriptor, +8/+10/+12 calibration pointers of three enable conditions (evaluated by
CalculateSomething; the results go to ObdStatusFlags bits 0-1). A monitor runs when its status
byte has bit 7 set and the mask allows this pass; when it sets bit 6 the scheduler sets bit 1 and
calls LEABA. After the loop it runs LED24, LEDAD, LEDD0, LEED3, LEE14 and LEFD1. No JSR, JMP or
pointer anywhere in the B4CC ROM reaches $E9C5, so in 5269718 and 5007033 the whole monitor set is
dormant even though ObdMonitorInit prepares the status bytes. The factory B559 code calls it on every
main-loop pass.

## E8EA ObdMonitorInit
Prepares the status bytes of the ten OBD-II monitors (table at $E939). [reviewed]

For each record: clears bit 2 of the status byte, clears bits 0, 3 and 6 (the two heater monitors
keep them if bit 6 is set) and sets bit 7 when the monitor's fault descriptor is enabled. Then it
clears ObdStatusFlags bits 0-6 and bit 7 of $0130 and $012C. Called from
StoreMAPVoltsAndCalcMAPValue.

## 3593 AisState_Unused
Unused idle valve states: go back to state 0. [reviewed]

## 359A AisState0_EngineStopped
Idle valve, state 0: engine stopped. Position LC580 + CALPOS with altitude correction; goes to state 1 when the engine runs or
turns faster than LC581. [reviewed]

## 35AD AisState1_Cranking
Idle valve, state 1: cranking. Position AISTRT(coolant) + CALPOS with altitude correction, at most AISHLM. When the engine
runs and the valve has arrived, SelectAisStateA chooses the running state. [reviewed]

## 35FE AisState4_ThrottleOpen
Idle valve, state 4: throttle open, a load step has been made and its delay is running. [reviewed]

Sets the delay LC83D for the next closing, takes over the gear flag at once, clears the power steering step and lets the fan and A/C flags follow
after AisLoadDelay_FanAc. Position from CalculateAisOpenThrottlePosition. Ends in SelectAisStateA, or SelectAisStateB while requested and applied load
flags differ.

## 3864 AisState5_ClosedThrottle
Idle valve, state 5: throttle closed, a load step has been made and its delay is running. [reviewed]

Calls the fuel cut decision, both MAP references, the counter for the A/C step and IdleAirLearning_ClosedThrottle; lets the applied load flags follow the
requested ones after their delays; then gear step, AisZeroPositionGuard and UpdateIdleRpmDelta, which contains the actual speed control.

## 3EB1 AisState6_SpeedControl
Idle valve, state 6: throttle closed while driving, delay of a load step running. [reviewed]

The valve follows a manifold pressure instead of a speed: CalculateDecelMapReference gives the wanted MAP, AdjustAisToDecelMapReference moves the valve towards it. Used
above MPHREF and during speed control (SelectAisStateA). Load flags as in state 5.

## 367D AisState12_ThrottleOpen
Idle valve, state 12: throttle open, the normal state. [reviewed]

Tries the eight load step records at $37DE in turn (fan A, B, both, A/C on; A/C off; fan off, one stage down) with AdjustAISPosition_A / _B; the first that
matches is made. A cut-out of the A/C at open throttle (states 5 and 6) removes its step without delay.

## 38CE AisState13_ClosedThrottle
Idle valve, state 13: throttle closed, the normal state: idle speed control. [reviewed]

Like state 5, but tries the ten load step records at $3DA9..$3E03 (power steering, fan, A/C; on and off) and the two gear records at $3E0D / $3E17. The power steering
step is only given below LC77C rpm.

## 3F16 AisState14_SpeedControl
Idle valve, state 14: throttle closed while driving, the normal state. Like state 6, and tries the load step records at
$3DA9..$3E03. [reviewed]

## 35EB AisState15_MapLimpIn
Idle valve, state 15: MAP sensor failed. Fixed position of 32 steps, no load steps, until the sensor is good again. [reviewed]

## 4192 SelectAisStateA
Picks the running AIS state from the set 12-14 and stores it in the low nibble of AISSubIndex. [reviewed]

12 when BitFlags68 bit 5 is set, 14 when speed control is active (BitFlags66 bit 6), 13 with the
throttle closed (BitFlags65 bit 7 clear). With the throttle open: 13 if SwitchInputs bit 6 is set
and RPM is above TABLEc681(TPS), otherwise 12.

## 41C4 SelectAisStateB
Same as SelectAisStateA, but picks from the set 4-6. [reviewed]

The running state routines call A when AisLoadFlagsRequested equals AisLoadFlagsApplied and B when they
differ.

## 41F6 AdjustAISPosition_A
Applies one AIS load-step record (X): adds the step returned by the record's getter. [reviewed]

Record (10 bytes, eight of them at $37DE-$382D): +0 value that A must match, +1 mask of
AisLoadFlagsRequested|B bits that block the step, +2 mask of bits that must already be set, +3 bits to
set in AisLoadFlagsRequested, +4 getter routine (returns the step in A, $382E-$3863), +6 calibration byte
added to the scaled position, +8 RAM result (always $01C8). The step is added to
DesiredNewAisPosition, limited by AISHLM. Returns carry set when the record applied.

## 4241 AdjustAISPosition_B
Same as AdjustAISPosition_A but removes the step and clears the +3 bits in AisLoadFlagsRequested. [reviewed]

## 3F15 Dead_3F15
Lone RTS just before AisState14_SpeedControl; nothing references it (dead). [reviewed]

## 5B01 Dead_5B01
Short delay loop (Y = 7); nothing references it (dead). [reviewed]

## 68BD Dead_68BD
Lone RTS; nothing references it (dead). [reviewed]

## FBC6 Dead_FBC6
JMP back into the serial wait loop; nothing references it (dead). [reviewed]

## 1788 CCDBusComs
Sends the prepared CCD message (CcdTxHeader, CcdTxId, CcdTxData1/2) to the link chip and reads the received CCD message back. [reviewed]

5-byte frame: header ($D0 = transmit, $D8 = nothing to send, with the low 3 bits of
LinkCommandByte), ID, two data bytes, complement of the sum. The reply (LinkReplyHeader, CcdRxId,
CcdRxData1, CcdRxData2, checksum) is checked; bits 6-7 of the reply header go to LinkStatusFlags
bits 2-3 and LinkStatusFlags bit 7 is set (a message was received).

## 187F LinkSendRegisterFrame
Writes a 16-bit register of the link chip and reads one back: header LinkRegAddress ($48, $50 or $58), data LinkRegDataOut. [reviewed]

4-byte frame (header, two data bytes, complement of the sum). The reply goes to LinkRegDataIn.
Sets LinkStatusFlags bit 6, which LinkRegisterUpdate then processes. Also clears LinkRequestFlags
bit 2 unless one of the O2 heater monitors is active.

## 16B7 LinkSendFrameC
Third long frame type: header LinkFrameCHeader, data LinkFrameCData1/2; reply into LinkFrameCReply1/2. [reviewed]

Requested by LinkRequestFlags bit 5 (set in LinkSendInitFrame). Purpose not decoded.

## 1961 LinkError
Error exit of the link exchange: flushes the SPI, raises PD5 and counts LinkRetryCount down. [reviewed]

After ten failed exchanges in a row it pulses $0409 bit 3 low, which most likely resets the link
chip, and clears $00F2 and LinkFrameCHeader.

## 58A1 LinkRegisterUpdate
Processes the reply of a register frame and prepares the next one. [reviewed]

The reply is decoded against LinkRegLastAddress (the header of the frame before, the chip answers
one frame late): $48 gives the switch input byte (SwitchInputs), $50 a 16-bit input word
(LinkInputWordHi/Lo). Then the header cycles $50 (data OutputBits2/$00EF), $58 ($0176/$0177) and
$48 ($00EC, 0), and LinkRequestFlags bit 6 is set. Original name
ErrorCodeProcessingSomething_MM.

## 45D2 PrepareCCDDataForXmit_MM_1
Builds the next CCD message from the 128-slot schedule CCDDataStream_1 (index CcdTxSlot). [reviewed]

The first message after start is $E0 with zero data. Each slot routine stores header and ID in
CcdTxHeader/CcdTxId and returns the two data bytes in D. Sets LinkRequestFlags bit 7 so the next
TOC1 tick sends the frame. Message list: docs/en/ccd_and_link.md.

## 4602 PrepareCCDDataForXmit_MM_2
Handles a received CCD message: calls CCDDataStream_2[CcdRxId & $0F]. [reviewed]

Handlers exist for low nibbles 1 (CcdRx1_TheftAlarm), 4 (CcdRx4_TcmLoad) and 8 (CcdRx8_TcmGear). Afterwards, if the
theft alarm is not disabled (CONFIG bit 2), it runs CCD_HandleAlarm.

## 4703 CcdRx1_TheftAlarm
Received CCD message with ID low nibble 1: sets CCDFlags5 bit 6 (and CCDFlags4 bit 4 unless CCDFlags6 bit 7). Used by the theft alarm logic. [reviewed]

## 4710 CcdRx4_TcmLoad
Received CCD message with ID low nibble 4: stores data byte 1 in TcmLoadByte and restarts the CCD time-out (TcmMessageTimeout). [reviewed]

CheckTcmMessages_MM counts TcmMessageTimeout up; at $75 it reports code 66 (no CCD messages).

## 4728 CcdRx8_TcmGear
Received CCD message with ID low nibble 8: stores data byte 1 in TcmGearByte. [reviewed]

## 4629 CCD_HandleAlarm
Theft alarm over CCD: allows or blocks the fuel. Not run with CONFIG bit 2, which is set in all 17 images. [reviewed]

EEPROM4 ($B612): bit 0 = alarm still being learned, bit 1 = messages were missing, bits 2-6 = number of starts with a message. CCDFlags5: bit 6 message received, 7 fuel allowed, 4 decided for this start, 5 fuel blocked.
CCDFlags6: time without a message, 43 ms per count.

- A message allows the fuel, removes a block and clears EEPROM bit 1. If none comes for 4.9 s ($71) while the fuel is allowed, bit 1 is set.
- First decision with the engine running. Bit 0 set (new controller): never blocks; every start with a message counts, on the 19th bit 0 is cleared and the controller expects the alarm from then on.
  Bit 0 clear and bit 1 set: allowed. Both clear: only with a message.
- Decided and not allowed: after 1.9 s ($2D) without a message the fuel is blocked.

## 476E CCD_EngineRPM
CCD message $E4: EngineRpm_HB, MapValue. [reviewed]

## 4785 CCD_CoolantTemp
CCD message $8C: CoolantTemp, AmbientAirTemp. [reviewed]

## 4791 CCD_BatVolts
CCD message $D4: battery volts and target battery volts (scaled). [reviewed]

## 47BE CCD_ThrottlePos
CCD message $42: TPSOverMINTHR, cruise set speed / 2. [reviewed]

## 47CB CCD_Baro
CCD message $54: BaroPressure, ChargeTemp. [reviewed]

## 47D7 CCD_VehicleSpeed
CCD message $24: vehicle speed in two scalings. [reviewed]

## 47F5 CCD_ToggleFlags
CCD message $EC: fault and warning flags (from b58_IPL1, IPL1, CCDFlags4) and CCDCF3 bits. [reviewed]

## 4836 CCD_SwitchState
CCD message $A4: cruise, P/N, A/C clutch, check-engine lamp state and cruise status bits. [reviewed]

## 48C7 CCD_EEPromData
CCD message $CC: EEPROM1 and TargetIdleSpeedHB, both scaled by 4. [reviewed]

## 477A CCD_ConfigConst1
CCD message $AC: calibration word CCDCFG. [reviewed]

## 4767 CCD_Blank
CCD message $D8 header: nothing (empty slot). [reviewed]

## 1E18 IsoValidateRequest
Checks a received SAE J1979 request in the buffer at $048E: header $68 $6A $Fx, sum checksum, service and length. [reviewed]

Service 1: PID table at $1AEA (PIDs $00-$15, PID $12 only with CONFIG2 bit 5). Service 2: table
at $1B16 (PIDs $00-$0C), frame 0 only. Service 3: only when ObdDtcCount is not zero. Service 4:
only with the engine stopped. Service 5: test IDs for O2 sensors 1 and 2. Returns carry set when
the request is valid.

## 1EEB IsoBuildResponse
Builds the J1979 response (header $48 $6B $40) for the service in the request and runs the PID handler. [reviewed]

Service 4 calls EraseErrorCodes. See docs/en/diagnostics.md.

## 21CF ObdPid00_Supported
Service 1 PID $00: supported PIDs $BE $3E $B8 $00 (PID $12 added with CONFIG2 bit 5). [reviewed]

## 21F4 ObdPid01_MonitorStatus
Service 1 PID $01: DTC count with the MIL bit (ObdStatusFlags bit 7), monitor support from calibration bytes $B81F/$B820 and completion from $0100. [reviewed]

## 2221 ObdPid03_FuelSystem
Service 1 PID $03: FuelSystemStatus. [reviewed]

## 2232 ObdPid04_Load
Service 1 PID $04: MaxRPMxMaxMAPFraction. [reviewed]

## 223E ObdPid05_Coolant
Service 1 PID $05: coolant temperature (CoolantTempUnfiltered - $58). [reviewed]

## 224F ObdPid06_ShortTermTrim
Service 1 PID $06: short-term fuel trim from the O2 feedback counter. [reviewed]

## 2261 ObdPid07_LongTermTrim
Service 1 PID $07: long-term fuel trim (ValueFromAdaptiveMemory). [reviewed]

## 2273 ObdPid0B_Map
Service 1 PID $0B: MAP ($0219 × $69 / 256). [reviewed]

## 2284 ObdPid0C_Rpm
Service 1 PID $0C: engine RPM. [reviewed]

## 2290 ObdPid0D_Speed
Service 1 PID $0D: vehicle speed. [reviewed]

## 22A7 ObdPid0E_Advance
Service 1 PID $0E: spark advance (AdvanceTemporary + $80). [reviewed]

## 22B5 ObdPid0F_IntakeAirTemp
Service 1 PID $0F: charge air temperature (ChargeTempUnfiltered - $58). [reviewed]

## 22C6 ObdPid11_Throttle
Service 1 PID $11: LastTpsVolts. [reviewed]

## 22D2 ObdPid12_SecondaryAir
Service 1 PID $12: secondary air status from OutputDriverBits bit 5 (1 or 4). [reviewed]

## 22E5 ObdPid13_O2Present
Service 1 PID $13: O2 sensors present, fixed $03 (bank 1 sensors 1 and 2). [reviewed]

## 22F0 ObdPid14_O2Sensor1
Service 1 PID $14: upstream O2 voltage. [reviewed]

## 231D ObdPid15_O2Sensor2
Service 1 PID $15: downstream O2 voltage. [reviewed]

## 234A ObdFfPid00_Supported
Service 2 PID $00: supported freeze frame PIDs. [reviewed]

## 672B InitPeripheralRegisters
Initialises HC11 peripherals and the I/O device registers. [reviewed]

HC11: DDRD = $3A, OC1M = 0, TCTL2 = $1A, SPCR = $54 (SPI master, CPHA = 1, E/2 = 1 MHz), SCCR1/2 =
$00/$0C, OPTION = $B9, HPRIO = $2B (no effect: the HC11 takes a write to PSEL3-0 only while interrupts are masked, here they
are enabled, so $22 from the reset routine stays: cam input first, then the natural order, crank before the 1.9 ms tick). I/O device: clears $0402 bits 4 and 6, $0403 bits 4-7, $0404,
$040B, $040C and $040F bits 4-7; $0407 = $1B, $0408 bits 4-7 set, $040A bits 0/1/3/4 set and
2/5/7 cleared, $040D = $33. The meaning of the device registers is not known.

## 84F6 CrankMapRpmUpdate
New MapValue and EngineRpm. [reviewed]

A = A/D value of MAP; the mean with MapVolts, taken 60 degrees earlier, is converted. The speed comes from the time of the 60 degrees between
phase 0 and phase 3, multiplied by 3: EngineRpm = K / time. K has two values: 120,000,000 for the groups of cylinders 2 and 3, which is exactly 60 degrees, and
122,257,788 for those of cylinders 1 and 4, which corresponds to 61.1 degrees: the edge after the wide slot comes about 1.1 degrees
earlier than its nominal place. RpmScaleA/B in RAM hold the second value, the misfire monitor can learn it. The last three speeds are kept
in RpmHistory0-2.

## EA6B EvalConditionList
Evaluates a condition list at X (count, then 4-byte entries: RAM pointer, mask, operation) and returns Z clear if all hold. [reviewed]

Operations by LEA94: 0 TestAToXPlus3, 1 ToggleBitsAbyXPlus3, 2 SetAllLessThanXPlus3, 3
SetAllGrtrThanXPlus3. Used by ObdMonitorScheduler for the three per-monitor condition lists and
by ObdEvalBitFlags69. Original name CalculateSomething.

## EABA ObdProcessMonitorResult
Two-trip handling of a finished monitor. Y = record (status address at +2, options at +4, fault descriptor at +6). [reviewed]

Failed (status bit 3): the good trips are cleared if the fault is already confirmed with the lamp on. First failure: status bit 4 (pending) and a freeze frame of priority 1 (2 for the records with option bit 7: misfire, fuel
system). Second failure in a row, or option bit 6 (one trip) with status bit 0: unless a monitor of higher priority is pending, lamp on (ObdStatusFlags bit 7), WarmupCycleCount = 0, status bit 5 instead of 4 and 0, freeze frame of
priority 3 (4), LastEmissionFault, and ThrowNonCriticalError. For a misfire ObdMisfireSelectCode picks the code of the cylinder.

Passed: ObdCountGoodTrip; bit 4 is cleared, for misfire and fuel system only after a good trip under similar conditions or 80 good trips (after 3 the record itself is released). Then the freeze frame of this
unconfirmed fault should be erased, but the compare at $EC09 takes the high byte of the descriptor address ($D8) instead of the fault number, so EraseErorrCodes is never reached. In both cases status
bits 6 and 3 are cleared.

## ED24 ObdMisfireMilLogic
Flashing of the MIL for a misfire that damages the catalyst, and switching the MIL off after good trips. [reviewed]

MisfireMilFlasher: bits 0-6 count down one half period (constant at $ED23), bit 7 is the lamp phase. At the start of each period: ObdStatusFlags bit 4 (damaging misfire) is
taken over and cleared, and MisfireMilHoldCount is raised to LCC73(rpm); while that count is not used up the lamp flashes. Without a pending misfire (MisfireCondFlags bit 1) both
are cleared at once. The MIL request (ObdStatusFlags bit 7) is withdrawn when the lamp is not flashing, ObdGoodTripCount is at least 3 and neither the misfire nor the fuel system record
is pending.

## EDAD ObdWarmupCycleCheck
Counts an OBD-II warm-up cycle once per trip: coolant at least $C7 and at least $16 above StartCoolantTemp. Sets ObdStatusFlags bit 5 and increments WarmupCycleCount. [reviewed]

## EDD0 ObdAutoClearCodes
After 40 warm-up cycles without the MIL, erases the codes, the confirmed bits of all monitors, the fault list $001B-$0022 and the bitmap $0135-$0148. Runs only with the engine stopped. [reviewed]

## EED3 ObdTripEndLogic
End of a trip, once per start. [reviewed]

When the engine has run for $2C (2 minutes) and the monitors for O2 response and secondary air are finished (enable bit clear): ObdStatusFlags bit 6. If no good trip was counted yet and the last emission fault has no monitor of
its own (descriptor flag bit 3 clear, or misfire / fuel system without a stored failure), a good trip is counted for it. From 80 good trips on, the pending bits and the stored conditions of misfire, rich and lean are
cleared, and a freeze frame of these faults with a priority below 3 is erased.

In the block for "lean" the last branch goes back to its own beginning ($EF70) instead of to the end. Without effect, because the bit that was tested has just been cleared.

## EE14 ObdUpdateReadiness
Maintains ObdMonitorsComplete ($0100) in J1979 PID $01 byte D order: a bit is cleared when its monitor has completed. [reviewed]

Bit 0 catalyst, 2 EVAP, 3 secondary air, 5 O2 sensor, 6 O2 heater (both heater monitors), 7 EGR.
Bits 1 and 4 (heated catalyst, A/C) are always cleared.

## EFD1 ObdEvalBitFlags69
Sets or clears BitFlags69 bit 5 from three condition lists at $EFAA, $EFBB and $EFCC (EvalConditionList). [reviewed]

## ECD7 ObdSimilarConditions
OBD-II "similar conditions" test against the record at X: sets bit 6 of X+2 if MAP is within $18 and RPM within $0C of the stored values and the closed-loop state matches. [reviewed]

## ED05 ObdSaveConditions
Stores the current RPM, MAP and closed-loop state in the similar-conditions record at X. [reviewed]

## 97D9 O2LoadTestSample
Samples both O2 sensors twice for the after-key-off O2 heater test: once with OutputBits2 bit 3 set and once with it cleared, waiting for the companion chip to confirm through LinkInputWordHi bit 3. [reviewed]

Results: upstream in Temp1/Temp0, downstream in Temp3/Temp2, battery volts in HeaterTestBatteryVolts.
Bit 3 most likely switches a load onto the sensor lines; a hot sensor has a low internal
resistance and moves less under load.

## 947B KeyOffO2HeaterTest
Sequence after key-off: holds the power and tests the O2 heaters by letting the sensors cool and heating them again. [reviewed]

Runs when at least one of the monitors $0113 / $0114 is enabled, the battery has LCC95 and the engine ran for LCC96. A cold O2 sensor has a high resistance, so under a load it is
the measured voltage that shows the temperature: the value of a cold sensor is higher.

1. Injector and coil outputs off, power hold on (OutputBits2 bit 0, answered by LinkInputWordHi bit 0, at most 15 tries), ASD relay off: heaters without current.
2. After LCC97: start value = reading under load (O2LoadTestSample) of both sensors. A start value above LCC9E / LCC9F ends the test.
3. Cooling, a sample every 1.6 s: a rise of LCCA0 / LCCA1 marks a sensor as cooled. When one has cooled and the other reads above LCCA8, the other is left out. Limit LCC9B.
4. ASD relay on, the heaters work. LCC9D samples; a sensor passes when its reading fell in LCCA6 / LCCA7 samples or by LCCA4 / LCCA5 in all.
5. Passed: status bit 6. Not passed: bits 6 and 3, and bit 0 if the monitor was pending.

Ends at once when the key is switched on or after LCC99. Called from GetControlFeedback_DetermineIfShutdownRequired_MM, so it runs in every code base when the monitors are enabled;
in B4CC nothing turns the result into a code.

## 5D87 CheckIfCheckEngineLightShouldBeOn_A_MM
Charge-warning lamp control when CONFIG2 bit 5 is clear (OutputBits2 bit 4). [reviewed]

Despite the original name this drives the charge lamp, not the MIL. The lamp output follows
KeyOnOrEngineRunningTime, BitFlags71 bit 7 (engine not running) and the charging fault flags (IPL2 bit 7,
SystemStatusFlags bit 0). Not called in B4CC; B559, B4F3 and B4C2 call it from MainSubLoop.

## 5DB7 CheckIfCheckEngineLightShouldBeOn_B_MM
Charge-warning lamp control when CONFIG2 bit 5 is set (OutputBits2 bit 4). [reviewed]

Same job as the A routine for the other configuration: a start-up phase (also switching
LinkReg48Data bit 4) that ends when KeyOnOrEngineRunningTime or engine speed passes a fixed limit
(BitFlags6D bit 1 marks the end), then the lamp follows the charging fault flags (IPL2 bit 7, SystemStatusFlags bit 0). Not called in B4CC; B559, B4F3 and B4C2 call it from
MainSubLoop.

## 68BE OdometerInitAndEmrCheck_MM
Emission maintenance reminder (EMR): keeps a mileage record in the internal EEPROM. [reviewed]

Works through the EEPROM words from EEPROM1 up to EEPROM3 (with $5AA5 as a validity mark), finds the
newest record, writes the next one through DRBOffsetStored_HB/LB and sets fault code 62 when no valid
record is found. One record = 65536 pulses of the speed sensor = 8.192 miles. The reminder points $1C9C, $2757 and $3938 are 60,000, 82,500 and 120,000 miles. Not called in B4CC; B559
calls it from MainSubLoop.

## 5F02 VerifyOperationOfAmbientTempSensor_MM
Plausibility check of the air temperature sensors at key-on (fault code 23, descriptor ErrBytes_CODE23_b). [reviewed]

Runs only while the engine is not running (BitFlags71 bit 7 set) and none of the related IPL fault bits
is set. When AmbientAirTemp is at the bottom of its range (at most $58 = −40 °C, the minimum of the
TMPAMB table) and CoolantTemp is within LE019 (16 °C in the images seen) of it, but ChargeTemp differs
from it by more than LE019, it reports the fault and sets IPL1 bit 0. Not called in B4CC; B559, B4F3
and B4C2 call it from MainSubLoop.

## 32B0 DecrementDSO2SensorDiagnosticCounter_MM
Downstream O2 sensor diagnostic counter (rich-signal timing). [reviewed]

When BitFlags049E bit 4 is set and the upstream O2 voltage (O2SensorVolts) is at or above LCCEB, counts
DiagCounter_DSO2SensorDiagnostics down; at zero it reloads it from DSO2NT and steps
DiagCounter_DSO2SensorSigned by LCCE9 (saturating at $80). Not called in B4CC; B559, B4F3 and B4C2 call it from
MainSubLoop.

## 9BAB VerifyOperationOfDownstreamO2Sensor_MM
Downstream O2 sensor check (fault code 21, the ErrBytes_CODE21_f descriptor). [reviewed]

Once the engine is warm, compares the downstream O2 voltage with LCCD0/LCCD1 while the upstream
sensor is clearly rich (above O2HIGH) or lean (below O2LOW). If the downstream sensor does not follow
for LCCCB x LCCCA counts it reports the fault. Not called in B4CC; B559, B4F3 and B4C2 call it from MainSubLoop.

## 6180 CheckErrorMaskingAndSetCodes_MM
Torque converter clutch system monitor (code 37, P0740, descriptor $D983). [reviewed]

Filters SpeedToRpmRatio (TccRatioFiltered_HB) and TPS (TccTpsFiltered_HB) with LCDB5 / LCDB6. It
only runs for the configuration with CONFIG bit 5 set, with no fault 11, 15, 24, 37 or 54 maturing, no
related IPL fault bits and battery voltage above LCDBD. While the TCC solenoid is on (OutputBits2 bit 5)
and the car is above LCDB9, it watches the filtered value against the throttle (above MINTHR + LCDB3):
when the value keeps changing by LCDB4 or more over LCDB1 passes, LCDBC times, it reports the fault
and sets IPL1 bit 4. Not called in B4CC; B559, B4F3 and B4C2 call it from SubLoopA.

## 6411 FurtherMAPAndBaroDiagnostics2_SM
MAP sensor rationality check against TPS (fault code 24, the ErrBytes_CODE24_b descriptor). [reviewed]

At low rpm and speed with MAP close to baro (engine not pulling vacuum) and the throttle between
LE004 and THRHIG, or at higher rpm and speed with high vacuum and the throttle above THRLOW, it
reports the fault, and clears it again after BaroFaultHealTimer good passes. Not called in B4CC; B559 calls it
from SubLoopC.

## 64B9 IncrementOrClearKnockDiagCounter_SM
Knock sensor signal check (fault code 16). [reviewed]

With the engine running and IPL1 bit 2 set, counts DiagCounter_KnockSensorActive while KnockVolts is
outside the LE020 window and reports code 16 when it reaches LE022; a voltage inside the window
clears the counter. Not called in B4CC; B559, B4F3 and B4C2 call it from SubLoopC.

## E8D2 SaveBaroPressure
Stores B in BaroPressure if it is within BAROLO..BAROHI. [reviewed]

## 4BAB ModifyO2FeedbackCountVarToMaintainStoich_MM
Selects the closed-loop ramp step for the current O2 side. [reviewed]

Only in closed loop (BitFlags65 bit 4) and without BitFlags66 bit 4. The step comes from a pair of
constants (rich or lean side by BitFlags65 bit 2): the catalyst monitor ($CCBC), the O2 response
monitor (LCB8A) and the secondary air monitor (LCCE4) use their own pairs while they run, otherwise
the normal ramp values are used.

## 4E03 ClearO2SensorFeedbackCounterSigned_MM
Resets the closed-loop feedback counter in a defined condition. [reviewed]

Clears Counter_O2SensorFeedbackCount_Signed when it is below LC46E, TpsRiseNow is above LC46F, MAP is
within LC470 of baro, coolant is above LC471, the car is slower than LC472 (VehicleSpeed_HB), the
engine has run longer than LC473 and BitFlags37 bit 7 is set.

## 4E3C HandleAmTimer_MM
Key-on set-up of the closed-loop timers. [reviewed]

While the engine is not running it loads the AM timer from AMTPSW(coolant) and the closed-loop
timer CLTIME from coolant temperature, clears BitFlags65 bit 5 and sets FuelSystemStatus to 1 (open
loop).

## 7242 FilterFuelLevel_SM
Fuel level: conversion, correction for the battery voltage, filter. [reviewed]

FuelLevelVolts goes through LCE7C (5 x (reading - 128)), the correction LCE8F(BatteryVolts) is added, because the sender is fed from the battery voltage, and the sum is filtered with the
weight LCEA2 into FuelLevelFiltered. A high value means little fuel. Above LCEA3 SystemStatusFlags bit 5 is set, below LCEA4 it is cleared: at 14.1 V these are 3.14 V and 3.11 V. The bit stands
in the list of blocking conditions of nine of the ten OBD-II monitors, so none of them runs with a nearly empty tank. Runs in SubLoopG, after the delay FuelLevelCheckDelay.

## 784D DealWithSpecialIdle_SetBasicTiming_MM
Open-loop enrichment for the DRB set-up modes at closed throttle. [reviewed]

Uses RICHSA while basic timing is being set (IPL1 bit 1 or BitFlags6b bit 5) and RIDLST while the
minimum throttle opening is being set (BitFlags6b bit 4), otherwise none; also loads the O2 inhibit
timer O2ITIM.

## AB93 IncrementDeltaRPMCounter_SM
Counts Counter_DeltaEngineRPM_1 up (saturating) while the throttle is closed. [reviewed]

## ABA1 HandleSparkScatter
Entry of the idle spark scatter (spark used to hold idle speed). [reviewed]

Skipped while the engine is not running or the throttle is open. In the basic-timing DRB mode it
uses the constant SPKSET. Otherwise, once the AIS feedback delay is over and BitFlags66 bit 6 is
set, it calculates the scatter unless IPL1 bits 7 or 5 are set.

## AE10 DecrementAdaptiveRetardFactor
AdaptiveRetardIndex -= ARSUBC, not below zero (the adaptive knock retard decays). Runs in SubLoopH. [reviewed]

## AFAB LookupValueFor0476_SM
Threshold MisfireRpmDropLimit for the per-event RPM and MAP change checks in CrankMapRpmUpdate. [reviewed]

In a light-load window (speed below LCC6F, rpm between LCC6C and LCC6D, MAP below LCC6E, coolant
above LCC72) it is the constant LCC71; otherwise the 3D table TABLEcc18 with rpm and MAP coordinates
from TABLEcc5f and TABLEcc4c. Runs in SubLoopB.

## E23C A2DAndStoreCoolantAndChargeTempVolts_SM
A/D of the coolant and charge temperature sensors. [reviewed]

Selects multiplexer input 00 ($0400 bits 0-1), converts AN4-AN7 (ADCTL = $14) and stores ADR1/ADR2
(AN4 coolant, AN5 charge temperature) in LastCoolantTempVolts and the byte after it.

## E258 A2DAndStoreTPS_and_CruiseVolts_MM
A/D of TPS and the cruise switches, plus multiplexer input 01. [reviewed]

Selects multiplexer input 01 and converts AN4-AN7: ADR1/ADR2 go to AnalogMux01_AN4 (AN5 with this
selection is the downstream O2 sensor), ADR3/ADR4 to LastTpsVolts (AN6 TPS, AN7 cruise switch
ladder).

## E27C A2DAndStoreAmbientTempVolts_SM
A/D of multiplexer input 10: the fuel level sensor and a temperature input. [reviewed]

Stores ADR1 (AN4 with selection 10, the fuel level) in FuelLevelVolts and ADR2 (AN5, the temperature input of code 44) in the byte after it.

## E29C CheckAndFilterAmbientTempSensor_SM
A/D of multiplexer input 11: the ambient / battery temperature sensor. [reviewed]

Stores ADR1/ADR2 in AnalogMux11_AN4 and the byte after it. The conversion to AmbientAirTemp and
BatteryTemp (table TMPAMB) is done in UpdateBatteryAndAmbientTemp_SM.

## E37E UseDefaultCoolantTempLimpIn_MM
Coolant sensor out-of-range fault and limp-in value (code 22). [reviewed]

An A/D value above TMPHIG or below TMPLOW reports the matching descriptor ($D5DB / $D5D3). On a new
fault it switches the sensor to the hot pull-up range ($0400 bit 7 clear), sets IPL1 bit 1, leaves
closed loop and clears the closed-loop and thermostat timers. While the fault is set CoolantTemp is
DEFTMP; back in range the fault clears through ResetErrorCodeIfTimerExpired.

## E3C3 CheckAndFilterCoolantTempSensor_SM
Coolant temperature: conversion, pull-up range switching and filter. [reviewed]

Converts LastCoolantTempVolts with TMPTL1 (cold range, $0400 bit 7 set) or TMPTL2 (hot range) into
CoolantTempUnfiltered. The range switches after four passes in a row beyond the limit (A/D below $40
in the cold range, above $DC in the hot range; BitFlags68 bits 6-7 count). CoolantTemp then follows
by one count per pass: down at once, up only when the new value is at least 3 counts higher.

## E435 UseDefaultChargeTempLimpIn_MM
Charge (intake air) temperature sensor out-of-range fault and limp-in value (code 23). [reviewed]

Above CHGHIG or below CHGLOW reports ErrBytes_CODE23 / _a; on a new fault it clears PORTA bit 6 (the
hot pull-up range) and sets IPL1 bit 0. While faulted ChargeTemp is CoolantTemp, or DEFCHG when the
coolant sensor has failed too.

## E477 CheckAndFilterChargeTempSensor_SM
Charge temperature: conversion, pull-up range switching and filter. [reviewed]

Same as the coolant routine with the same TMPTL1 / TMPTL2 tables, but the range is switched with
PORTA bit 6 (an output-compare pin used as a plain output) and counted in BitFlags6a bits 6-7. Stores
ChargeTempUnfiltered and steps ChargeTemp towards it.

## F88C IncrementLoopCounters_MM
Main-loop counters, sub-loop requests and stall detection. [reviewed]

Counts CrankActivityTimer down and Counter_MainLoop up. Each bit of Counter_MainLoop that changes
from 0 to 1 sets the same bit in SubLoopRequests, so sub-loop n is requested every 2^(n+1) passes
(A every 21.5 ms ... H every 2.75 s). On each wrap of Counter_MainLoop (2.75 s) it counts
KeyOnOrEngineRunningTime and, while the engine runs, EngineRunningTimeMaxFF (both saturating). When
two or more timer overflows pass between cam pulses the engine has stopped: it sets BitFlags71 bits
7, 4 and 1, leaves closed loop (BitFlags65 bits 4-5) and saves EngineRunningTimeBeforeStall.

## FB10 GetControlFeedback_DetermineIfShutdownRequired_MM
Key-off shutdown sequence. [reviewed]

While SwitchPortAccessReg1 bit 6 is clear it only resets CountdownTimerFromKeyOn. Once it is set the
countdown runs (from $17, or $09 when the engine is turning); at zero it runs KeyOffO2HeaterTest
(the key-off tests), the ROM checksum, waits for $0400 bit 6, sets the coil outputs to a safe state,
releases the power hold and then only kicks the COP until the supply drops.

## 8D0A NextCylinderMask
Points X at the injector clear mask for cylinder number B (1-4) in InjCylinderClearMasks. [reviewed]

The table at $8D04 holds the bytes FE FD FB F7 FE FD: the callers AND InjCylinderMask with the byte
to drop one cylinder from the mask. (Earlier versions of these annotations read the table as code
pointers, which made the $FF filler at $FEFD look like code.)

# Second part: state machines, handlers and branch entries

Written from the code of 5269718 and 5007033 (base B4CC). A constant named LCxxx is the calibration
item at that address; it is described in docs/*/calibration_tables.md.

## 1265 LinkSendInitFrame
Sends the start-up configuration frame to the companion link chip. Runs as a step machine
(LinkInitStep, LinkInitReplyStep) from the TOC1 interrupt until the chip has answered. [reviewed]

## 13A8 TurnAlternatorOn
Alternator field on: writes PORTA-side bit 2 of $0400, latches it with a pulse on $0402 bit 2,
remembers the state in BitFlags72 bit 2 and counts the "on" ticks in AlternatorOnCount. [reviewed]

## 13B4 TurnAlternatorOff
Alternator field off, with the same latch pulse. Every 128 ticks the "on" count is turned into a
duty value (AlternatorDutyFiltered) and filtered into AlternatorLoadFiltered with weight LC79F. Then
the interrupt restarts the A/D. [reviewed]

## 144B XmitRequestedRamLocation_DRBII
DRB II fast logging inside the TOC1 interrupt: the scan tool sends an address byte and the ECU
answers with the RAM byte at that address, at 62500 baud. [reviewed]

## 14D4 XmitRequestedRamLocation_DRBIII
DRB III variant of the fast logging. Keeps the expected echo in DrbFastEcho, the address in
DrbFastAddress and the reply in DrbFastData. Command bytes $F2, $F4 and $F6 select the address page,
$FE ends the session. Not reached in B4CC. [reviewed]

## 1984 Load05Into0167_SM
Loads 5 into the byte at $0167 (a short countdown that the link code uses). [reviewed]

## 1990 VerifyOperationOfBatteryVoltage_MM
Battery charging check, entry. Skips the test when the charge fault is already set or the test is
suspended (BitFlags72 bit 5, IPL1 bit 5). [reviewed]

## 1998 BatteryVoltage_LowChargeTest
Low charging voltage test: battery below target by more than BTVLMT, with the engine above BTLRPM.
Three counters in a row (BTVCNT, BTVCN, BTVCN3) must run out before the fault at $D50B is reported.
[reviewed]

## 19FC DetermineTargetBatteryVoltage_MM
Target charging voltage from battery temperature (table LE00E), corrected by the learned
BatteryVoltsTrim. Result in TargetBatteryVolts. [reviewed]

## 1ABA HanldeISODiagnosticComs
ISO 9141 state machine dispatcher: runs the state in ISODiagTestOffset from the TOC1 interrupt, once
per tick. [reviewed]

## 1B32 IsoState00_WaitBreak
ISO state 0: waits for the start of the 5-baud address on the K line (SCI switched off, line read as
a port bit). [reviewed]

## 1B77 IsoState01
ISO state 1: confirms the start bit by sampling the line several times. [reviewed]

## 1BAF IsoState02
ISO state 2: finishes the start bit and clears the receive variables. [reviewed]

## 1BF1 IsoState03
ISO state 3: samples the eight address bits at 5 baud, three samples per bit with a majority vote,
and accepts only address $33. [reviewed]

## 1C54 IsoState04_Wait
ISO state 4: pause before the reply. [reviewed]

## 1C5D IsoState05_SendSync55
ISO state 5: sets the SCI to 10400 baud and sends the sync byte $55. [reviewed]

## 1C8B IsoState06_Wait
ISO state 6: pause. [reviewed]

## 1C94 IsoState07_SendKey08
ISO state 7: sends the first key byte $08. [reviewed]

## 1CA8 IsoState08_Wait
ISO state 8: pause. [reviewed]

## 1CB1 IsoState09_SendKey08
ISO state 9: sends the second key byte $08. [reviewed]

## 1CC5 IsoState10_WaitKeyReply
ISO state 10: drops the echo of the ECU's own byte and waits. [reviewed]

## 1CD9 IsoState11_CheckKeyReply
ISO state 11: expects the inverted second key byte ($F7) from the tester. Any other byte or a
timeout returns to state 0. [reviewed]

## 1D06 IsoState12_Wait
ISO state 12: pause. [reviewed]

## 1D0F IsoState13_SendAddressCC
ISO state 13: sends the inverted address $CC. The connection is now open. [reviewed]

## 1D24 IsoState14_Listen
ISO state 14: idle. Leaves when the session timer IsoSessionTimer runs out or a byte arrives.
[reviewed]

## 1D38 IsoState15_FirstByte
ISO state 15: checks the first byte of a request. [reviewed]

## 1D66 IsoState16_ReceiveRequest
ISO state 16: collects the request up to the gap that ends it, then calls IsoValidateRequest.
[reviewed]

## 1DC3 IsoState17_SendResponse
ISO state 17: sends the reply bytes from IsoTxPtr_HB to IsoTxEndPtr_HB, one per tick slot, and drops
the echo. [reviewed]

## 1E0E UpdateIsoSessionTimer_SM
Counts the ISO session timer. When it runs out (about 4.9 s without a request) the session is
closed. [reviewed]

## 1F17 IsoFinishResponse
Finishes an ISO reply: X points behind the last data byte. Adds the bytes from IsoReqHeader1 on,
stores the sum as the checksum and sets the transmit pointers. The code after it handles the request
services. [reviewed]

## 2364 ObdFfPid02_StoredCode
Freeze frame PID $02: the code that stored the frame. Uses the stored fault index to read the P-code
word from the descriptor table at $D4E3. [reviewed]

## 2395 ObdFfPid03_FuelSystem
Freeze frame PID $03: stored fuel system status. [reviewed]

## 23A6 ObdFfPid04_Load
Freeze frame PID $04: stored calculated load. [reviewed]

## 23B2 ObdFfPid05_Coolant
Freeze frame PID $05: stored coolant temperature, minus $58, not below zero. [reviewed]

## 23C3 ObdFfPid06_ShortTermTrim
Freeze frame PID $06: stored short-term trim, rescaled to the J1979 format. [reviewed]

## 23D6 ObdFfPid07_LongTermTrim
Freeze frame PID $07: stored long-term trim, rescaled to the J1979 format. [reviewed]

## 23E9 ObdFfPid0B_Map
Freeze frame PID $0B: stored MAP times $69/256 (kPa). [reviewed]

## 23FA ObdFfPid0C_Rpm
Freeze frame PID $0C: stored engine speed divided by two. [reviewed]

## 2408 ObdFfPid0D_Speed
Freeze frame PID $0D: stored vehicle speed, scaled to km/h with factor $CE/256. [reviewed]

## 2480 UpdateAcCoolantBand_SM
A/C control: coolant temperature band for the compressor, with hysteresis LC8A5-LC8AA, kept in
CoolingDemandFlags bits 6-7. [reviewed]

## 24E4 UpdateAcPressureBand_SM
A/C control: refrigerant pressure band with hysteresis LC8AB-LC8B0, kept in CoolingDemandFlags bits
4-5. Only with CONFIG2 bit 6 (pressure sensor fitted). [reviewed]

## 253D AcState0_4_WaitLoadReleased
A/C states 0 and 4: the clutch stays on until the idle control has released the A/C load step
(AisLoadFlagsApplied bit 5), then the next state. [reviewed]

## 254B AcState1_ClutchOff
A/C state 1: clutch off. Starts the minimum off time AcMinOffTimer from LC8C0. [reviewed]

## 2557 AcState2_MinimumOffTime
A/C state 2: waits for the minimum off time. [reviewed]

## 2581 AcState3_7_Off
A/C states 3 and 7: compressor off. Starts it on a request when the engine speed is between LC8BB
and LC8BD and no cut-out is active. [reviewed]

## 25E5 AcState5_ThrottleCutout
A/C state 5: clutch off for wide-open-throttle cut-out. Loads AcTimer. [reviewed]

## 25F0 AcState6_ThrottleCutoutHold
A/C state 6: keeps the clutch off during the wide-open-throttle cut-out. Leaves above vehicle speed
LC8CC, above engine speed LC8CA, below throttle LC8CB, or when the time is up. [reviewed]

## 2609 AcState6_CutoutTimeout
Rest of A/C state 6: compares AcTimer with its limits, sets or clears the cut-out bit (AcState bit
4) and steps to the next state. [reviewed]

## 264E AcState8_WaitLoadAdded
A/C state 8: waits until the idle control has added the A/C load step, then the next state.
[reviewed]

## 2665 AcState9_13_ClutchOn
A/C states 9 and 13: clutch on. Loads the settling time LC8B1 into the countdown (AcState bits 5-7).
[reviewed]

## 267A AcState10_14_SettleOn
A/C states 10 and 14: clutch on, waits for the settling time. [reviewed]

## 26B8 AcState11_On_LowDemand
A/C state 11: compressor running, low fan demand. Checks the reasons to switch off and goes on in
AcSelectNextState. [reviewed]

## 26ED AcSelectNextState
A/C: starts the wide-open-throttle cut-out (state 5) when the throttle is above LC8C3 with coolant
above LC8C2, speed below LC8C4 and rpm below LC8CA. Otherwise switches off without a request, or
takes the next request from CoolingDemandFlags through the table at $276B. [reviewed]

## 278B AcState12_WaitLoadAdded
A/C state 12: waits for the added load step before the high fan demand starts. [reviewed]

## 279B AcState15_On_HighDemand
A/C state 15: compressor running, high fan demand. Same checks as state 11, with the second request
table. [reviewed]

## 2863 AcRequest_OnLowDemand
A/C request: go to state 8 (switch on, low fan demand). Sets the A/C load flag for the idle control.
[reviewed]

## 2876 AcRequest_OnHighDemand
A/C request: go to state 12 (switch on, high fan demand). [reviewed]

## 2889 AcRequest_Off
A/C request: go to state 0 (switch off). [reviewed]

## 289C AcRequest_Off4_Unused
A/C request: go to state 4. No table entry points here. Not reached in B4CC. [reviewed]

## 28AF AcRequest_BackToLowDemand
A/C request: back from high to low fan demand (state 8). [reviewed]

## 28C2 AcRequest_RaiseToHighDemand
A/C request: from low to high fan demand (state 12). [reviewed]

## 28D5 UpdateAcTimer_SM
Counts AcTimer down while the engine runs. At zero sets BitFlags6E bit 2, which releases the A/C
control after a start. [reviewed]

## 28E9 AcRequest_NoChange
A/C request: no change. [reviewed]

## 28EA AcStateCountdown_SM
Counts AcState bits 5-7 down. When they reach zero in state 1, 5, 9 or 13 the state steps by one.
[reviewed]

## 2903 UpdateAcClutchOnDelay_SM
Counts AcClutchOnDelay down while the engine speed is in the deceleration window (BitFlags6A bit 1).
[reviewed]

## 2911 UpdateFanCoolantBand_SM
Fan control: coolant temperature band with hysteresis LC893-LC898, kept in CoolingDemandFlags bits
2-3. [reviewed]

## 2976 UpdateFanSpeedBand_SM
Fan control: vehicle speed band with hysteresis LC899-LC8A0, kept in CoolingDemandFlags bits 0-1.
[reviewed]

## 2A65 FanState0_16_WaitLoadReleased
Fan states 0 and 16: waits until the idle control has released the fan load step, then the next
state. When the engine starts or stops, changes between the two halves of the table (FanState bit
4). [reviewed]

## 2A96 FanState1_17_Off
Fan states 1 and 17: both relays off. Loads the settling time LC8A2. [reviewed]

## 2AA3 FanState_Settle
Fan states 2, 6, 14, 18, 22 and 30: wait for the settling time. [reviewed]

## 2AB2 FanState3_OffStopped
Fan state 3: fans off, engine stopped. Requests a fan from coolant temperature at key-on. [reviewed]

## 2AEB FanState3_RequestAB
Tail of fan state 3: requests both relays, or relay A when the car stands and coolant is at or above
$D2. Not reached in B4CC. [reviewed]

## 2B00 FanState19_OffRunning
Fan state 19: fans off, engine running. Chooses the next state from coolant, speed, A/C pressure and
A/C state (CoolingDemandFlags). [reviewed]

## 2B88 FanSelectByDemandFlags
Jumps through the request table that belongs to the current CoolingDemandFlags value. [reviewed]

## 2BB4 FanState4_20_WaitLoadAdded
Fan states 4 and 20: waits until the idle control has added the load step for the first fan stage.
[reviewed]

## 2BCA FanState5_21_RelayA
Fan states 5 and 21: relay A on. Loads the settling time LC8A1. [reviewed]

## 2BD7 FanState7_RelayA_Stopped
Fan state 7: relay A on, engine stopped. [reviewed]

## 2C0D FanState23_RelayA_Running
Fan state 23: relay A on, engine running. Chooses the next state. [reviewed]

## 2CBB FanState9_25_RelayAB
Fan states 9 and 25: relays A and B on. Loads the settling time LC8A3. [reviewed]

## 2CC8 FanState11_RelayAB_Stopped
Fan state 11: both relays on, engine stopped. [reviewed]

## 2CE5 FanState27_RelayAB_Running
Fan state 27: both relays on, engine running. Chooses the next state. [reviewed]

## 2D51 FanState13_29_RelayB
Fan states 13 and 29: relay B on, relay A off. Loads the settling time LC8A4. [reviewed]

## 2D5E FanState15_RelayB_Stopped
Fan state 15: relay B on, engine stopped. [reviewed]

## 2D7B FanState31_RelayB_Running
Fan state 31: relay B on, engine running. Chooses the next state. [reviewed]

## 2DD6 FanState10_26_Settle
Fan states 10 and 26: wait for the settling time with both relays on. [reviewed]

## 2DF2 FanState_WaitHighLoadAdded
Fan states 8, 12, 24 and 28: wait until the idle control has added the load step for the second fan
stage. [reviewed]

## 2E08 FanRelays_Off
Fan relays: both off (OutputDriverBits bit 3 set, relay B output off). [reviewed]

## 2E0D FanRelays_A
Fan relays: A on, B off. [reviewed]

## 2E24 FanRelays_AB
Fan relays: A and B on. [reviewed]

## 2E3B FanRelays_B
Fan relays: B on, A off. [reviewed]

## 2E49 FanGoTo4_Stopped
Fan request, engine stopped: go to state 4 (relay A). [reviewed]

## 2E57 FanGoTo8_Stopped
Fan request, engine stopped: go to state 8 (relays A and B). [reviewed]

## 2E65 FanGoTo12_Stopped
Fan request, engine stopped: go to state 12 (relay B). [reviewed]

## 2E73 FanGoTo8_StoppedB
Fan request, engine stopped, from relay B: go to state 8 (relays A and B). [reviewed]

## 2E81 FanGoTo4_StoppedB_Unused
Fan request, engine stopped, from relay B: go to state 4. Nothing uses it. Not reached in B4CC.
[reviewed]

## 2E8F FanGoTo0_Stopped
Fan request, engine stopped: go to state 0 (off). [reviewed]

## 2E9D FanGoTo20_Running
Fan request, engine running: go to state 20 (relay A). [reviewed]

## 2EAB FanGoTo24_Running
Fan request, engine running: go to state 24 (relays A and B). [reviewed]

## 2EB9 FanGoTo28_Running
Fan request, engine running: go to state 28 (relay B). [reviewed]

## 2EC7 FanGoTo24_RunningB
Fan request, engine running, from relay B: go to state 24 (relays A and B). [reviewed]

## 2ED5 FanGoTo20_RunningB
Fan request, engine running, from relay B: go to state 20 (relay A). [reviewed]

## 2EE3 FanGoTo16_Running
Fan request, engine running: go to state 16 (off). [reviewed]

## 2EF1 FanDemand_High
Highest fan demand: relay B alone when CONFIG2 bit 6 is set (state 28), otherwise both relays (state
24). [reviewed]

## 2F01 FanDemand_LowIfAc
Low fan when the A/C runs, otherwise off. [reviewed]

## 2F13 FanDemand_OffUnlessAc
Fan off unless the A/C state asks for it. [reviewed]

## 2F20 FanStateCountdown_MM
Counts FanState bits 5-7 down. When they reach zero in a settling state the state steps by one.
[reviewed]

## 2F39 ControlFan_Return
Common return of the fan control. [reviewed]

## 2FCD SecAirTest_CheckFuelSteady
Secondary air test: the test goes on only while no transient fuel, deceleration leaning or
asynchronous pulse is active and the pulse width rises by less than LCCF4. Otherwise the test moves
to state 6. Not reached in B4CC. [reviewed]

## 3008 SecAirTest0_Start
Secondary air test, state 0: start. Not reached in B4CC. [reviewed]

## 300C SecAirTest1_WaitPumpOn
Secondary air test, state 1: waits until the pump run time SecAirRunTimer is at or below LCCEE, then
stores the current pulse width. Not reached in B4CC. [reviewed]

## 3025 SecAirTest2_WaitLeanA
Secondary air test, state 2: the downstream O2 voltage must stay at or below LCCD3 (lean) for LCCDD
passes. A higher voltage ends the attempt (state 5). Not reached in B4CC. [reviewed]

## 3047 SecAirTest3_WaitPumpOff
Secondary air test, state 3: waits for the end of the pump run. Not reached in B4CC. [reviewed]

## 3056 SecAirTest4_WaitLeanB
Secondary air test, state 4, pump off: the downstream O2 voltage must rise above LCCD3 within LCCDD
passes. Then the monitor has passed, otherwise state 5. Not reached in B4CC. [reviewed]

## 3081 SecAirTest5_Retry
Secondary air test, state 5: counts a failed attempt and goes to state 6. Not reached in B4CC.
[reviewed]

## 308A SecAirTest_CheckConditions
Secondary air test conditions: closed loop, closed throttle, speed up to MPHREF, rpm at least LCCD4,
no gear engaged, idle feedback active, coolant above CLTEMP. If they fail, the test goes back to
state 6 and the pump output is switched off. Not reached in B4CC. [reviewed]

## 30DB SecAirTest6_Begin
Secondary air test, state 6: starts the active test, clears its counters. Not reached in B4CC.
[reviewed]

## 30F8 SecAirTest7_Delay
Secondary air test, state 7: delay LCCD5. Not reached in B4CC. [reviewed]

## 3109 SecAirTest8_SetTrim
Secondary air test, state 8: sets the test value of the fuel trim (DiagCounter_DSO2SensorSigned)
from the short-term trim minus LCCDF. Not reached in B4CC. [reviewed]

## 3148 SecAirTest9_Delay
Secondary air test, state 9: delay LCCD7. Not reached in B4CC. [reviewed]

## 3159 SecAirTest10_WaitRich
Secondary air test, state 10: holds the test trim. When the downstream sensor stays rich (above
LCCD2) for LCCDB passes the test goes to state 13. When it is not rich it goes to state 11. Not
reached in B4CC. [reviewed]

## 318E SecAirTest11_NextStep
Secondary air test, state 11: next, richer trim step. After LCCEF steps the test has failed. Not
reached in B4CC. [reviewed]

## 31B8 SecAirTest12_HoldRich
Secondary air test, state 12: waits LCCD7. A rich sensor for LCCF8 passes leads back to state 10, a
lean one to state 11. Not reached in B4CC. [reviewed]

## 3209 SecAirTest13_PumpOnWaitLean
Secondary air test, state 13: switches the pump on and expects a lean downstream sensor within LCCD9
passes. Not reached in B4CC. [reviewed]

## 3241 SecAirTest14_Pass
Secondary air test, state 14: passed. The code at $3263 is the failed path: after LCCF2 tries the
monitor counts a fault pass (SecAirFaultPasses). Not reached in B4CC. [reviewed]

## 3501 CountIdleLoadTimes_MM
Counts the times since the last A/C switch-off (TimeSinceAcOff) and since the last power steering
load (TimeSincePowerSteeringLoad), both saturating. [reviewed]

## 35CB AisPosition_ScaleAndStore
Scales the idle valve position in A with the altitude factor BaroAISComp, limits it to AISHLM,
stores it as DesiredNewAisPosition and clears the load flags. [reviewed]

## 371B AIS_Init00DF
Loads the delay AisMapFollowDelay before the idle valve follows MAP during deceleration. [reviewed]

## 3725 CalculateAisOpenThrottlePosition
Idle valve position with the throttle open: 3D table LC690 over speed and rpm, not below the coolant
(LC64C) and throttle (LC663) values, plus alternator load (LC7A0), A/C (LC6AC) and run time (LC639).
The closing throttle then finds enough air. [reviewed]

## 37B1 AisOpenThrottle_ScaleAndStore
Scales the open-throttle position with the altitude factor, limits it to AISHLM and stores it. A
lower position is reached only one step at a time at the rate DLYOF1. [reviewed]

## 382E AisLoadStep_FanA_On
AIS load step getter: fan relay A switches on, throttle open (LC773). [reviewed]

## 3832 AisLoadStep_FanAB_On
AIS load step getter: both fan relays switch on, throttle open (LC775). [reviewed]

## 3836 AisLoadStep_FanB_On
AIS load step getter: fan relay B switches on, throttle open (LC774). [reviewed]

## 383A AisLoadStep_Zero
AIS load step getter: zero steps. [reviewed]

## 383C AisLoadStep_BySpeed
AIS load step getter: value by vehicle speed from table LC6AC, scaled with LC6C0 and altitude.
[reviewed]

## 3849 MultiplyTempvar1ByA_Pos
Scales a signed step count with the altitude factor BaroAISComp, limited to +127. [reviewed]

## 3858 AisLoadStep_FanOff_C778
AIS load step getter: fans switch off, throttle open (LC778). [reviewed]

## 385C AisLoadStep_FanOff_C777
AIS load step getter: fans switch off, throttle open (LC777). [reviewed]

## 3860 AisLoadStep_FanDown_C776
AIS load step getter: fan goes from the high to the low stage, throttle open (LC776). [reviewed]

## 39DF CalculateAisPosition1
Reference MAP for closed-throttle control: the learned idle air value (IdleAirLearned / 4 +
DANOM) times the crank period, plus the alternator load steps. [reviewed]

## 3A08 IncDecAISACCompensationCounter
Counts in Counter_AISACCompensation how long the A/C load has been applied (one count per 32 loops).
Zero while it is off. [reviewed]

## 3A20 IdleAirLearning_ClosedThrottle
Idle air learning, warm engine at a stable idle: adapts the A/C step AISACCompensation with the
compressor on, otherwise the learned idle air value IdleAirLearned from MAP, and moves both
valve position counters step by step towards the calibrated position CALPOS. [reviewed]

## 3AF8 AisZeroPositionGuard
Idle valve zero guard: with position and target both at zero, every 128 loops it calls the position
2 steps so that the valve is driven closed again. [reviewed]

## 3B19 UpdateIdleRpmDelta
Idle speed control, called once per pass by the closed-throttle states; calculates once per crank event group ($76 bit 1). [reviewed]

1. Speed change since the last event, scaled by the crank period, optionally filtered (LC6CC), gives ModifiedDeltaRPMFractionReducing (128 = steady).
2. Speed error in steps of 16 rpm: IdleRpmErrorIndex = 64 + error / 16. LC6CD (P/N) or LC6EC (gear) turns it into IdleRpmErrorTerm.
3. EngineIdleIncrDecrBit7 = 1. - 2. (128 = nothing to do, above 128 the valve must close). The value is summed in IdleRpmIntegral; when the sum exceeds
   LC71A(MAP) + LC70B(coolant) it is cleared and one correction is made.
4. Correction in valve steps: LC747 x LC756 closing, LC729 x LC738 opening, rounded to whole steps.
5. If that is less than one step, the error lies in the **dead band**. Then, only with the car at rest and coolant above LB9D2, the spark takes over: IdleStepResidue
   changes by the first byte of LB9AA / LB9BD (0.5 degrees per count), and when it would exceed LB9D0 the valve moves by one step instead (the spark goes back by LB9D1).
6. During rolling idle ($66 bit 3) the valve is kept between LC64C + CALPOS - LC885 and + LC884.

Nothing is done while a load step is pending. With a cold engine the dead band is therefore a permanent error: 8 to 88 rpm, depending on the calibration
(table in docs/en/emulation_results.md).

## 3D95 MultiplyTempvar1ByA_Unsign_C
Multiplies A by the altitude factor and adds the result, limited to $FF (third copy of the same
helper). [reviewed]

## 3E22 AisLoadStep_PowerSteeringOn
AIS load step getter: power steering load on, throttle closed (LC77A). [reviewed]

## 3E26 AisLoadStep_PowerSteeringOff
AIS load step getter: power steering load off, throttle closed (LC77B). [reviewed]

## 3E2A AisLoadStep_FanA_On_Closed
AIS load step getter: fan relay A switches on, throttle closed (LC76D). [reviewed]

## 3E2E AisLoadStep_FanAB_On_Closed
AIS load step getter: both fan relays switch on, throttle closed (LC76F). [reviewed]

## 3E32 AisLoadStep_FanB_On_Closed
AIS load step getter: fan relay B switches on, throttle closed (LC76E). [reviewed]

## 3E36 AisLoadStep_AcOn
AIS load step getter: A/C clutch on, throttle closed. Table LC77D over AISACCompensation, with
altitude correction. [reviewed]

## 3E4E AisLoadStep_AcOff
AIS load step getter: A/C clutch off, throttle closed. Table LC78C while the compensation is still
moving, otherwise LC77D, as a negative value. [reviewed]

## 3E74 AisLoadStep_FanOff_C772
AIS load step getter: fans switch off, throttle closed (LC772). [reviewed]

## 3E78 AisLoadStep_FanOff_C771
AIS load step getter: fans switch off, throttle closed (LC771). [reviewed]

## 3E7C AisLoadStep_FanDown_C770
AIS load step getter: fan goes from the high to the low stage, throttle closed (LC770). [reviewed]

## 3E80 AisLoadStep_GearOn
AIS load step getter: gear engaged, table LC628 over coolant with altitude correction. [reviewed]

## 3E98 AisLoadStep_GearOff
AIS load step getter: park or neutral, table LC619 over coolant as a negative value. [reviewed]

## 3FC0 CalculateDecelMapReference
Reference MAP for deceleration with the throttle closed and the car moving: sum of the DACAL term,
run time (LC7DE), coolant (LC7ED), A/C (LC7CB) and power steering (LC7DA), scaled by the crank
period, plus rpm, coolant and altitude terms and the alternator load. Not below DCLMIN. Result in
MAPReferenceValueAIS. [reviewed]

## 4063 CalculateAisPosition2
Lowest allowed MAP during deceleration (DecelMapLimit): the same calculation without the accessory
loads, with rpm table LCBE8. [reviewed]

## 40CA AdjustAisToDecelMapReference
Deceleration: moves the idle valve so that MAP follows MAPReferenceValueAIS. Works only when no load
change is pending and AisMapFollowDelay has run out. [reviewed]

## 470D CCD_Return_A
Empty CCD receive handler. [reviewed]

## 470E CCD_Return_B
Empty CCD receive handler. [reviewed]

## 470F CCD_Return_C
Empty CCD receive handler. [reviewed]

## 4727 CCD_Return_D
Empty CCD receive handler. [reviewed]

## 472F CheckTcmMessages_MM
Automatic transmission: watches for CCD messages from the transmission controller. When
TcmMessageTimeout runs out it reports $D7E3 (code 66, P1698) and falls back to default values.
[reviewed]

## 47A3 CcdTx_ScaleBatteryVolts
Scales the battery voltage for the CCD message, with the learned BatteryVoltsTrim. [reviewed]

## 4949 O2_ValidSignal_OutsideMiddleRange
O2 sensor signal outside the middle range: closed loop starts, unless the ECU tests the sensor
heater circuit at that moment (OutputBits2 bit 0). [reviewed]

## 4953 O2_InvalidSignal_InMiddleRange
O2 sensor signal inside the middle range before closed loop: delays the start of closed loop with
the limits O2TLMH and O2TLML and the time O2TIME. [reviewed]

## 4972 O2_StopUsingFeedback
Open loop: clears the short-term trim and its ramp counter. [reviewed]

## 497C O2_UsingFeedback
Closed loop. Goes back to open loop when the signal stays in the middle range too long
(FuelSystemStatus 8). Finds the side of the switching point (separate limits for the O2 response,
catalyst and secondary air monitors) and decides whether the long-term trim may learn: rpm, MAP and
coolant limits, no transient fuel and no running monitor. [reviewed]

## 4A95 SwitchOrStayOpenLoop
Sets FuelSystemStatus: 2 closed loop, 4 open loop because of the driving condition. Counts the
switches of the downstream and upstream O2 sensors for the catalyst monitor and handles a switch of
the upstream sensor. [reviewed]

## 4B27 O2HasNotToggled
The upstream O2 sensor has not switched since the last pass: continues the ramp. [reviewed]

## 4B7B WorkWithPrimaryRamp
First ramp of the short-term trim: picks the ramp cell by rpm and MAP and steps the trim by the ramp
value. [reviewed]

## 4C04 WorkWithSecondaryRamp
Second ramp: larger steps when the sensor stays on one side longer. [reviewed]

## 4C1B O2_FullThrottle
Second ramp timer not yet expired: no change. [reviewed]

## 4C1F O2_SensorStuckOnOneSideTooLong
O2 sensor on one side for too long: restarts the ramp timer and takes the step value. [reviewed]

## 4C24 O2StoreFeedbackLimited
Adds the step to the short-term trim and limits it to O2LIMH and O2LIML. [reviewed]

## 4C34 DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1
Limit check of the short-term trim for the case without overflow. Then the secondary air and EGR
monitor limits are applied before the value is stored. [reviewed]

## 4C68 DontUpdateO2FeedbackCount
Common return without a trim change. [reviewed]

## 4DBE AdaptiveCell_SelectNotIdle
Selects the adaptive fuel cell when the engine is not at idle: MAP column (limits up to LC4E3 with
hysteresis DLTMAP) and rpm row (R1 with DLTRPM). On a change of cell restarts the cell timer and the
cylinder trim phase. The result is PointerIntoAdaptiveMemory. [reviewed]

## 4E5C AMTimer_EngineRunning
Engine running: counts the timer that holds back closed loop and learning down every 256 loops, once
coolant is above AMTEMP. [reviewed]

## 507A OutputErrorCodes
DRB command $10: sends the stored fault list, one byte per call, then $FE and the checksum.
[reviewed]

## 50A5 OutputErrorBits
DRB command $11: sends the two faults that are maturing (FaultMaturingSlot0, then
FaultMaturingSlot1). [reviewed]

## 50B6 SetupHiSpeedDataTransfer
DRB command $12: answers and switches the SCI to 62500 baud for fast logging. [reviewed]

## 50C8 DRB_Return
DRB command without function. [reviewed]

## 50C9 SetupATM
DRB command $13: starts actuator test number n (parameter up to $40). Only with a stopped engine.
Test numbers without an output are answered with zero. [reviewed]

## 50F7 ATM_SerialOut
Actuator test number without an output: clears the test number and answers zero. [reviewed]

## 50FD SendDiagnosticDataToSCI
DRB command $14: sends one live data value by ID. IDs below $40 come from the pointer table at
$4F39, IDs from $40 on from the handler table at $4FC5. ID $10 also starts the minimum idle air mode
(BitFlags6B bit 4), only with a closed throttle and no gear engaged. [reviewed]

## 511F DrbStream_Stop
Ends the current DRB command. The code after it looks up a live data ID. [reviewed]

## 5146 SCI_ReadAdcPE0
Live data $40: starts an A/D conversion of channel PE0 (MAP) and sends the raw result. [reviewed]

## 5157 SCI_Speed
Live data $41: vehicle speed. [reviewed]

## 5163 SCI_O2SensorVolts
Live data $42: O2 sensor state, $FF rich, middle value or low value by O2HIGH and O2LOW. [reviewed]

## 5177 SCI_DSO2SensorVolts
Live data $4A: downstream O2 sensor state, same format. [reviewed]

## 518C SCI_ManifoldVacuum
Live data $45: manifold vacuum (barometric pressure minus MAP). [reviewed]

## 5193 SCI_TPSOverMin
Live data $46: throttle above the lowest value of this session. [reviewed]

## 51A1 SCI_Advance
Live data $47: spark advance. [reviewed]

## 51AD SendECUIDToSCI
DRB command $15: sends the byte at a 16-bit address. Reading $B600-$B7FF waits until no EEPROM write
is running. [reviewed]

## 51CC SendConstValues
DRB command $16: sends a constant from the identification block or the EEPROM. [reviewed]

## 525F SerialOutputZero
Sends a zero byte on the SCI. [reviewed]

## 5260 SerialOutput1a
Waits for the SCI transmitter and sends A. [reviewed]

## 5269 ClearErrorCodes
DRB command $17: clears the fault codes. Refused with a running engine. Needs repeated requests
before it erases, answers $E0 when done and $FF before that. [reviewed]

## 5293 SwitchTest
DRB command $1A: sends one of six input or output bytes by number. [reviewed]

## 52A7 SwitchTest1_SwitchInputs
Switch test 1: SwitchInputs. [reviewed]

## 52AB SwitchTest2_OutputDrivers
Switch test 2: OutputDriverBits. [reviewed]

## 52AF SwitchTest3_OutputBits2
Switch test 3: OutputBits2. [reviewed]

## 52B3 SwitchTest4_Port400
Switch test 4: the port at $0400. [reviewed]

## 52B8 SwitchTest5_CruiseSwitches
Switch test 6: CruiseSwitchFlags. [reviewed]

## 52BC InitByteModeDownload
DRB command $1B: switches the SCI handler to code download. [reviewed]

## 52C3 DRB_ResetEMR
DRB command $1C: queues one EEPROM write (offset, value) in DRBOffsetStored_HB/LB. Answers $E2, or 0
when a write is pending. [reviewed]

## 52DF DRB_UseRAMForSpecialProgramRoutine
DRB command $1D: writes a byte into RAM at $0000 plus offset. [reviewed]

## 52E4 DRB_UseRAM2ForSpecialProgramRoutine
DRB command $1E: writes a byte into RAM at $0438 plus offset. [reviewed]

## 52E9 DRB_WriteProgramBuffer
DRB command $1F: writes a byte of a RAM program into DrbRamBuffer. The first byte of a new block is
set to $FF first. [reviewed]

## 5312 DRB_RunProgramBuffer
DRB command $20: checks length and sum of the RAM program in DrbRamBuffer (the last byte must be
$39, RTS) and starts it. [reviewed]

## 535C DRB_SetTimingMode
DRB command $21: parameter 0 ends and any other value starts the basic timing mode (BitFlags6B bit
5). Answers 1 accepted, 2 throttle open, 3 gear engaged. [reviewed]

## 537E DRB_SendWordValue
DRB command $22: sends a 16-bit value, high byte then low byte: 1 engine speed, 2 injector pulse
width, 3 target idle speed. [reviewed]

## 53AB DRB_ResetLearnedValues
DRB command $23, engine stopped only: 1 clears the fault codes, 2 clears the adaptive fuel cells and
cylinder trims, 3 resets the idle valve position counter, 4 resets the lowest throttle value to
MTHRMX, $0B clears the learned camshaft offset in EEPROM ($B61D). Answers $F0 when done, 2 when an
EEPROM write is running, 1 for an unknown number. [reviewed]

## 54E4 DRB_OverrideOutput
DRB command with output override: parameter 1 selects the output (1 purge, 3 secondary air, 4 EGR),
parameter 2 the state (0 normal, 1 on, 2 off). A timer ends the override. [reviewed]

## 5519 DrbOverrideTimeout_MM
Counts DrbOverrideTimer. After $AE steps without a new command the output override ends. [reviewed]

## 554F ATM_FanRelay
Actuator test 8: radiator fan relay A on and off. [reviewed]

## 555A ATM_FanRelayA_Only
Actuator test $2E: radiator fan relay A on and off. [reviewed]

## 5567 ATM_FanRelaysAB
Actuator test $2F: both radiator fan relays on and off. [reviewed]

## 5580 ATM_TccSolenoid
Actuator tests $0F and $17: torque converter clutch output (OutputBits2 bit 5). [reviewed]

## 558B ATM_ASDRelay
Actuator test $0A: ASD relay on and off, coil outputs forced off. [reviewed]

## 55A0 ATM_AsdRelayOn
Actuator test $40: ASD relay on without cycling. [reviewed]

## 55A5 ATM_FuelPumpRelay
Actuator test $33: fuel pump relay on and off, coil outputs forced off. [reviewed]

## 55BA ATM_FuelPumpRelayOn
Actuator test $1C: fuel pump relay on without cycling. [reviewed]

## 55BF ATM_SecondaryAir
Actuator test $15: secondary air pump output (OutputDriverBits bit 5). [reviewed]

## 55CA ATM_EgrSolenoid
Actuator test $10: EGR solenoid. [reviewed]

## 55D5 ATM_ACClutchRelay
Actuator test 9: A/C clutch relay. With CONFIG bit 7 the radiator fan runs as well. [reviewed]

## 55EC ATM_SCServoSolenoid
Actuator test $0C: both speed control solenoids in a vacuum, hold, vent sequence. [reviewed]

## 55FF ATM_SCSolenoid_Bit6
Actuator test $1A: speed control solenoid on OutputDriverBits bit 6. [reviewed]

## 560C ATM_SCSolenoid_Bit7
Actuator test $1B: speed control solenoid on OutputDriverBits bit 7. [reviewed]

## 5616 ATM_SetOutputBits_PIA_B
Stores A in OutputDriverBits. [reviewed]

## 5619 ATM_PurgeSolenoid_Dummy
Actuator test $0B: empty here. The purge routine ControlPurgeSolenoid_MM sees the test number and
gives 50 % duty. [reviewed]

## 561A ATM_AllSolenoidsRelays
Actuator test $14 (and $18): all solenoids and relays together, including the idle valve and the
alternator field. [reviewed]

## 5653 ATM_GeneratorField
Actuator test $0D: alternator field on and off ($0400 bit 2 with the latch pulse on $0402 bit 2).
ASD relay on. [reviewed]

## 5679 ATM_Tachometer
Actuator test $0E: toggles the tachometer output. [reviewed]

## 5682 ATM_AISMotorOpenClose
Actuator test 7: idle valve between positions $10 and $70. [reviewed]

## 568D ATM_IgnitionCoil1
Actuator test 1: ignition coil on OC5, one spark every 128 loops, 7 ms dwell. [reviewed]

## 56AA ATM_IgnitionCoil2
Actuator test 2: ignition coil on OC3, one spark every 128 loops, 7 ms dwell. [reviewed]

## 56C7 ATM_InjBank1
Actuator test 4: injector with the pulse register at $0430. [reviewed]

## 56CC ATM_InjBank2
Actuator test 5: injector with the pulse register at $042C. [reviewed]

## 56D1 ATM_InjBank3
Actuator test 6: injector with the pulse register at $0428. [reviewed]

## 56D6 ATM_InjBank4
Actuator test $1D: injector with the pulse register at $0424. The common part writes a 2 ms pulse (500 counts)
every 128 loops. [reviewed]

## 5741 FlashFaultCodes_MM
Flash codes on the warning lamp at key-on: shows the stored codes as two-digit blink groups, with
its own state byte. [reviewed]

## 5945 CheckLinkReply_HighByte
Checks the high byte of the link chip reply, one output bit per loop (table $5861/$5871). Skipped
during the heater test, below $A2 battery volts and at key-off. [reviewed]

## 597E CheckLinkReply_LowByte
Checks the low byte of the link chip reply (tables $5881 and $5891). [reviewed]

## 59B9 CheckLinkReply_FanRelayB2
Link reply check: second radiator fan relay of the hardware variant with CONFIG2 bit 5 (code 35).
[reviewed]

## 59C2 CheckLinkReply_Stepper
Link reply check: idle valve driver, bits 0-3. Needs two readings in a row. [reviewed]

## 59DA CheckLinkReply_FanRelayB
Link reply check: fan relay B, only with CONFIG2 bit 6. [reviewed]

## 59EA CheckLinkReply_TccSolenoid
Link reply check: torque converter clutch solenoid. [reviewed]

## 59FD CheckLinkReply_Purge
Link reply check: purge solenoid (code 31, P0443). Sets the fault flag in IPL2 storage bit 5.
[reviewed]

## 5A0C CheckCompanionChip_Unused
Companion chip check: when LinkStatusFlags bit 2 is set, reports $D703 (code 53, P0605) and pulses
$0409 bit 3. Not reached in B4CC. [reviewed]

## 5A86 CheckOutputDriver_AcClutch
Output driver check: A/C clutch relay. Skipped in the first 10 loops, with the engine stopped, or
when the pressure switch explains the open circuit. [reviewed]

## 5AB9 CheckOutputDriver_Return
Output driver check: common return. [reviewed]

## 5ABA CheckOutputDriver_Egr
Output driver check: EGR solenoid. [reviewed]

## 5AC8 CheckOutputDriver_FuelPumpRelay
Output driver check: fuel pump relay. [reviewed]

## 5ACF CheckOutputDriver_AsdRelay
Output driver check: ASD relay. [reviewed]

## 5AD6 CheckOutputDriver_SecondaryAir
Output driver check: secondary air pump output (code 36, P0412). [reviewed]

## 5AE4 CheckOutputDriver_FanRelayA
Output driver check: radiator fan relay A. The descriptor depends on CONFIG2 bit 5. [reviewed]

## 5BDD StoreFlashCodeInList
Puts the descriptor number of a new fault (not its flash code) at the front of the stored fault list
($001B-$0022), removes an older copy and shifts the key-on counters. [reviewed]

## 5C2F ProcessErrorBits_WorkWithData_MM
Reports the faults that the interrupts left in CrankFaultRequests: for each set bit, takes the
descriptor from the table at $57F6 and sets the matching flag in IPL1 storage. [reviewed]

## 5C7E SimulateMapReadingFromTps
Substitute MAP value from throttle and engine speed, used when the MAP sensor has failed. [reviewed]

## 5CA4 CheckForBadMAP
Returns the default MAP voltage during the first passes after a start while the MAP signal is not
trusted. [reviewed]

## 5CC0 IncrementBadMAPCounter_MM
Counts BadMAPCounter up every 16 loops while the engine runs. At the threshold the MAP default is no
longer needed. [reviewed]

## 5CDD CheckForErrorsAndSetCodes_MM
Charging fault, voltage too high: battery more than $10 above target reports $D513. [reviewed]

## 5D0E IncrementBatteryVoltsOKCounter_MM
Counts BatteryVoltsOKCounter while the battery voltage is in the low window. At its limit the charge
lamp request (SystemStatusFlags bit 0) is set. [reviewed]

## 5D45 CheckIfCheckEngineLightShouldBeOn_MM
Decides the malfunction lamp: lamp test at key-on, flash code display, the misfire flasher, and the
stored OBD-II lamp request (ObdStatusFlags bit 7). [reviewed]

## 5DF0 UpdateErrorTimersAndPossiblyClearErrors_MM
Counts the maturing faults and the fault clear timer every 256 loops. Once per start it counts the
key-on counters that erase old codes. [reviewed]

## 5E44 CheckVehicleSpeedSensor_MM
Vehicle speed sensor check (code 15). With a warm engine, a gear engaged, an open throttle and the
engine speed above the limit from MAP (table LCD94) the car must move. If there is no vehicle speed
it reports ErrBytes_CODE15 and sets IPL2 storage bit 3. Runs every 32 loops after the first $0B x
2.75 s. [reviewed]

## 5E95 VerifyOperationOfFuelInjectorDrivers_MM
Checks the injector drivers after each pulse: waits until all injectors are off ($0401 bits 4-7), then
expects the "turn-off seen" event ($0410 bit 2). Without it the injector named by InjectorFaultIndex is
reported. [reviewed]

## 5F3B VerifyOperationOfMapSensor_MM
MAP sensor checks: no change from barometric pressure while running (code 13), and voltage above
MAPHIG or below MAPLOW (code 14). [reviewed]

## 5FC3 ResetErrorCodeIfTimerExpired
Counts FaultClearTimer for the fault number in A. When it runs out the fault flag is cleared.
[reviewed]

## 5FD7 SELECT_ERROR_BIT_POSITION_ROUT
Turns the fault number in A into a bit mask and clears that bit in the IPL1 storage byte. [reviewed]

## 600E TrackLowFuelLevel_SM
Remembers a nearly empty tank in LowFuelState bit 2 and takes back the check-engine lamp that was lit in that time. [reviewed]

After refuelling the car must drive LCEA8 x 65536 speed pulses (2 = 16 miles), or the engine is started again; then ObdStatusFlags bit 7 (lamp) and the stored conditions of confirmed misfire
and fuel system faults are cleared. A fault of the sensor itself ends the watch.

## 607B CheckFuelLevelNoChange_SM
Fuel level sensor: no change over miles, code 42, descriptor $D99B. [reviewed]

LowFuelDistance counts only while the tank reads nearly empty. It is cleared as soon as the reading moves: more than LCEA6 between two readings, more than LCEA7 since the start, or
below LCEA4. At LCEA5 x 65536 speed pulses (22 = 180 miles) the fault is reported and the level is ignored from then on (SystemStatusFlags bit 3), so a stuck sender does not
stop the OBD-II monitors for ever.

## 60DA CheckFuelLevelVoltsLow_SM
Fuel level sensor voltage too low for the battery voltage (tables LCEAA, LCEB8): code 42, descriptor $D98B. [reviewed]

## 6122 CheckFuelLevelVoltsHigh_SM
Fuel level sensor voltage too high for the battery voltage (tables LCEB1, LCEBF): code 42, descriptor $D993. [reviewed]

## 6162 CalculateMaxRPMxMaxMAPFraction_MM
Calculated load for OBD-II: engine speed relative to REVLMT6 times MAP relative to barometric
pressure. [reviewed]

## 634F Set_ErrorBits_16_MM
Coolant did not reach LC474 within LC475 after the start: reports $D8E3 (closed-loop temperature not
reached). [reviewed]

## 6385 IncrementOrClearDiagFaultCounter_SM
Idle valve check: with the car standing and a warm engine, an engine speed that stays away from the
target by more than LE000 counts up to a fault. [reviewed]

## 64EA CheckGeneratorFieldFeedback_SM
Alternator field output check: toggles the field output, reads it back on $0400 bit 2 and compares
it with the command. A mismatch reports $D53B (code 41). [reviewed]

## 6555 CheckParkNeutralSwitch_MM
Park/neutral switch check, first part: counts engine events out of gear and reports $D873.
[reviewed]

## 6579 IncrementOrClearNormalOpCounter_SM
Park/neutral switch check: the car drives under load above LCDA9 while the switch still says park.
After LCDAE passes reports $D873. [reviewed]

## 65CD CheckPowerSteeringSwitch_SM
Power steering pressure switch check: switch closed while the car drives fast reports $D87B (P0551).
[reviewed]

## 65FB VerifyOperationOfThermostat_MM
Thermostat check: coolant stays below TDAGTP after HOTIME of driving, reports code 17. [reviewed]

## 6632 VerifyOperationOfASDRelayAndO2Sensor_MM
ASD relay check (code 42, no supply sensed) and O2 sensor checks: signal in the middle too long
(code 21) and shorted high (codes at $D6D3 and $D8D3). [reviewed]

## 676B AltSerialComsRoutine
Serial link of the development calibration mode, only with LD03E set. Accepts commands that change
the debug values at $04BF-$04C3. [reviewed]

## 6865 DebugMode_EnterFastSerial
Development mode: starts the fast serial link. [reviewed]

## 6887 DebugMode_SparkOverride
Development mode: replaces the spark advance with DebugTemp0 when DebugRAM bit 1 is set. [reviewed]

## 699B ReadPreviousOdometerEntry
Reads the odometer entry before the one with offset B in the EEPROM ring at $B600 and returns it
plus one. Not reached in B4CC. [reviewed]

## 69AF EepromWriteStep_MM
Writes one byte to the internal EEPROM. The request is in DRBOffsetStored_HB (offset from $B600) and
DRBOffsetStored_LB (value) with BitFlags72 bit 0. Every second loop does one step: erase, program or
compare. Holds key-off until the write is finished. A write that does not stay reports $D66B.
[reviewed]

## 6B0A EGR_ResetEGRVars
EGR monitor: starts a test, copies the filtered trim. Not reached in B4CC. [reviewed]

## 6B1D EgrMon_Accumulate
EGR monitor: accumulates MAP, throttle, rpm and trim limits during the test and decides pass or fail
at the end. Not reached in B4CC. [reviewed]

## 6B91 EgrMon_FailedPass
EGR monitor: counts a failed test. After LCB5B failures the monitor has failed. Not reached in B4CC.
[reviewed]

## 6BC3 ByteModeDownload_SM
Code download, SCI handler: a five-byte key sequence ($F8 $F9 $FB ...) opens the block and byte
modes. [reviewed]

## 6C36 DownloadHandler_Start
Code download, byte mode: collects the address and data bytes. Values above $B800 go to the external
flash, others to RAM. Not reached in B4CC. [reviewed]

## 6CC4 ExternalFlashWriteByte
Flash byte program sequence ($D555/$AAAA unlock, $A0) that is copied to RAM and run there. The code
after it is the block transfer. [reviewed]

## 6D56 Download_ResetState
Code download: clears the state and leaves download mode. [reviewed]

## 6D5C EchoSerialData
Echoes the received SCI byte. [reviewed]

## 6D66 Download_CheckAddress
Code download: checks the address. Refuses $B600-$B7FF and addresses below $1200. [reviewed]

## 6DB7 TransFuel_CalculateIncreasingMAPTransientFuel
Transient fuel, MAP rising: enrichment from the MAP change above MAPTRG times the coolant factor
LC307. [reviewed]

## 6DD8 TransFuel_CalculateDecreasingMAPTransientFuel
Transient fuel, MAP falling: lean-out factor for deceleration by coolant (LC328). Then the filtered
MAP is moved towards the current value. [reviewed]

## 6E59 TransFuel_IncludeTPSTransients
Transient fuel, throttle opening: adds the throttle change above POSTRG times the coolant factor
LC2F5. The larger of both parts is used. [reviewed]

## 6E9F TransFuel_CalculateDecreasingTPSTransientFuel
Transient fuel, throttle closing: lean-out factor by coolant (LC316) with hysteresis. [reviewed]

## 6ED8 TransFuel_ClearLeanOutFactor
Transient fuel: no throttle lean-out. [reviewed]

## 6ED9 TransFuel_StoreLeanOutFactor
Transient fuel: combines the MAP and throttle lean-out factors, updates the throttle average, stores
the pulse width and calculates the extra fuel for idle valve moves. [reviewed]

## 7038 ThrottleFlooredWhileStarting_UnloadFuel
Clear flood: full throttle while cranking gives no fuel. [reviewed]

## 7069 Cutout_SpeedIsBelow128Mph
Fuel cut: overboost, engine speed and vehicle speed limits. BitFlags69 bit 2 means fuel is cut.
[reviewed]

## 7092 ShutOffEngineForThisRotation
Fuel cut: cuts the fuel for this pass. [reviewed]

## 709C Cutout_BeginOverboostTimerCountdown
Overboost: MAP below barometric pressure plus MPSHFT, reloads the delay TRNTIM. [reviewed]

## 70B6 Cutout_SetOBCodeAndShutdown
Overboost lasted too long: reports $D51B (code 45) and cuts the fuel. [reviewed]

## 70D0 Cutout_CheckRevLimiters
Engine speed limit: chooses the limit from the fault state, throttle and MAP (REVLMT2, REVLMT4,
REVLMT6). [reviewed]

## 70F0 Cutout_ThrottleSensorOK
Engine speed limit with a good throttle signal: above about 75% of barometric pressure REVLMT4
applies, otherwise REVLMT6. [reviewed]

## 7101 Cutout_CheckRevLimitingValues
Engine speed and vehicle speed limit check, above SPDRPM also SPDLMH. [reviewed]

## 7128 Cutout_CheckMPHLimitingValues
Deceleration fuel cut: needs rpm above DFRPM2, speed above DFS20M, warm engine, run time, low MAP
and no sensor fault. [reviewed]

## 7165 Cutout_UseHysteresisToDetermineWhenToTurnFuelBackOn
Fuel is cut: decides when it comes back, with lower limits than for the cut. [reviewed]

## 71BF Cutout_TurnFuelBackOn
Fuel comes back. [reviewed]

## 71CB Cutout_BeginOverboostTimerCountdownAgain
Overboost while fuel is cut: reloads the delay. [reviewed]

## 71EC Cutout_DetermineLimpModeCutoutRPM
Fuel is cut by a limiter: comes back when engine speed and vehicle speed are below the lower limits
(REVLMT1, 3, 5, SPDLML). [reviewed]

## 743E PTESaveFractionToThrottleFactor
Part throttle enrichment: takes B as the enrichment factor. [reviewed]

## 743F PTEStoreThorttleFactor
Stores the enrichment factor and clears a lean short-term trim while it is active. [reviewed]

## 744A PTELookupLatency
Injector dead time from battery voltage (LBEA5). Then chooses the injection timing code
(InjTimingCode_Next) from coolant, rpm band and MAP band, with hysteresis, table LBD91. The rest of
the routine sums the fuel factors. [reviewed]

## 783B ColdStartTempCompensation
Adds a table value (LBE8A over A) to the coolant temperature, limited to RUNLMT. Nothing calls it.
[reviewed]

## 7870 THROTTLE_PRESSED1
Throttle open: no DRB set-up enrichment. [reviewed]

## 7871 LOAD_FUELENRICHVAR
Stores the enrichment of the DRB set-up modes and clears the short-term trim. [reviewed]

## 7886 HotHighRpmTimer_Update
Hot engine timer: counts HotHighRpmTime_HB up while coolant is above LC0B5 and rpm above LC0B6, and
down again after the hold time LC0B9. Above LC0B7 full-throttle fuel gets an extra amount.
[reviewed]

## 8059 CheckCamCrankAlignment_SM
Compares the camshaft sensor with the crankshaft: measures the angle of the cam edge, learns the
offset in EEPROM ($B61D) and reports P1390 (timing belt skipped), P1391, P0340 or P0335. Runs in a
sub-loop. [reviewed]

## 82D5 CrankFuel_ToCommonEnd
Crank interrupt, coil part: the engine turns too slowly for scheduling, jumps to the common end. Not
reached in B4CC. [reviewed]

## 8B35 LOAD_MAX_INJ_PULSEWIDTH
Limits the injector pulse width to the maximum. [reviewed]

## 8B48 TransitionFromStartToRunComplete
End of the change from starting fuel to running fuel. [reviewed]

## 8D1F CylinderCutPattern
Fuel return after a cut: gives the cylinder pattern (table LC55F) from the rpm error and
FuelReturnEvents, so that the cylinders come back one after another. [reviewed]

## 9F8E FindCyl1Trim
Cylinder trim 1: compares the learned trim with its cell and sets the limit flag. Not reached in
B4CC. [reviewed]

## 9FB3 FindCyl3Trim
Cylinder trim 3: compares the learned trim with its cell and sets the limit flag. Not reached in
B4CC. [reviewed]

## 9FDB IncludeCylTrimWithAdaptiveCells
Key-on: combines the cylinder trims with the adaptive cells, limits the cells, and prepares the trim
ramp for a cold engine (CylTrimRampA/B, LC4F6-LC4F8). [reviewed]

## A0D0 LimitAdaptiveCell
Limits one adaptive cell (index B) to at most A. [reviewed]

## A0DB CalculatePurgeFlowFactors
Purge: air flow index from pulse width and rpm (PurgeAirFlow), base duty from LC8F4 and a vacuum
factor from LC907. Not reached in B4CC. [reviewed]

## A2D3 EvapMon_Abort
Purge flow monitor: conditions lost, ends the test without a result. Not reached in B4CC. [reviewed]

## A302 EvapMon_FailedPass
Purge flow monitor: no reaction to full purge duty. After LCD49 tests in a row the monitor has
failed. Not reached in B4CC. [reviewed]

## A61C FuelSysLean_FailedPass
Fuel system monitor, lean: counts a failed test, saves the engine conditions and sets the fault
bits. Not reached in B4CC. [reviewed]

## A685 PTU_Main
Torque converter lock-up: remembers MAP for the change check. [reviewed]

## A696 PTU_CheckThrottleForLock
Lock-up: needs an open throttle, warm engine, gear engaged and a minimum speed. [reviewed]

## A6C2 PTU_CheckMAPThresholdsForLock
Lock-up: a fast MAP drop or rise releases the clutch. [reviewed]

## A6EB PTU_SetPTUBits
Lock-up released (OutputBits2 bit 5 set). [reviewed]

## A728 PTU_LookupPTUParam
Lock-up: loads the hold counter by vehicle speed (PTUCNL or PTUCNH). [reviewed]

## A73C LookupTableFromVehSpdAndCompareToTPS
Lock-up: compares the throttle with a table over vehicle speed. [reviewed]

## A86C STORE_SPARK_ADV
Stores the idle spark advance. [reviewed]

## A870 SparkAdvance_BadO2
Idle spark: no correction from the O2 trim. [reviewed]

## A89E ClearKnockVoltsAvgCounter
No spark correction from the engine speed change. [reviewed]

## A97A CheckForOtherRetardFactors
Spark: retard for a fast throttle opening when the knock learning is at zero (limits MAPLM1, RPMRT1,
TPSLM1, table LBC18). [reviewed]

## A9B2 CheckForTPSRetard_NoAR
Spark: the same retard when knock retard has been learned (limits MAPLM2, RPMRT2, TPSLM2, table
LBC27). [reviewed]

## A9E0 StoreRetardValue
Stores the sum of the retard terms. [reviewed]

## A9E2 CheckRetardFromSpeed
Spark: retard at high load over vehicle speed (table LBD6A, only above MAP RTSPMP). Subtracts all
retard terms. [reviewed]

## AA15 CheckConditionsForDeltaRPMRetard
Spark: smooths driveline shocks. A fast rise of engine speed for the current gear (SpeedToRpmRatio)
starts a retard that depends on rpm, MAP and coolant, and then fades out. [reviewed]

## AB68 StoreKnockVoltsAvgCounter
Adds the engine speed correction and, at idle, the rest of the idle valve step (IdleStepResidue) to
the spark advance. [reviewed]

## AB82 CheckAndSetMinSparkAdvance
Limits the spark advance and stores it in CalculatedSparkAdvance. [reviewed]

## ABC5 CalculateSparkScatter
Idle spark control: spark correction from the rpm error, one table for each sign and gear state.
[reviewed]

## ACBD CoilDwellDecay_SM
Lets the dwell time of one coil fall by 2 counts per pass, alternating between CoilDwellTime_A and
CoilDwellTime_B. [reviewed]

## AFF0 ReadVssPin
Reads the vehicle speed sensor pin and compares it with the selected edge. [reviewed]

## B12E DetermineNumberOfOverflowsBetweenSpeedoPulses_MM
Counts timer half-overflows between vehicle speed pulses. The result limits a speed value when the
car stops. [reviewed]

## B14A ControlCruiseServo1_MM
Counts the idle feedback delay down. Then chooses between the rolling idle states by vehicle speed:
MPHREF for the automatic, AISMPH and RPMDLT for the manual gearbox. [reviewed]

## B290 ControlSecondaryAir_MM
Secondary air pump output (OutputDriverBits bit 5): windows for coolant, MAP and rpm with hysteresis
(LCAB6-LCAC5), run time from LCABB, LCABC or LCABD. The DRB can override it. [reviewed]

## E2B7 UpdateBatteryAndAmbientTemp_SM
Battery temperature and ambient temperature: range checks (code 44 at $D71B), conversion with table
TMPAMB, steps of at most $10 per pass. [reviewed]

## E432 StoreCoolantTempValue
Stores the filtered coolant temperature. [reviewed]

## E4F4 StoreChargeTempValue
Stores the filtered charge temperature. [reviewed]

## E52C CheckThrottle_BadTpsSignal
Throttle sensor out of range: reports code 24 (high or low). [reviewed]

## E53C CheckThrottle_ErrorAlreadyFlagged
Throttle sensor failed: substitute value from MAP and barometric pressure. [reviewed]

## E580 CheckThrottle_AtFullThrottle
Wide open throttle flag. Then the lowest throttle value of the session is set at start and slowly
corrected. [reviewed]

## E627 CheckThrottle_AtIdle
Throttle just closed: loads the idle feedback delay. [reviewed]

## E64D CheckThrottle_VehicleSpeedStillAboveDecelIdle
Throttle closed with the car still moving: longer feedback delay. Then the self-calibration of the
lowest throttle value while the brake is applied. [reviewed]

## E68E UpdateGearSwitch_MM
Gear switch of the automatic transmission: SwitchInputs bit 5 set means a gear is engaged
(BitFlags_GearSwitches bit 3). After a change it waits for the transmission controller to report the
gear or for a coolant-dependent time (LC5EC, LC5FB) and starts the timers for idle and spark. Manual
gearbox (CONFIG bit 5 clear): the flag stays clear. [reviewed]

## E72A GearSwitch_UpdateHoldTimer
Loads GearChangeHoldTimer and sets BitFlags67 bit 1 when the input at $040E bit 0 is low. Not
reached in B4CC. [reviewed]

## E74F DebounceAcAndPowerSteeringSwitches_SM
Debounces the A/C request switch ($0409 bit 2, polarity by CONFIG2 bit 5), the pressure cut-out with
hysteresis LC8E1-LC8E4, and the power steering pressure switch (SwitchInputs bit 7, limit LCDB0).
[reviewed]

## EA9C TestAToXPlus3
Table helper for monitor conditions: tests the bits of A in the condition record. Not reached in
B4CC. [reviewed]

## EA9F ToggleBitsAbyXPlus3
Table helper: takes the masked bits that are not set. Not reached in B4CC. [reviewed]

## EAA4 SetAllLessThanXPlus3
Table helper: true when A is not above the limit in the record. Not reached in B4CC. [reviewed]

## EAAF SetAllGrtrThanXPlus3
Table helper: true when A is not below the limit in the record. Not reached in B4CC. [reviewed]

## EC18 ObdCountGoodTrip
OBD-II: counts a trip without a new emission fault. Three such trips switch the lamp off. Not
reached in B4CC. [reviewed]

## EC31 ObdClearGoodTrips
OBD-II: clears the count of good trips. [reviewed]

## EC3B ObdMisfireSelectCode
OBD-II misfire: chooses the code for one cylinder or for several cylinders (P0300) from
MisfireCylConfirmed. Not reached in B4CC. [reviewed]

## ECBC EraseErorrCodes
Clears the stored codes and the freeze frame. Not reached in B4CC. [reviewed]

## ED1B ClearXtoXPlus3
Clears three bytes of a similar-conditions record. [reviewed]

## EEB9 ObdTestTripResult
OBD-II: carry set when the monitor of the record in Y has finished with the result that the lamp
logic needs. Not reached in B4CC. [reviewed]

## F05E ControlCruiseServo0_MM
Cruise control switches: chooses the voltage table for the switch ladder by CONFIG2, needs four
equal readings and jumps to the switch handler. [reviewed]

## F0B0 CruiseSwitch_Off
Cruise switch: control switched off. [reviewed]

## F0B8 CruiseSwitch_SetCoast
Cruise switch: set / coast (1.94 to 3.20 V). Clears CruiseSwitchFlags bits 1 to 3; bit 1 clear means
that the button is held. [reviewed]

## F0C1 CruiseSwitch_ResumeAccel
Cruise switch: resume / accelerate (3.20 to 4.14 V). Sets CruiseSwitchFlags bits 1 and 2. [reviewed]

## F0CD CruiseSwitch_Cancel
Cruise switch: cancel. Sets CruiseSwitchFlags bits 1 and 3. [reviewed]

## F0D9 CruiseSwitch_OnOffButton
Cruise switch: on/off button, changes the state at each press. [reviewed]

## F101 CruiseSwitch_NoButton
Cruise switch: no button. Then the main cruise control: SpeedToRpmRatio, the reasons to switch off
(CruiseOffReason holds the reason), driver faults, set, resume, coast and accelerate. [reviewed]

## F62E CruiseScaleSaturate
Cruise control: doubles a signed value with saturation. [reviewed]

## F7AB CruiseErrorToDuty
Cruise control: servo duty from the speed error and its change (two table look-ups). Then the vacuum
and vent solenoid outputs. [reviewed]

## F851 CruiseInitialDuty
Cruise control: starting duty from the set speed (LCA0E), engine vacuum (LCA1D) and the learned
offsets at $002A and $002B. [reviewed]

## F8DD FactoryBreakInMode_MM
Factory mode of a new controller: counts starts in EEPROM ($B613), leaves the mode after 7 starts or
$5D passes with the A/C running, and writes the end marks through the EEPROM writer. Also reads the
battery voltage trim from $B7E0/$B7E1. [reviewed]

## F991 ResetAverageValues_MM
With a stopped engine recalculates the engine speed from the time since the last cam pulse. For the
misfire monitor updates the crank wheel correction factors RpmScaleA and RpmScaleB. [reviewed]

## FA87 CalculateVehicleSpeedOrEngineRpms
16-bit division helper: (constant in D:X) divided by the period at Y, limited to $FFFF. Gives engine
speed or vehicle speed from a period. [reviewed]

## FAF4 DetermineNumberOfOverflowsBetweenCamSensorPulses_MM
Counts timer half-overflows since the last cam pulse (TimerOverflowsBetweenCrankEvents). [reviewed]

## FBFA Lookup5ByteTable_Enter
Second entry of Lookup5ByteTable. Not reached in B4CC. [reviewed]

## FC3B FilterTPSbyB
First order filter for a 16-bit value at X with weight B. Not reached in B4CC. [reviewed]

## FC95 JumpTo_VarRevLimit_Return
Variable engine speed limit: no change. Not reached in B4CC. [reviewed]

## FC98 JumpTo_VarRevLimitOnNow
Variable engine speed limit: throttle sensor failed, use the fixed limits. Not reached in B4CC.
[reviewed]

## FC9E TPSandMAP_OK
Variable engine speed limit: chooses the base limit from MAP and throttle. Not reached in B4CC.
[reviewed]

## FCC7 StoreVariableRevLimit
Variable engine speed limit: MAP limit from rpm and throttle with coolant, alternator, A/C and power
steering terms. MAP above it for LCE76 passes means that the throttle is stuck or mis-read: limits
the engine speed and reports $D96B. Not reached in B4CC. [reviewed]

## FD84 TurnOffVariableRevLimit
Variable engine speed limit ends, counters cleared. Not reached in B4CC. [reviewed]

## FD95 TurnOnVariableRevLimitNow
Variable engine speed limit with a failed throttle sensor: limit by vehicle speed (table LCDC0). Not
reached in B4CC. [reviewed]

## FDD4 TurnOffVariableRevLimit2
Variable engine speed limit off ($FF). Not reached in B4CC. [reviewed]

## FDD9 VarRevLimit_Return
Common return. Not reached in B4CC. [reviewed]
