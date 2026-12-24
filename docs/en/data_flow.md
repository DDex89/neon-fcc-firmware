# From the sensors to the outputs

How a measured value becomes fuel, spark and air: which routine reads it, in which variable it is kept, who uses it and when. The formulas are in
[engine_control.md](engine_control.md), the variables with scale in [ram_map.md](ram_map.md), all routines in [code_map.md](code_map.md).

## Overview

```mermaid
flowchart LR
  subgraph IN[Inputs]
    CRK[Crank PA2, PA0]; CAM[Cam PA7]; MAP[MAP AN0]; TPS[TPS AN6]; T[Coolant, intake air AN4, AN5]
    O2[O2 sensor AN2]; KNK[Knock AN3]; VSS[Speed PA1]; BAT[Battery AN1]; SW[Switches, SPI]
  end
  subgraph IRQ[Interrupts, per crank edge]
    EV[Isr_TIC1_CrankEvent<br/>4 edges per cylinder]
    PW[CrankInterrupt_CalculateFuel]
    IGN[ScheduleIgnitionCoils]
    TICK[Isr_TOC1_Periodic, 1.9 ms]
  end
  subgraph LOOP[Main loop, 11 to 70 ms]
    FM[Fuel factors, closed loop]
    ADV[CalculateSparkAdvance_MM]
    IDL[Idle speed, valve]
    OUT[Relays, fan, A/C, cruise]
    DIA[Fault monitors, scan tool]
  end
  CRK --> EV; CAM --> EV; EV --> PW; EV --> IGN; MAP --> PW; KNK --> PW
  TPS --> FM; T --> FM; O2 --> FM; BAT --> FM; FM --> PW
  MAP --> ADV; T --> ADV; ADV --> IGN
  TPS --> IDL; VSS --> IDL; SW --> OUT
  PW --> INJ[Injector registers $0424-$0430]
  IGN --> COIL[Coils PA3, PA5]
  IDL --> TICK --> AIS[Idle valve, via companion chip]
  OUT --> TICK --> DRV[Output driver, companion chip]
```

Two speeds matter: the **pulse width** is calculated new for every cylinder from the MAP value of the same event; **spark advance and all fuel factors** come from the
main loop and are as old as its last pass.

## Inputs

| Signal | Read by | How often | Variable | Main users |
|---|---|---|---|---|
| Crank, rising edge | `Isr_TIC1_CrankEvent` | 4 per cylinder | `CrankEdgeTime_HB`, `EngineRpm_HB`, `CrankEventCounter` | everything |
| Cam, both edges | `Isr_PAI_CamPhase` | 4 per cycle | phase in `CrankEventCounter` | choice of the cylinder |
| MAP | phase 3 of the crank event, A/D scan AN0-AN3 | per cylinder | `MapVolts` -> `MapValue` | fuel, spark, idle, diagnostics |
| Barometric pressure | from MAP at key-on and at full throttle (`HandleBaroReadRequirement_MM`) | seldom | `BaroPressure` | fuel, idle valve, limits |
| Throttle | `A2DAndStoreTPS_and_CruiseVolts_MM` | every pass | `TpsVolts`, learned zero `MINTHR_LowestSessionTPS` -> `TPSOverMINTHR` | transient fuel, idle, full throttle |
| Coolant, intake air | A/D in sub-loop C, conversion and filter in sub-loop F (`CheckAndFilterCoolantTempSensor_SM`) | every 64 passes | `CoolantTemp`, `ChargeTemp` | all corrections |
| O2 sensor | same scan as MAP | per cylinder | `O2SensorVolts` | closed loop |
| Knock | end of the knock window, `Isr_TOC4_KnockSample` | per cylinder | `KnockVolts` | retard |
| Battery | `A2DAndStoreBatteryVolts_MM` | every pass | `BatteryVolts` | dead time, alternator |
| Vehicle speed | `Interrupt_SpeedometerSignal`, `DetermineNumberOfOverflowsBetweenSpeedoPulses_MM` | per pulse | `VehicleSpeed_HB` (1/64 mph), `VehicleSpeedScaled` (0.5 mph) | idle, cruise, limits |
| Brake, gear, power steering | companion chip, register `$48` | every link cycle | `SwitchInputs` | idle, cruise |
| A/C request | `$0409` bit 2 | every 2 passes | `BitFlags67` bit 2 | `ControlAirConditioning_MM` |

## One cylinder event

The four edges before every top dead centre call four handlers, always in this order:

| Edge | Angle | Handler | What happens |
|---|---|---|---|
| 0 | 69° BTDC | `CrankInterrupt_FallingEdge` | time between events, rpm limit, MAP plausibility, idle spark, coil events for this cylinder |
| 1 | 49° BTDC | `CrankInterrupt_HandleCamSensorRisingEdgeA` | injection of the cylinder whose turn it is |
| 2 | 29° BTDC | `CrankInterrupt_HandleCamSensorRisingEdgeB` | injection, counters |
| 3 | 9° BTDC | `CrankInterrupt_CalculateFuel` | rpm, A/D scan with MAP, knock window, new pulse width |

At 6000 rpm there are 0.55 ms from edge to edge and 3.3 ms from edge 3 to the next edge 0. The long calculation therefore sits in edge 3.

```mermaid
sequenceDiagram
  participant C as Crank edge 3
  participant F as CrankInterrupt_CalculateFuel
  participant M as Main loop values
  participant I as Injector register
  C->>F: 9° BTDC
  F->>F: EngineRpm, MAP from A/D
  F->>F: base = (MAP - MAPMIN) x DFPART x PRTTBL
  M-->>F: ThrottleEnrichmentFactor, BaseFuelModifier, SumOfFuelModifiers
  F->>F: + transient fuel, + idle valve fuel
  F->>I: pulse width + dead time, at the injection edge of the next cylinder
```

## One pass of the main loop

`MainSubLoop` calls its routines in this order; after it follows at most one sub-loop per pass.

| Block | Routines |
|---|---|
| Measuring | battery, throttle, baro, cranking fuel, gear switch, averages, rpm coordinate |
| Driver aids and loads | `ControlCruiseServo0_MM`, `ControlCruiseServo1_MM`, `ControlAirConditioning_MM`, `ControlFan_MM` |
| Idle | `CalculateTargetIdleSpeed_MM`, `ControlAIS_MM` |
| Supply | `ControlAsdRelay_MM` |
| Spark | `CalculateSparkAdvance_MM` |
| Fuel 1 | `CalculatePartThrottleEnrichmentAndLatency_MM`, `HandleO2Processing_MM`, adaptive cells |
| Watchdog | `ResetCOPTimer` (also in every sub-loop) |
| Fuel 2 | `ControlEngineCutout_MM`, `CalculatePartThrottleTransientFuel`, `CalculateSumOfAllFuelModifiers_MM`, `CalculateKnockRetard_MM` |
| Shutdown | `GetControlFeedback_DetermineIfShutdownRequired_MM` |
| Monitors | battery, speed sensor, ASD and O2, injectors, MAP, thermostat |
| Others | charging voltage, lock-up, EGR |
| Faults and lamp | `ProcessErrorBits_WorkWithData_MM`, `UpdateErrorTimersAndPossiblyClearErrors_MM`, `CheckIfCheckEngineLightShouldBeOn_MM` |
| Links | DRB commands, actuator tests, DRB output, CCD messages, companion chip registers |

| Sub-loop | Every | Work |
|---|---|---|
| A | 2 passes | CCD transmit, debouncing A/C and power steering, gear switch |
| B | 4 | rpm change, cam / crank check, average knock voltage |
| C | 8 | load fraction, watch on the fuel level, A/D of the temperature sensors, transmission messages |
| D | 16 | time limits of the scan tool override, battery counter |
| E | 32 | dwell time falls |
| F | 64 | all temperatures: conversion, filter, sensor check; bands for fan and A/C; checks of generator field and power steering switch |
| G | 128 | secondary air, A/C and fan delays, fuel level filter |
| H | 256 | learned knock retard falls, idle load times, A/C timer |

## Outputs

| Output | Decided by | Written by |
|---|---|---|
| Injectors | `CrankInterrupt_CalculateFuel` | `IncludeInjectorLatency` -> `$0424`, `$0428`, `$042C`, `$0430`; the external device ends the pulse |
| Coils | `CalculateSparkAdvance_MM`, minus knock retard, plus idle scatter | `ScheduleIgnitionCoils` -> OC3, OC5 |
| Idle valve | `ControlAIS_MM` -> `DesiredNewAisPosition` | one step per 1.9 ms tick at most, phase code in a frame to the companion chip |
| Relays (A/C, ASD, fuel pump, fan A), EGR, cruise servo | their routines in the main loop -> `OutputDriverBits` | SPI to the output driver |
| Fan stage B, lamps, lock-up, purge | `OutputBits2`, `OutputBits2Lo`, purge times | registers `$50` and `$58` of the companion chip |
| Tachometer | crank event | `$0403` bit 1 |
| Alternator field | `ControlAlternator` | duty timed in the 1.9 ms tick, `$0400` bit 2 with strobe `$0402` bit 2 |

## What survives switching off

After key-off the main program finishes the learning, stores the sum of the retained RAM and turns the relays off. RAM stays supplied from the battery: adaptive fuel cells, idle air, learned
throttle zero, fault memory. At the next start a wrong sum clears all of it ([start-up](architecture.md#start-up-and-recovery)). The EEPROM holds the odometer record, service reminder and part number.
