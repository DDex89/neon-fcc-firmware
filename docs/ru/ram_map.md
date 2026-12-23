# Карта ОЗУ

Генерируется `tools/gen_ram_docs.py`; не редактируйте вручную. Имена берутся из `annotations/ram_symbols.json` (имена вида `Lxxxx` пока неизвестны). **R** и **W** — число инструкций, которые читают и пишут адрес (16-битное обращение считается для обоих байтов); в списках показано до пяти подпрограмм. Обращения через индексный регистр (например, `ldx #$0135`, затем `brset 6,x`) не учитываются, так что малый счёт не значит, что адрес не используется.

Соглашения об именах: описательное имя значит, что смысл известен. `Владелец_xxxx` (например, `MonEvap_0205`, `IsoTxPtr_HB`) — внутреннее состояние одной подпрограммы или модуля, смысл которого не расшифрован; `Var_xxxx` — переменная, общая для нескольких несвязанных подпрограмм; `BitFlagsxx` — байт, с которым работают только (или в основном) битовыми командами; `Unref_xxxx` — прямых обращений в коде нет. Строки без имени — младшие байты, к которым обращаются только 16-битной командой через предыдущий адрес.

Всего адресов: 657, с именами: 614; временных имён (`Lxxxx`) осталось: 0.

## ОЗУ прямой страницы ($0000-$00FF)

| Адрес | Имя | R | W | Читают | Пишут |
|---|---|---|---|---|---|
| `$0000` | `TrapCause` | 1 | 2 | Trap_IRQ | ResetInterrupt, Trap_IRQ |
| `$0001` | `TrapStackWord_HB` | 0 | 2 |  | ResetInterrupt, Trap_IRQ |
| `$0002` | `TrapStackWord_LB` | 0 | 2 |  | ResetInterrupt, Trap_IRQ |
| `$0003` | `RetainedRamSum_HB` | 5 | 3 | ResetInterrupt, StoreMAPVoltsAndCalcMAPValue, Trap_IRQ | GetControlFeedback_DetermineIfShutdownRequired_MM, MainSubLoop, ResetInterrupt |
| `$0004` | `RetainedRamSum_LB` | 6 | 3 | ResetInterrupt, StoreMAPVoltsAndCalcMAPValue, Trap_IRQ | GetControlFeedback_DetermineIfShutdownRequired_MM, MainSubLoop, ResetInterrupt |
| `$0005` | `MINTHR_LowestSessionTPS` | 19 | 7 | FanState31_RelayB_Running, EgrMon_Accumulate, CalculateInjectorPulsewidthForStarting_MM, CalculateKnockRetard_MM, CheckErrorMaskingAndSetCodes_MM … | CheckThrottle_AtFullThrottle, CheckThrottle_ErrorAlreadyFlagged, CheckThrottle_VehicleSpeedStillAboveDecelIdle, DRB_Special2, ResetInterrupt |
| `$0006` | `AverageKnockVolts` | 3 | 3 | CalculateAverageKnockVolts_SM, CalculateKnockRetard_MM | CalculateAverageKnockVolts_SM, ResetInterrupt |
| `$0007` | *без имени* | 2 | 3 | CalculateAverageKnockVolts_SM | CalculateAverageKnockVolts_SM, ResetInterrupt |
| `$0008` | `Timer_DacalCountdown` | 4 | 2 | IdleSpeedControl_ClosedThrottle, AisState14_SpeedControl, CalculateAisPosition1, CalculateAisPosition2 | IdleSpeedControl_ClosedThrottle, ResetInterrupt |
| `$0009` | `CurrentAisPosition` | 8 | 6 | IdleSpeedControl_ClosedThrottle, AisDriveRoutine, AisState1_Cranking, CalculateAisPosition2, MonitorEvapPurgeFlow … | IdleSpeedControl_ClosedThrottle, AisDriveRoutine, DRB_Special2, ResetInterrupt |
| `$000A` | `BitFlags_GearSwitches` | 38 | 16 | IdleSpeedControl_ClosedThrottle, AdaptiveMemory_DetermineWhichCellApplies_MM, AisDriveRoutine, AisState12_ThrottleOpen, AisState13_ClosedThrottle … | AisDriveRoutine, GearSwitch_UpdateHoldTimer, DebounceAcAndPowerSteeringSwitches_SM, CalculateIdleAdvance, DRB_Special2 … |
| `$000B` | `AsdVoltsFiltered` | 4 | 2 | FilterAsdVolts_SM, DetectHighAsdVolts_SM | FilterAsdVolts_SM |
| `$000C` | `VssPulsesWithHighAsdVolts` | 2 | 2 | DetectHighAsdVolts_SM, Interrupt_SpeedometerSignal | DetectHighAsdVolts_SM, Interrupt_SpeedometerSignal |
| `$000D` | `AutoCalCell0` | 0 | 0 |  |  |
| `$000E` | `AutoCalCell1` | 0 | 0 |  |  |
| `$000F` | `AutoCalCell2` | 0 | 0 |  |  |
| `$0010` | `AutoCalCell3` | 0 | 0 |  |  |
| `$0011` | `AutoCalCell4` | 1 | 0 | CCD_SwitchState |  |
| `$0012` | `AutoCalCell5` | 0 | 0 |  |  |
| `$0013` | `AutoCalCell6` | 0 | 0 |  |  |
| `$0014` | `AutoCalCell7` | 0 | 0 |  |  |
| `$0015` | `AutoCalCell8` | 0 | 0 |  |  |
| `$0016` | `AutoCalCell9` | 0 | 0 |  |  |
| `$0017` | `AutoCalCell10` | 0 | 0 |  |  |
| `$0018` | `AutoCalCell11` | 0 | 0 |  |  |
| `$0019` | `AutoCalCell12idle` | 2 | 0 | IncludeCylTrimWithAdaptiveCells |  |
| `$001A` | `AutoCalCellEnd` | 1 | 1 | IncludeCylTrimWithAdaptiveCells | IncludeCylTrimWithAdaptiveCells |
| `$001B` | `FaultList0` | 0 | 1 |  | EraseErrorCodes |
| `$001C` | `FaultList1` | 0 | 1 |  | EraseErrorCodes |
| `$001D` | `FaultList2` | 0 | 1 |  | EraseErrorCodes |
| `$001E` | `FaultList3` | 0 | 1 |  | EraseErrorCodes |
| `$001F` | `FaultList4` | 0 | 1 |  | EraseErrorCodes |
| `$0020` | `FaultList5` | 1 | 1 | UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes |
| `$0021` | `FaultList6` | 3 | 2 | ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes, ThrowNonCriticalError |
| `$0022` | `FaultList7` | 3 | 2 | ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes, ThrowNonCriticalError |
| `$0023` | `ErrorCodeUpdateKeyOnCount` | 4 | 4 | FlashFaultCodes_MM, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0024` | `ErrorCodeUpdateKeyOnCount2` | 1 | 3 | UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0025` | `ErrorCodeUpdateKeyOnCount3` | 1 | 2 | UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0026` | `Cyl2_InjPWTrim` | 11 | 1 | AdaptiveMemory_UpdateCellIfRequired, DetermineIndividualInjectorTrims_MM, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | DRB_Special2 |
| `$0027` | `Cyl1_InjPWTrim` | 10 | 1 | AdaptiveMemory_UpdateCellIfRequired, FindCyl1Trim, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | DRB_Special2 |
| `$0028` | `Cyl3_InjPWTrim` | 10 | 1 | AdaptiveMemory_UpdateCellIfRequired, FindCyl3Trim, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | DRB_Special2 |
| `$0029` | `CylTrimFlags` | 12 | 14 | ControlPurgeSolenoid_MM, DetermineIndividualInjectorTrims_MM, FindCyl1Trim, FindCyl3Trim, IncludeCylTrimWithAdaptiveCells … | ControlPurgeSolenoid_MM, DRB_Special2, DetermineIndividualInjectorTrims_MM, FindCyl1Trim, FindCyl3Trim … |
| `$002E` | `Counter_SpeedSensorInterrupt` | 2 | 2 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$002F` | *без имени* | 2 | 2 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0030` | `AdaptiveRetardIndex` | 6 | 3 | CrankFuel_ToCommonEnd, CalculateInjectorPulsewidthForEngineRunning, CalculateKnockRetard_MM, CheckForOtherRetardFactors, DecrementAdaptiveRetardFactor … | CrankFuel_ToCommonEnd, CalculateKnockRetard_MM, DecrementAdaptiveRetardFactor |
| `$0031` | `AISCounterIndex` | 3 | 1 | AisDriveRoutine | AisDriveRoutine |
| `$0032` | `BatteryVoltsTrim` | 2 | 1 | CCD_BatVolts, DetermineTargetBatteryVoltage_MM | FactoryBreakInMode_MM |
| `$0033` | `BaroPressure` | 33 | 3 | AisState14_SpeedControl, CCD_Baro, CruiseSwitch_NoButton, CalculateInjectorPulsewidthForStarting_MM, CalculateMaxRPMxMaxMAPFraction_MM … | ResetInterrupt, SaveBaroPressure, StoreMAPVoltsAndCalcMAPValue |
| `$0034` | `AISSubIndex` | 4 | 5 | AisState_Unused, ControlAIS_MM, SelectAisStateA, SelectAisStateB | AisState0_EngineStopped, AisState_Unused, ControlAIS_MM, SelectAisStateA, SelectAisStateB |
| `$0035` | `WarmupCycleCount` | 2 | 5 | ObdAutoClearCodes, ObdWarmupCycleCheck | EraseErrorCodes, ObdAutoClearCodes, ObdProcessMonitorResult, ObdWarmupCycleCheck, ThrowNonCriticalError |
| `$0036` | `BitFlags36` | 3 | 4 | StoreVariableRevLimit, TPSandMAP_OK, TurnOnVariableRevLimitNow | StoreMAPVoltsAndCalcMAPValue, StoreVariableRevLimit, TurnOffVariableRevLimit, TurnOnVariableRevLimitNow |
| `$0037` | `BitFlags37` | 8 | 8 | AdaptiveMemory_UpdateCellIfRequired, ClearO2SensorFeedbackCounterSigned_MM, ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow, MonitorO2Response … | ControlPurgeSolenoid_MM, ONTHROTTLE_OR_RPMTOOHIGHFORIDLE |
| `$0038` | `EngineRunningTimeMaxFF` | 6 | 1 | ClearO2SensorFeedbackCounterSigned_MM, IncrementBatteryVoltsOKCounter_MM, IncrementLoopCounters_MM, ObdTripEndLogic, KeyOffO2HeaterTest | IncrementLoopCounters_MM |
| `$0039` | `StartInjectionStep` | 7 | 3 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue | IncludeInjectorLatency, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue |
| `$003A` | `OutputDriverBits` | 26 | 45 | IdleSpeedControl_ClosedThrottle, ATM_ACClutchRelay, ATM_AllSolenoidsRelays, ATM_FanRelay, ActuatorTestMode_MM … | AcState1_ClutchOff, AcState6_ThrottleCutoutHold, AcState9_13_ClutchOn, ATM_ACClutchRelay, ATM_ASDRelay … |
| `$003B` | `OutputDriverSentLast` | 2 | 1 | SendOutputDriverByte | SendOutputDriverByte |
| `$003C` | `OutputDriverErrorBits` | 1 | 1 | CruiseSwitch_NoButton | SendOutputDriverByte |
| `$003D` | `CruiseStatus_1` | 31 | 19 | CruiseSwitch_NoButton | CruiseSwitch_NoButton, StoreMAPVoltsAndCalcMAPValue |
| `$003E` | `CruiseStatus_2` | 9 | 16 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$003F` | `Counter_Cruise_1` | 1 | 18 | CruiseSwitch_NoButton | CruiseSwitch_NoButton, StoreMAPVoltsAndCalcMAPValue |
| `$0040` | `CruiseSwitchDebounce` | 2 | 1 | ControlCruiseServo0_MM | ControlCruiseServo0_MM |
| `$0041` | `CruiseSwitchFlags` | 13 | 17 | CCD_SwitchState, CruiseSwitch_Released, CruiseSwitch_Bit2, CruiseSwitch_Cancel, CruiseSwitch_OnOffButton … | CruiseSwitch_Off, CruiseSwitch_Released, CruiseSwitch_Bit2, CruiseSwitch_Cancel, CruiseSwitch_OnOffButton … |
| `$0042` | `Counter_Cruise` | 2 | 8 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0043` | `Counter_TimerRegHalfOverflowBetweenSpeedoPulses` | 4 | 4 | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal, StoreMAPVoltsAndCalcMAPValue |
| `$0044` | `PreviousVehicleSpeed_HB` | 3 | 1 | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0045` | *без имени* | 3 | 1 | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0046` | `TimerOverflowsBetweenSpeedoPulses` | 4 | 4 | CruiseSwitch_NoButton, DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal, StoreMAPVoltsAndCalcMAPValue |
| `$0047` | `SpeedoSensorPulsewidth_HB` | 2 | 1 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0048` | *без имени* | 2 | 1 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0049` | `VehicleSpeed_HB` | 62 | 3 | AcState15_On_HighDemand, AcState10_14_SettleOn, IdleSpeedControl_ClosedThrottle, CCD_VehicleSpeed, LinkSendInitFrame … | LinkSendInitFrame, CruiseSwitch_NoButton, Interrupt_SpeedometerSignal |
| `$004A` | `VehicleSpeed_LB` | 45 | 3 | AcState15_On_HighDemand, AcState10_14_SettleOn, CCD_VehicleSpeed, LinkSendInitFrame, AcState6_CutoutTimeout … | LinkSendInitFrame, CruiseSwitch_NoButton, Interrupt_SpeedometerSignal |
| `$004B` | `VehicleSpeedScaled` | 22 | 3 | CruiseSwitch_NoButton, CalculateAisOpenThrottlePosition, CheckErrorMaskingAndSetCodes_MM, CheckThrottle_AtIdle, ControlCruiseServo1_MM … | LinkSendInitFrame, CruiseSwitch_NoButton, Interrupt_SpeedometerSignal |
| `$004C` | `Counter_Cruise_2` | 3 | 5 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$004D` | `Counter_Cruise_3` | 5 | 7 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$004E` | `CruiseSpeedSetpoint` | 17 | 8 | CCD_ThrottlePos, CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$004F` | `CruiseControlVar0` | 3 | 9 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0050` | `CruiseControlVar1` | 2 | 2 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0051` | `CruiseControlVar2` | 1 | 3 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0052` | `CruiseControlVar3` | 8 | 5 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0053` | `VssCamPulses_Previous` | 3 | 4 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0054` | `FaultMaturingSlot0` | 3 | 1 | CheckErrorMaskingAndSetCodes_MM, OutputErrorBits, UpdateErrorTimersAndPossiblyClearErrors_MM | UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0055` | `FaultMaturingSlot1` | 3 | 1 | CheckErrorMaskingAndSetCodes_MM, OutputErrorBits, UpdateErrorTimersAndPossiblyClearErrors_MM | UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0056` | `FaultMaturingCount0` | 0 | 1 |  | UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0057` | `FaultMaturingCount1` | 0 | 1 |  | UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0058` | `b58_IPL1` | 67 | 12 | AisState15_MapLimpIn, CCD_ToggleFlags, FanState3_RequestAB, FanState7_RelayA_Stopped, FanState23_RelayA_Running … | CheckLinkReply_TccSolenoid, CheckErrorMaskingAndSetCodes_MM, CheckThrottle_BadTpsSignal, EraseErrorCodes, FurtherMAPAndBaroDiagnostics2_SM … |
| `$0059` | `b59_IPL2` | 11 | 10 | CheckCamCrankAlignment_SM, CalculateKnockRetard_MM, CheckErrorMaskingAndSetCodes_MM, DetectAlternatorFault_MM, EepromWriteStep_MM … | CheckLinkReply_OutputBit7, CheckCompanionChip_Unused, CheckCamCrankAlignment_SM, DetectAlternatorFault_MM, EepromWriteStep_MM … |
| `$005A` | `b5a_IPL3` | 14 | 13 | CheckCamCrankAlignment_SM, CheckErrorMaskingAndSetCodes_MM, CrankInterrupt_CalculateFuel, IncrementOrClearDiagFaultCounter_SM, IncrementOrClearNormalOpCounter_SM … | CheckLinkReply_Stepper, CheckOutputDriver_Purge, CheckCamCrankAlignment_SM, CcdRx4_TcmLoad, EraseErrorCodes … |
| `$005B` | `CrankFaultRequests` | 3 | 4 | ProcessErrorBits_WorkWithData_MM | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankMapRpmUpdate, ProcessErrorBits_WorkWithData_MM, ScheduleIgnitionCoils |
| `$005C` | `FaultClearTimer` | 3 | 3 | ResetErrorCodeIfTimerExpired, UpdateErrorTimersAndPossiblyClearErrors_MM | ResetErrorCodeIfTimerExpired, SELECT_ERROR_BIT_POSITION_ROUT, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$005D` | `TimerOverflowsBetweenCamPulses` | 28 | 3 | CrankFuel_ToCommonEnd, CruiseSwitch_NoButton, CalculateSparkScatter, ClearErrorCodes, ControlAsdRelay_MM … | CrankInterrupt_FallingEdge, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM, StoreMAPVoltsAndCalcMAPValue |
| `$005E` | `DistributorFallingEdgePulsewidth_HB` | 26 | 4 | AisState14_SpeedControl, CheckCamCrankAlignment_SM, CrankFuel_ToCommonEnd, CruiseSwitch_NoButton, CalculateAisPosition1 … | CrankInterrupt_FallingEdge, CrankMapRpmUpdate |
| `$005F` | *без имени* | 9 | 4 | CheckCamCrankAlignment_SM, CruiseSwitch_NoButton, CrankMapRpmUpdate, Isr_TIC1_CrankEvent, ScheduleIgnitionCoils | CrankInterrupt_FallingEdge, CrankMapRpmUpdate |
| `$0060` | `Counter_TimerPastHalfwayBetweenCamPulses` | 4 | 3 | ControlAsdRelay_MM, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM | CrankInterrupt_FallingEdge, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0061` | `LastCamFallingEdgeTime` | 6 | 3 | CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankMapRpmUpdate, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM … | CrankInterrupt_FallingEdge, FlashFaultCodes_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0062` | `LastCamFallingEdgeTime_LB` | 6 | 3 | ClearErrorCodes, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankMapRpmUpdate … | ClearErrorCodes, CrankInterrupt_FallingEdge |
| `$0063` | `LastRisingEdgeTimeA_HB` | 2 | 1 | CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB | CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$0064` | *без имени* | 2 | 1 | CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB | CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$0065` | `BitFlags65` | 87 | 14 | IdleSpeedControl_ClosedThrottle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckCamCrankAlignment_SM … | CalculatePartThrottleEnrichmentAndLatency_MM, CheckThrottle_AtFullThrottle, CheckThrottle_ErrorAlreadyFlagged, CheckThrottle_VehicleSpeedStillAboveDecelIdle, HandleAmTimer_MM … |
| `$0066` | `BitFlags66` | 34 | 21 | IdleSpeedControl_ClosedThrottle, AdaptiveMemory_UpdateCellIfRequired, CalculateIdleAdvance, CalculateSumOfAllFuelModifiers_MM, CalculateTargetIdleSpeed_MM … | CalculatePartThrottleEnrichmentAndLatency_MM, ControlCruiseServo1_MM, DRB_Special2, ExhGasRecirc_MM, HandleO2Processing_MM … |
| `$0067` | `BitFlags67` | 18 | 12 | AcState15_On_HighDemand, IdleSpeedControl_ClosedThrottle, AcState3_7_Off, AcSelectNextState, DebounceAcAndPowerSteeringSwitches_SM … | IdleSpeedControl_ClosedThrottle, GearSwitch_UpdateHoldTimer, DebounceAcAndPowerSteeringSwitches_SM, ControlAsdRelay_MM, HandleBaroReadRequirement_MM … |
| `$0068` | `BitFlags68` | 15 | 8 | IdleSpeedControl_ClosedThrottle, AisState13_ClosedThrottle, AisState14_SpeedControl, CalculateTargetIdleSpeed_MM, CheckAndFilterCoolantTempSensor_SM … | DebounceAcAndPowerSteeringSwitches_SM, CheckAndFilterCoolantTempSensor_SM, CheckThrottle_AtIdle, MultiplyTempvar1ByA_Unsign_A, PrepareCCDDataForXmit_MM_1 |
| `$0069` | `BitFlags69` | 17 | 22 | AisDriveRoutine, CheckLinkReply_Stepper, CrankInterrupt_CalculateFuel, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankMapRpmUpdate … | AisDriveRoutine, LinkSendInitFrame, CheckLinkReply_Stepper, ControlEngineCutout_MM, CrankInterrupt_FallingEdge … |
| `$006A` | `BitFlags6a` | 12 | 12 | IdleSpeedControl_ClosedThrottle, DebounceAcAndPowerSteeringSwitches_SM, CalculateSparkScatter, CheckAndFilterChargeTempSensor_SM, ControlEngineCutout_MM … | AisState12_ThrottleOpen, AisState14_SpeedControl, AisState4_ThrottleOpen, AisState6_SpeedControl, CheckAndFilterChargeTempSensor_SM … |
| `$006B` | `BitFlags6b` | 13 | 18 | AcState15_On_HighDemand, AcSelectNextState, CalculateSparkScatter, CalculateTargetIdleSpeed_MM, FactoryBreakInMode_MM … | AcState15_On_HighDemand, AcSelectNextState, CheckThrottle_AtFullThrottle, ControlAsdRelay_MM, DRBIISerialCommunications_MM … |
| `$006C` | `BitFlags6C` | 7 | 6 | CCD_SwitchState | CCD_SwitchState |
| `$006D` | `BitFlags6D` | 9 | 7 | DebounceAcAndPowerSteeringSwitches_SM, CalculateAisPosition2, CheckIfCheckEngineLightShouldBeOn_B_MM, MonitorO2Response, SendOutputDriverByte | AIS_Init00DF, DebounceAcAndPowerSteeringSwitches_SM, CalculateAisPosition2, CheckIfCheckEngineLightShouldBeOn_B_MM, MonitorO2Response |
| `$006E` | `BitFlags6E` | 11 | 16 | AcState15_On_HighDemand, AcSelectNextState, ControlAirConditioning_MM, UpdateAcTimer_SM, MonitorEgrFlow … | AcState15_On_HighDemand, AcState6_CutoutTimeout, AcSelectNextState, UpdateAcTimer_SM, MonitorEgrFlow … |
| `$006F` | `IPL1` | 17 | 12 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CCD_ToggleFlags, BatteryVoltage_LowChargeTest, CheckGeneratorFieldFeedback_SM, CheckForErrorsAndSetCodes_MM … | BatteryVoltage_LowChargeTest, CheckGeneratorFieldFeedback_SM, CalculateAverageKnockVolts_SM, CheckForErrorsAndSetCodes_MM, CrankInterrupt_CalculateFuel … |
| `$0070` | `IPL2` | 17 | 22 | CheckHighAsdVoltsCondition_SM, CalculatePartThrottleEnrichmentAndLatency_MM, CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM, CheckConditionsForDeltaRPMRetard … | BatteryVoltage_LowChargeTest, CheckGeneratorFieldFeedback_SM, CalculatePartThrottleEnrichmentAndLatency_MM, CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM … |
| `$0071` | `BitFlags71` | 77 | 15 | AisState0_EngineStopped, AisState1_Cranking, CCD_HandleAlarm, CCD_SwitchState, CheckHighAsdVoltsCondition_SM … | CrankFuel_ToCommonEnd, ControlCruiseServo1_MM, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, IncrementLoopCounters_MM … |
| `$0072` | `BitFlags72` | 31 | 45 | CCD_HandleAlarm, BatteryVoltage_LowChargeTest, CheckGeneratorFieldFeedback_SM, CheckCamCrankAlignment_SM, ControlAlternator … | ATM_AllSolenoidsRelays, CCD_HandleAlarm, BatteryVoltage_LowChargeTest, CheckCamCrankAlignment_SM, ControlAlternator … |
| `$0073` | `BitFlags73` | 9 | 16 | LinkSendInitFrame, CruiseSwitch_NoButton, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, OdometerInitAndEmrCheck_MM, Interrupt_SpeedometerSignal … | CruiseSwitch_NoButton, OdometerInitAndEmrCheck_MM, Interrupt_SpeedometerSignal, SwitchOrStayOpenLoop, VerifyOperationOfASDRelayAndO2Sensor_MM |
| `$0074` | `SyncFlags74` | 24 | 21 | CrankFuel_ToCommonEnd, ControlAsdRelay_MM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | ControlAsdRelay_MM, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, Isr_PAI_CamPhase … |
| `$0075` | `SyncFlags75` | 13 | 20 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, Interrupt_DwellTimerA, Interrupt_DwellTimerB, Isr_PAI_CamPhase … | CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, CrankMapRpmUpdate … |
| `$0076` | `BitFlags76` | 5 | 15 | IdleSpeedControl_ClosedThrottle, CrankMapRpmUpdate | IdleSpeedControl_ClosedThrottle, CrankFuel_ToCommonEnd, CheckThrottle_AtIdle, CrankInterrupt_FallingEdge, CrankMapRpmUpdate … |
| `$0077` | `BitFlags77` | 17 | 14 | IdleSpeedControl_ClosedThrottle, AcState3_7_Off, AisState14_SpeedControl, CalculateAisPosition1, CalculateAisPosition2 … | AcState9_13_ClutchOn, CalculateTargetIdleSpeed_MM, UpdateAcTimer_SM |
| `$0078` | `TargetIdleSpeedHB` | 18 | 2 | IdleSpeedControl_ClosedThrottle, AdaptiveMemory_DetermineWhichCellApplies_MM, CCD_EEPromData, CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM … | CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM |
| `$0079` | `TargetIdleSpeedLB` | 16 | 2 | IdleSpeedControl_ClosedThrottle, CCD_EEPromData, CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM, Cutout_SpeedIsBelow128Mph … | CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM |
| `$007A` | `EngineRpm_HB` | 147 | 2 | AcState15_On_HighDemand, AcState10_14_SettleOn, AcState11_On_LowDemand, IdleSpeedControl_ClosedThrottle, AcState3_7_Off … | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$007B` | `EngineRpm_LB` | 39 | 2 | AcState10_14_SettleOn, AcState11_On_LowDemand, IdleSpeedControl_ClosedThrottle, AcState3_7_Off, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT … | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$007C` | `SignedDeltaRPM` | 9 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckConditionsForDeltaRPMRetard, CrankMapRpmUpdate | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007D` | `EngineRpmDouble_HB` | 5 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckCamCrankAlignment_SM, CalculateAisPosition2, ClearKnockVoltsAvgCounter | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007E` | `EngineRpmDouble_LB` | 2 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007F` | `AverageRPMIncremental` | 3 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckConditionsForDeltaRPMRetard | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0080` | *без имени* | 2 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0081` | `Timer_BaroReadInterval` | 4 | 3 | HandleBaroReadRequirement_MM | HandleBaroReadRequirement_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0082` | `MapVolts` | 3 | 3 | CrankMapRpmUpdate, HandleBaroReadRequirement_MM, ScheduleIgnitionCoils | ResetInterrupt, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue |
| `$0083` | `MapPrevious` | 7 | 5 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckCamCrankAlignment_SM, CalculatePartThrottleTransientFuel, TransFuel_CalculateDecreasingMAPTransientFuel | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckThrottle_AtFullThrottle, ResetInterrupt, StoreMAPVoltsAndCalcMAPValue, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0084` | *без имени* | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0085` | `Factor_LeanoutOrEnrichTime_MAP` | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel | CalculatePartThrottleTransientFuel, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0086` | `TpsAverageValue_HB` | 6 | 4 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue, TransFuel_StoreLeanOutFactor |
| `$0087` | *без имени* | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor |
| `$0088` | `Factor_LeanoutOrEnrichTime_TPS` | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor | TransFuel_CalculateDecreasingTPSTransientFuel, TransFuel_IncludeTPSTransients |
| `$0089` | `Counter_MINTHR` | 1 | 2 | CheckThrottle_AtFullThrottle | CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$008A` | `TPSOverMINTHR` | 34 | 1 | AcState15_On_HighDemand, AcState6_ThrottleCutoutHold, AcState10_14_SettleOn, AcState11_On_LowDemand, CCD_ThrottlePos … | CheckThrottle_ErrorAlreadyFlagged |
| `$008B` | `MapValue` | 106 | 3 | IdleSpeedControl_ClosedThrottle, AdaptiveMemory_DetermineWhichCellApplies_MM, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CCD_EngineRPM, EgrMon_Accumulate … | CrankMapRpmUpdate, ResetInterrupt, StoreMAPVoltsAndCalcMAPValue |
| `$008C` | `BatteryVolts` | 29 | 3 | AisDriveRoutine, CCD_BatVolts, BatteryVoltage_LowChargeTest, FilterAsdVolts_SM, CalculateTargetIdleSpeed_MM … | A2DAndStoreBatteryVolts_MM, ControlAlternator, ResetInterrupt |
| `$008D` | `O2SensorVolts` | 14 | 2 | DecrementDSO2SensorDiagnosticCounter_MM, HandleO2Processing_MM, MonitorO2Response, O2_UsingFeedback, ObdPid14_O2Sensor1 … | A2DAndStoreBatteryVolts_MM, ResetInterrupt |
| `$008E` | `KnockVolts` | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, IncrementOrClearKnockDiagCounter_SM | Isr_TOC4_KnockSample, ResetInterrupt |
| `$008F` | `TpsVolts` | 33 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, FanState31_RelayB_Running, EgrMon_Accumulate, CalculateAverageKnockVolts_SM, CalculateInjectorPulsewidthForStarting_MM … | CheckThrottle_ErrorAlreadyFlagged, StoreMAPVoltsAndCalcMAPValue |
| `$0090` | `CoolantTemp` | 109 | 3 | AcState15_On_HighDemand, AcState10_14_SettleOn, IdleSpeedControl_ClosedThrottle, AMTimer_EngineRunning, AisState14_SpeedControl … | StoreCoolantTempValue, StoreMAPVoltsAndCalcMAPValue, UseDefaultCoolantTempLimpIn_MM |
| `$0091` | `ChargeTemp` | 11 | 3 | CCD_Baro, CalculateAverageKnockVolts_SM, CalculateIdleAdvance, CalculateSparkAdvance_MM, CalculateSumOfAllFuelModifiers_MM … | StoreChargeTempValue, StoreMAPVoltsAndCalcMAPValue, UseDefaultChargeTempLimpIn_MM |
| `$0092` | `AmbientAirTemp` | 9 | 2 | CCD_CoolantTemp, CalculateTargetIdleSpeed_MM, UpdateBatteryAndAmbientTemp_SM, StoreMAPVoltsAndCalcMAPValue, VerifyOperationOfAmbientTempSensor_MM | UpdateBatteryAndAmbientTemp_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0093` | `TimeEngineRunningAlt` | 2 | 1 | CalculatePartThrottleEnrichmentAndLatency_MM, CalculateSumOfAllFuelModifiers_MM | CalculatePartThrottleEnrichmentAndLatency_MM |
| `$0094` | `Timer_FuelEnrich` | 3 | 1 | CalculateSumOfAllFuelModifiers_MM, DealWithSpecialIdle_SetBasicTiming_MM, O2_UsingFeedback | LOAD_FUELENRICHVAR |
| `$0095` | `InjectorLatencyPW` | 3 | 1 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency | PTELookupLatency |
| `$0096` | `MAPRescaledfor3D` | 3 | 1 | CalculateIdleAdvance, CalculateInjectorPulsewidthForEngineRunning, LookupNormalAdvance | CalculateInjectorPulsewidthForEngineRunning |
| `$0097` | `RPMRescaledfor3D` | 6 | 1 | CalculateIdleAdvance, CalculateInjectorPulsewidthForEngineRunning, CalculatePartThrottleEnrichmentAndLatency_MM, LookupNormalAdvance | RescaleEngineRPM_MM |
| `$0098` | `SumOfFuelModifiers_HB` | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | CalculateSumOfAllFuelModifiers_MM |
| `$0099` | *без имени* | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | CalculateSumOfAllFuelModifiers_MM |
| `$009A` | `InjectorPulsewidth_HB` | 10 | 5 | AdaptiveMemory_UpdateCellIfRequired, CrankInterrupt_HandleCamSensorRisingEdgeA, DRB_Special2, HandleTransitionFromStartToRun, IncludeInjectorLatency … | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, StoreMAPVoltsAndCalcMAPValue, ThrottleFlooredWhileStarting_UnloadFuel |
| `$009B` | `InjectorPulsewidth_LB` | 10 | 5 | AdaptiveMemory_UpdateCellIfRequired, CrankInterrupt_HandleCamSensorRisingEdgeA, DRB_Special2, HandleTransitionFromStartToRun, IncludeInjectorLatency … | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, StoreMAPVoltsAndCalcMAPValue, ThrottleFlooredWhileStarting_UnloadFuel |
| `$009C` | `BaseFuelModifier` | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | CalculateSumOfAllFuelModifiers_MM |
| `$009D` | *без имени* | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | CalculateSumOfAllFuelModifiers_MM |
| `$009E` | `ThrottleEnrichmentFactor` | 2 | 1 | CalculateInjectorPulsewidthForEngineRunning | PTEStoreThorttleFactor |
| `$009F` | `BaroCompFactorFuel` | 1 | 1 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM |
| `$00A0` | `ChargeTempCompFactorFuel` | 0 | 1 |  | CalculateSumOfAllFuelModifiers_MM |
| `$00A1` | `BaseInjectorPulsewidthX` | 2 | 1 | CalculateInjectorPulsewidthForEngineRunning, IncludeCylTrimWithAdaptiveCells | CalculateInjectorPulsewidthForEngineRunning |
| `$00A2` | *без имени* | 2 | 1 | CalculateInjectorPulsewidthForEngineRunning, IncludeCylTrimWithAdaptiveCells | CalculateInjectorPulsewidthForEngineRunning |
| `$00A3` | `Factor_StartFuelDecayIntoRunFuel` | 1 | 1 | HandleTransitionFromStartToRun | ThrottleFlooredWhileStarting_UnloadFuel |
| `$00A4` | `Factor_DecelLeanoutWhenMAPDecreasing` | 4 | 2 | CalculateSumOfAllFuelModifiers_MM, HandleO2Processing_MM, MonitorSecondaryAir, O2_UsingFeedback | TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor |
| `$00A5` | `Unused_00A5` | 0 | 0 |  |  |
| `$00A6` | `Timer_OffThrottleFuelEnrich` | 9 | 1 | CalculateInjectorPulsewidthForEngineRunning, CalculatePartThrottleEnrichmentAndLatency_MM, CalculateSumOfAllFuelModifiers_MM, HandleO2Processing_MM, LookupNormalAdvance … | CalculatePartThrottleEnrichmentAndLatency_MM |
| `$00A7` | `Timer_O2InhibitSwitchingRichIdleToClosedLoop` | 2 | 3 | CalculatePartThrottleTransientFuel, HandleO2Processing_MM | CalculatePartThrottleTransientFuel, DealWithSpecialIdle_SetBasicTiming_MM, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$00A8` | `Pulsewidth_PartThrottleEnrichment_HB` | 4 | 2 | AcState2_MinimumOffTime, AcState3_7_Off, AdaptiveMemory_UpdateCellIfRequired, CalculateInjectorPulsewidthForEngineRunning | CalculateInjectorPulsewidthForStarting_MM, TransFuel_StoreLeanOutFactor |
| `$00A9` | *без имени* | 4 | 2 | AcState2_MinimumOffTime, AcState3_7_Off, AdaptiveMemory_UpdateCellIfRequired, CalculateInjectorPulsewidthForEngineRunning | CalculateInjectorPulsewidthForStarting_MM, TransFuel_StoreLeanOutFactor |
| `$00AA` | `Pulsewidth_AISEnrichment_HB` | 2 | 2 | CalculateInjectorPulsewidthForEngineRunning, IncludeInjectorLatency | IncludeInjectorLatency, TransFuel_StoreLeanOutFactor |
| `$00AB` | *без имени* | 2 | 2 | CalculateInjectorPulsewidthForEngineRunning, IncludeInjectorLatency | IncludeInjectorLatency, TransFuel_StoreLeanOutFactor |
| `$00AC` | `Counter_FallingEdgeEPP_MaxFF` | 2 | 3 | CalculatePartThrottleEnrichmentAndLatency_MM, CrankInterrupt_CalculateFuel | CalculatePartThrottleEnrichmentAndLatency_MM, CrankInterrupt_CalculateFuel |
| `$00AD` | `Counter_EPP_MaxFF` | 3 | 1 | CalculateInjectorPulsewidthForStarting_MM, CrankInterrupt_CalculateFuel | CrankInterrupt_CalculateFuel |
| `$00AE` | `TargetBatteryVolts` | 5 | 1 | CCD_BatVolts, BatteryVoltage_LowChargeTest, CalculateTargetIdleSpeed_MM, CheckForErrorsAndSetCodes_MM, ControlAlternator | DetermineTargetBatteryVoltage_MM |
| `$00AF` | `Counter_O2SensorFeedbackCount_Signed` | 23 | 12 | AdaptiveMemory_UpdateCellIfRequired, EgrMon_Accumulate, CalculateIdleAdvance, CalculateSumOfAllFuelModifiers_MM, CaptureFreezeFrame … | AdaptiveMemory_UpdateCellIfRequired, CalculatePartThrottleEnrichmentAndLatency_MM, ClearO2SensorFeedbackCounterSigned_MM, Cutout_CheckMPHLimitingValues, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1 … |
| `$00B0` | `Timer_CountdownFromStartRunForAisFeedback` | 9 | 3 | IdleSpeedControl_ClosedThrottle, CalculateAisPosition2, CheckThrottle_AtFullThrottle, CheckThrottle_VehicleSpeedStillAboveDecelIdle, ControlCruiseServo1_MM … | CrankFuel_ToCommonEnd, CheckThrottle_VehicleSpeedStillAboveDecelIdle, ControlCruiseServo1_MM |
| `$00B1` | `KeyOnOrEngineRunningTime` | 35 | 3 | IdleSpeedControl_ClosedThrottle, ActuatorTestMode_MM, AisState14_SpeedControl, CCD_SwitchState, CheckCamCrankAlignment_SM … | CrankFuel_ToCommonEnd, IncrementLoopCounters_MM, SetupATM |
| `$00B2` | `Counter_MainLoop` | 109 | 2 | AcState15_On_HighDemand, AcState2_MinimumOffTime, AcState6_ThrottleCutoutHold, AcState10_14_SettleOn, IdleSpeedControl_ClosedThrottle … | CrankFuel_ToCommonEnd, IncrementLoopCounters_MM |
| `$00B3` | `EngineRunningTimeBeforeStall` | 1 | 1 | AllowForHeatSoakAfterStall | IncrementLoopCounters_MM |
| `$00B4` | `Timer_AlternatorDutyCycle` | 5 | 1 | LinkSendInitFrame, ControlAlternator, TurnAlternatorOff | Isr_TOC1_Periodic |
| `$00B5` | `CountdownTimerFromKeyOn` | 13 | 4 | AisDriveRoutine, CrankMapRpmUpdate, EepromWriteStep_MM, GetControlFeedback_DetermineIfShutdownRequired_MM, LinkRegisterUpdate … | EepromWriteStep_MM, GetControlFeedback_DetermineIfShutdownRequired_MM |
| `$00B6` | `Timer_CLTIME_ClosedLoopTimer` | 4 | 7 | HandleO2Processing_MM, O2_InvalidSignal_InMiddleRange, O2_UsingFeedback | HandleAmTimer_MM, HandleO2Processing_MM, O2_InvalidSignal_InMiddleRange, O2_UsingFeedback, UseDefaultCoolantTempLimpIn_MM |
| `$00B7` | `Timer_O2CNTR_CountdownFromAbove196FtoEnableClosedLoop` | 5 | 3 | AMTimer_EngineRunning, CalculateIdleAdvance, O2_UsingFeedback, ObdSaveConditions, ObdSimilarConditions | AMTimer_EngineRunning, HandleAmTimer_MM |
| `$00B8` | `AdaptiveCellUpdateTimer_IncrementedEveryCamRisingEdge` | 2 | 5 | AdaptiveMemory_UpdateCellIfRequired | AdaptiveMemory_UpdateCellIfRequired, CrankMapRpmUpdate, O2_UsingFeedback, ONTHROTTLE_OR_RPMTOOHIGHFORIDLE |
| `$00B9` | `PointerIntoAdaptiveMemory` | 13 | 1 | AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CalculateSumOfAllFuelModifiers_MM, ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow … | ONTHROTTLE_OR_RPMTOOHIGHFORIDLE |
| `$00BA` | `FuelTrimSum` | 5 | 4 | CalculateSumOfAllFuelModifiers_MM, CaptureFreezeFrame, MonitorFuelSystemLean, MonitorFuelSystemRich, ObdPid07_LongTermTrim | AdaptiveMemory_UpdateCellIfRequired, DRB_Special2 |
| `$00BB` | `Timer_OutOfClosedLoopMode` | 4 | 5 | O2HasNotToggled, SwitchOrStayOpenLoop, WorkWithPrimaryRamp | HandleO2Processing_MM, O2_StopUsingFeedback, SwitchOrStayOpenLoop, WorkWithPrimaryRamp |
| `$00BC` | `Timer_O2ToggleDuration` | 1 | 4 | WorkWithSecondaryRamp | CrankMapRpmUpdate, ModifyO2FeedbackCountVarToMaintainStoich_MM, O2_SensorStuckOnOneSideTooLong, SwitchOrStayOpenLoop |
| `$00BD` | `DesiredNewAisPosition` | 22 | 18 | IdleSpeedControl_ClosedThrottle, AdjustAISPosition_A, AdjustAISPosition_B, AisDriveRoutine, AisState1_Cranking … | IdleSpeedControl_ClosedThrottle, ATM_AISMotorOpenClose, ATM_AllSolenoidsRelays, AdjustAISPosition_A, AdjustAISPosition_B … |
| `$00BE` | `Counter_AISACCompensation` | 2 | 1 | IdleSpeedControl_ClosedThrottle, IncDecAISACCompensationCounter | IncDecAISACCompensationCounter |
| `$00BF` | `Counter_IdleControl` | 3 | 4 | AisState13_ClosedThrottle, CalculateIdleAdvance, UpdateGearSwitch_MM | AisState13_ClosedThrottle, GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM |
| `$00C0` | `BaroAISComp` | 9 | 1 | IdleSpeedControl_ClosedThrottle, MultiplyTempvar1ByA_Pos, MultiplyTempvar1ByA_Unsign_A, MultiplyTempvar1ByA_Unsign_C, MultiplyTempvar1ByA_Unsign_D | ControlAIS_MM |
| `$00C1` | `Timer_AisChanges` | 3 | 2 | CalculateAisPosition2, IncrementLoopCounters_MM | CalculateAisPosition2, IncrementLoopCounters_MM |
| `$00C2` | `AISACCompensation` | 6 | 2 | IdleSpeedControl_ClosedThrottle, AisState14_SpeedControl, CalculateAisOpenThrottlePosition, MultiplyTempvar1ByA_Unsign_C | IdleSpeedControl_ClosedThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$00C3` | `AcSwitchDebounce` | 4 | 3 | DebounceAcAndPowerSteeringSwitches_SM | DebounceAcAndPowerSteeringSwitches_SM |
| `$00C4` | `CoilSaturationCounter` | 1 | 3 | ScheduleIgnitionCoils | ScheduleIgnitionCoils |
| `$00C5` | `Timer_OverboostCountdown` | 2 | 4 | Cutout_BeginOverboostTimerCountdown, Cutout_BeginOverboostTimerCountdownAgain | Cutout_BeginOverboostTimerCountdown, Cutout_BeginOverboostTimerCountdownAgain |
| `$00C6` | `Counter_KnockVoltsAvg` | 2 | 1 | CalculateAverageKnockVolts_SM, CrankMapRpmUpdate | StoreKnockVoltsAvgCounter |
| `$00C7` | `Timer_Over5PsiBoostMaxFF` | 2 | 1 | CalculateKnockRetard_MM | CalculateKnockRetard_MM |
| `$00C8` | `CalculatedSparkAdvance` | 3 | 1 | CalculateSparkScatter, CrankInterrupt_FallingEdge | CheckAndSetMinSparkAdvance |
| `$00C9` | `KnockRetardSum_AllCyls` | 8 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CalculateKnockRetard_MM, CrankInterrupt_FallingEdge | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateKnockRetard_MM |
| `$00CA` | `KnockRetardLimit` | 1 | 1 | CrankInterrupt_FallingEdge | CalculateKnockRetard_MM |
| `$00CB` | `KnockSensorThreshold` | 1 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | CalculateKnockRetard_MM |
| `$00CC` | `Timer_O2MiddleDiagnostics` | 2 | 4 | VerifyOperationOfASDRelayAndO2Sensor_MM | VerifyOperationOfASDRelayAndO2Sensor_MM |
| `$00CD` | `InjMaskCD` | 6 | 4 | CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency | CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency |
| `$00CE` | `InjMaskCE` | 6 | 10 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency |
| `$00CF` | `DRBOffsetStored_HB` | 8 | 12 | FactoryBreakInMode_MM, OdometerInitAndEmrCheck_MM, EepromWriteStep_MM | CCD_HandleAlarm, CheckCamCrankAlignment_SM, DRB_ResetEMR, FactoryBreakInMode_MM, DRB_Special2 … |
| `$00D0` | `DRBOffsetStored_LB` | 3 | 11 | EepromWriteStep_MM | CCD_HandleAlarm, CheckCamCrankAlignment_SM, DRB_ResetEMR, FactoryBreakInMode_MM, DRB_Special2 … |
| `$00D1` | `ATMOffset` | 7 | 6 | ActuatorTestMode_MM, ControlAIS_MM, ControlAirConditioning_MM, ControlAlternator, ControlFan_MM … | ATM_SerialOut, ActuatorTestMode_MM, ControlAsdRelay_MM, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent … |
| `$00D2` | `DRBPointer1` | 9 | 32 | ATM_AllSolenoidsRelays, AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, CheckIfCheckEngineLightShouldBeOn_MM, ControlAsdRelay_MM … | AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, ClearErrorCodes, ControlAsdRelay_MM, DRBIISerialCommunications_MM … |
| `$00D3` | `DRBPointer2` | 23 | 12 | AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, ControlAsdRelay_MM, DRB_ResetEMR, DRB_Special1 … | AltSerialComsRoutine, ControlAsdRelay_MM, DRBIISerialCommunications_MM, FlashFaultCodes_MM, OutputErrorBits … |
| `$00D4` | `DRBPointer3` | 11 | 5 | DRB_ResetEMR, DRB_Special2, DRB_UseRAM2ForSpecialProgramRoutine, EraseErrorCodes, SendConstValues … | DRBIISerialCommunications_MM, DRB_Special2, DRB_UseRAM2ForSpecialProgramRoutine, SendConstValues |
| `$00D5` | `DRBSerialMode` | 13 | 14 | AltSerialComsRoutine, ByteModeDownload_SM, CalculateTargetIdleSpeed_MM, ControlAsdRelay_MM, DRBIIOuput_MM … | AltSerialComsRoutine, DownloadHandler_Start, ExternalFlashWriteByte, DRBIISerialCommunications_MM, InitByteModeDownload … |
| `$00D6` | `CCDFlags4` | 3 | 5 | CCD_ToggleFlags | CCD_HandleAlarm, CCD_ToggleFlags, CcdRx1_TheftAlarm |
| `$00D7` | `CCDFlags5` | 11 | 10 | AisDriveRoutine, CCD_HandleAlarm, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency | AisDriveRoutine, CCD_HandleAlarm, CcdRx1_TheftAlarm, PrepareCCDDataForXmit_MM_2 |
| `$00D8` | `CCDFlags6` | 5 | 3 | CCD_HandleAlarm, CcdRx1_TheftAlarm | CCD_HandleAlarm |
| `$00D9` | `CylTrim_Adaptive_Var1` | 5 | 6 | AdaptiveMemory_UpdateCellIfRequired, ControlPurgeSolenoid_MM, MonitorO2Response, O2_UsingFeedback | ControlPurgeSolenoid_MM, DRB_Special2, ONTHROTTLE_OR_RPMTOOHIGHFORIDLE |
| `$00DA` | `CylTrim_Flags_1` | 11 | 11 | ControlPurgeSolenoid_MM, DetermineIndividualInjectorTrims_MM, MonitorEvapPurgeFlow, ONTHROTTLE_OR_RPMTOOHIGHFORIDLE | ControlPurgeSolenoid_MM, DRB_Special2, IncludeCylTrimWithAdaptiveCells, ONTHROTTLE_OR_RPMTOOHIGHFORIDLE |
| `$00DB` | `CylTrim_Flags_2` | 1 | 2 | AdaptiveMemory_UpdateCellIfRequired | AdaptiveMemory_UpdateCellIfRequired |
| `$00DC` | `FuelReturnEvents` | 8 | 14 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency | ControlEngineCutout_MM, CrankInterrupt_HandleCamSensorRisingEdgeA, Cutout_CheckRevLimitingValues, IncludeInjectorLatency |
| `$00DD` | `EGRVar2` | 1 | 2 | MonitorEgrFlow | EGR_CheckHiLoLimits, ExhGasRecirc_MM |
| `$00DE` | `MAPReferenceValueAIS` | 4 | 2 | IdleSpeedControl_ClosedThrottle, CalculateAisPosition2, MultiplyTempvar1ByA_Unsign_C | AisState14_SpeedControl, CalculateAisPosition1 |
| `$00DF` | `AisMapFollowDelay` | 1 | 2 | CalculateAisPosition2 | AIS_Init00DF, CalculateAisPosition2 |
| `$00E0` | `AisLoadFlagsRequested` | 60 | 16 | AcState0_4_WaitLoadReleased, AcState12_WaitLoadAdded, AcRequest_OnLowDemand, AcRequest_OnHighDemand, AcRequest_Off … | AdjustAISPosition_A, AdjustAISPosition_B, AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl … |
| `$00E1` | `AisLoadFlagsApplied` | 51 | 21 | AcState0_4_WaitLoadReleased, AcState12_WaitLoadAdded, AcRequest_OnLowDemand, AcRequest_OnHighDemand, AcRequest_Off … | AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, AisState15_MapLimpIn, AisState4_ThrottleOpen … |
| `$00E2` | `TempA` | 4 | 2 | CalculatePartThrottleEnrichmentAndLatency_MM | CalculatePartThrottleEnrichmentAndLatency_MM |
| `$00E3` | `BitFlagsE3` | 8 | 14 | CalculateSumOfAllFuelModifiers_MM, ControlPurgeSolenoid_MM | ControlPurgeSolenoid_MM, IncludeCylTrimWithAdaptiveCells |
| `$00E4` | `PurgeDuty` | 2 | 1 | ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow | ControlPurgeSolenoid_MM |
| `$00E5` | `BitFlagsE5` | 9 | 13 | CrankMapRpmUpdate, MonitorMisfire, ResetAverageValues_MM | CheckThrottle_VehicleSpeedStillAboveDecelIdle, CrankMapRpmUpdate, MonitorMisfire, ResetAverageValues_MM, StoreMAPVoltsAndCalcMAPValue |
| `$00E6` | `MisfireCylBits` | 3 | 5 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$00E7` | `MisfireCylConfirmed` | 6 | 4 | MonitorMisfire, ObdProcessMonitorResult | MonitorMisfire, ObdProcessMonitorResult |
| `$00E8` | `BatteryTemp` | 4 | 2 | DetermineTargetBatteryVoltage_MM, UpdateBatteryAndAmbientTemp_SM | UpdateBatteryAndAmbientTemp_SM, StoreMAPVoltsAndCalcMAPValue |
| `$00E9` | `AcMinOffTimer` | 2 | 2 | AcState2_MinimumOffTime | AcState1_ClutchOff, AcState2_MinimumOffTime |
| `$00EA` | `LinkRequestFlags` | 16 | 9 | AisDriveRoutine, CCDBusComs, LinkSendInitFrame, Isr_TOC1_Periodic, LinkRegisterUpdate … | AisDriveRoutine, CCDBusComs, LinkSendInitFrame, LinkRegisterUpdate, LinkSendFrameC … |
| `$00EB` | `LinkStatusFlags` | 9 | 8 | AisDriveRoutine, CCDBusComs, CheckCompanionChip_Unused, Isr_TOC1_Periodic, LinkRegisterUpdate … | AisDriveRoutine, CCDBusComs, LinkSendInitFrame, CheckCompanionChip_Unused, LinkRegisterUpdate … |
| `$00EC` | `LinkReg48Data` | 1 | 2 | LinkRegisterUpdate | CheckIfCheckEngineLightShouldBeOn_B_MM |
| `$00ED` | `SwitchInputs` | 15 | 3 | IdleSpeedControl_ClosedThrottle, CCD_SwitchState, DebounceAcAndPowerSteeringSwitches_SM, CruiseSwitch_NoButton, CalculateTargetIdleSpeed_MM … | LinkRegisterUpdate, StoreMAPVoltsAndCalcMAPValue |
| `$00EE` | `OutputBits2` | 11 | 30 | ActuatorTestMode_MM, CCD_SwitchState, CheckErrorMaskingAndSetCodes_MM, ControlPurgeSolenoid_MM, LinkRegisterUpdate … | ATM_AllSolenoidsRelays, ATM_PTUIndicator, CruiseSwitch_NoButton, CheckBatVoltsFlag, CheckIfCheckEngineLightShouldBeOn_B_MM … |
| `$00EF` | `OutputBits2Lo` | 4 | 6 | ATM_FanRelay, CruiseSwitch_NoButton, LinkRegisterUpdate | ATM_FanRelay, CruiseSwitch_NoButton, FanRelays_AB, FanRelays_A |
| `$00F0` | `LinkInputWordHi` | 4 | 1 | LinkRegisterUpdate, O2LoadTestSample, KeyOffO2HeaterTest | LinkRegisterUpdate |
| `$00F1` | `LinkInputWordLo` | 1 | 1 | LinkRegisterUpdate | LinkRegisterUpdate |
| `$00F2` | `LinkInitStep` | 2 | 3 | LinkSendInitFrame, Isr_TOC1_Periodic | LinkSendInitFrame, Isr_TOC1_Periodic, LinkError |
| `$00F3` | `CamCrankBalance` | 8 | 12 | CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent, StoreMAPVoltsAndCalcMAPValue | CheckCamCrankAlignment_SM, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent, StoreMAPVoltsAndCalcMAPValue |
| `$00F4` | `Temp0` | 122 | 128 | IdleSpeedControl_ClosedThrottle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, AisState14_SpeedControl, CCD_BatVolts … | IdleSpeedControl_ClosedThrottle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, AisState14_SpeedControl, CCD_BatVolts … |
| `$00F5` | `Temp1` | 67 | 69 | IdleSpeedControl_ClosedThrottle, AisState14_SpeedControl, CruiseSwitch_NoButton, CaculateChecksum, CalculateInjectorPulsewidthForStarting_MM … | IdleSpeedControl_ClosedThrottle, AisState14_SpeedControl, CruiseSwitch_NoButton, CaculateChecksum, CalculateInjectorPulsewidthForStarting_MM … |
| `$00F6` | `Temp2` | 26 | 22 | CruiseSwitch_NoButton, CheckConditionsForDeltaRPMRetard, ControlPurgeSolenoid_MM, PTELookupLatency, ResetAverageValues_MM … | CruiseSwitch_NoButton, CalculatePartThrottleTransientFuel, CheckConditionsForDeltaRPMRetard, IncludeCylTrimWithAdaptiveCells, O2LoadTestSample … |
| `$00F7` | `Temp3` | 19 | 17 | CruiseSwitch_NoButton, CheckConditionsForDeltaRPMRetard, PTELookupLatency, ProcessErrorBits_WorkWithData_MM, ResetAverageValues_MM … | CruiseSwitch_NoButton, CalculatePartThrottleTransientFuel, CheckConditionsForDeltaRPMRetard, O2LoadTestSample, PTELookupLatency … |
| `$00F8` | `Temp4` | 26 | 22 | IdleSpeedControl_ClosedThrottle, CruiseSwitch_NoButton, CalculateInjectorPulsewidthForStarting_MM, LookupTableFromVehSpdAndCompareToTPS, MultiplyTempvar1ByA_Pos … | IdleSpeedControl_ClosedThrottle, CruiseSwitch_NoButton, CalculateInjectorPulsewidthForStarting_MM, MultiplyTempvar1ByA_Pos, MultiplyTempvar1ByA_Unsign_A … |
| `$00F9` | `Temp5` | 39 | 24 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankFuel_ToCommonEnd, CalculateInjectorPulsewidthForEngineRunning, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankFuel_ToCommonEnd, CalculateInjectorPulsewidthForEngineRunning, CalculateSparkScatter, CrankInterrupt_FallingEdge … |
| `$00FA` | `Temp6` | 33 | 17 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankFuel_ToCommonEnd, CalculateInjectorPulsewidthForEngineRunning, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankFuel_ToCommonEnd, CalculateInjectorPulsewidthForEngineRunning, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … |
| `$00FB` | `LastDistributorFallingEdgeTime` | 38 | 17 | CrankFuel_ToCommonEnd, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB … | CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, IncludeInjectorLatency … |
| `$00FC` | *без имени* | 32 | 12 | CrankFuel_ToCommonEnd, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB … | CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, IncludeInjectorLatency, Isr_TIC1_CrankEvent … |
| `$00FD` | `InjCylinderMask` | 21 | 19 | CCDBusComs, LinkSendInitFrame, CrankInterrupt_FallingEdge, IncludeInjectorLatency, LinkSendFrameC … | CCDBusComs, LinkSendInitFrame, CrankInterrupt_FallingEdge, IncludeInjectorLatency, LinkSendFrameC … |
| `$00FE` | `IsrTemp_LB` | 1 | 2 | LinkSendInitFrame | LinkSendInitFrame |
| `$00FF` | `BitFlagsFF` | 8 | 11 | MonitorO2Response | MonitorO2Response, StoreMAPVoltsAndCalcMAPValue |

## Внутреннее ОЗУ выше прямой страницы ($0100-$03FF)

| Адрес | Имя | R | W | Читают | Пишут |
|---|---|---|---|---|---|
| `$0100` | `ObdMonitorsComplete` | 1 | 2 | ObdPid01_MonitorStatus | EraseErrorCodes, ResetInterrupt |
| `$0101` | `CamAlignConfirmCount` | 2 | 5 | CheckCamCrankAlignment_SM, StoreMAPVoltsAndCalcMAPValue | CheckCamCrankAlignment_SM, ResetInterrupt, StoreMAPVoltsAndCalcMAPValue |
| `$0102` | `HeaterStartVolts_Up` | 2 | 2 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$0103` | `HeaterStartVolts_Down` | 2 | 2 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$0104` | `HeaterFallCount_Up` | 2 | 2 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$0105` | `HeaterFallCount_Down` | 2 | 2 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$0106` | `HeaterPrevVolts_Up` | 1 | 2 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$0107` | `HeaterPrevVolts_Down` | 1 | 2 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$0108` | `HeaterMeasureCount` | 2 | 2 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$0109` | `HeaterTestState` | 9 | 8 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$010A` | `HeaterTestTimer_HB` | 1 | 1 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$010B` | *без имени* | 1 | 1 | KeyOffO2HeaterTest | KeyOffO2HeaterTest |
| `$010C` | `HeaterTestBatteryVolts` | 1 | 1 | KeyOffO2HeaterTest | O2LoadTestSample |
| `$010D` | `ObdDtcCount` | 4 | 2 | IsoFinishResponse, IsoValidateRequest, ObdPid01_MonitorStatus, ThrowNonCriticalError | EraseErrorCodes, ThrowNonCriticalError |
| `$010E` | `ObdMonStatus_O2Response` | 2 | 1 | ControlPurgeSolenoid_MM, EraseErrorCodes | EraseErrorCodes |
| `$010F` | `CatFailCounts` | 7 | 6 | MonitorCatalyst | EraseErrorCodes, MonitorCatalyst |
| `$0110` | `CatPassTrips` | 3 | 5 | MonitorCatalyst | EraseErrorCodes, MonitorCatalyst |
| `$0111` | `ObdMonStatus_Catalyst` | 1 | 1 | EraseErrorCodes | EraseErrorCodes |
| `$0112` | `ObdMonStatus_SecondaryAir` | 13 | 5 | AdaptiveMemory_UpdateCellIfRequired, ControlPurgeSolenoid_MM, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, EraseErrorCodes, ModifyO2FeedbackCountVarToMaintainStoich_MM … | EraseErrorCodes, MonitorSecondaryAir |
| `$0113` | `ObdMonStatus_O2HeaterUp` | 2 | 1 | EraseErrorCodes, LinkRegisterUpdate | EraseErrorCodes |
| `$0114` | `ObdMonStatus_O2HeaterDown` | 2 | 1 | EraseErrorCodes, LinkRegisterUpdate | EraseErrorCodes |
| `$0115` | `ObdMonStatus_Egr` | 9 | 5 | EgrMon_Accumulate, EgrMon_FailedPass, EGR_CheckHiLoLimits, EGR_ResetEGRVars, EraseErrorCodes … | EgrMon_Accumulate, EgrMon_FailedPass, EGR_CheckHiLoLimits, EGR_ResetEGRVars, EraseErrorCodes |
| `$0116` | `ObdMonStatus_EvapPurge` | 7 | 3 | IdleSpeedControl_ClosedThrottle, EvapMon_Abort, CalculateAisOpenThrottlePosition, EraseErrorCodes, MonitorEvapPurgeFlow … | EvapMon_Abort, EraseErrorCodes, MonitorEvapPurgeFlow |
| `$0117` | `ObdMonStatus_FuelRich` | 13 | 8 | ControlPurgeSolenoid_MM, EraseErrorCodes, MonitorFuelSystemRich, O2_UsingFeedback | EraseErrorCodes, MonitorFuelSystemRich |
| `$0118` | `ObdMonStatus_FuelLean` | 7 | 5 | FuelSysLean_FailedPass, EraseErrorCodes, MonitorFuelSystemLean | FuelSysLean_FailedPass, EraseErrorCodes, MonitorFuelSystemLean |
| `$0119` | `ObdMonStatus_Misfire` | 6 | 4 | EraseErrorCodes, MonitorMisfire, StoreMAPVoltsAndCalcMAPValue | EraseErrorCodes, MonitorMisfire |
| `$011A` | `ObdStatusFlags` | 12 | 2 | EgrMon_FailedPass, FuelSysLean_FailedPass, MonitorEgrFlow, MonitorEvapPurgeFlow, MonitorFuelSystemLean … | EraseErrorCodes, MonitorMisfire |
| `$011B` | `ObdGoodTripCount` | 4 | 3 | ObdMisfireMilLogic, ObdProcessMonitorResult, ObdTripEndLogic | EraseErrorCodes, ObdProcessMonitorResult |
| `$011C` | `LastEmissionFault` | 3 | 3 | ObdProcessMonitorResult, ObdTripEndLogic | EraseErrorCodes, ObdProcessMonitorResult, ThrowNonCriticalError |
| `$011D` | `ISO_ErrBitStatus` | 3 | 3 | CaptureFreezeFrame, ObdFfPid02_StoredCode, ObdTripEndLogic | CaptureFreezeFrame, EraseErorrCodes, EraseErrorCodes |
| `$011E` | `ISO_ErrorBitRegister0` | 0 | 0 |  |  |
| `$011F` | `ISO_ErrorBitRegister1` | 1 | 0 | ObdFfPid03_FuelSystem |  |
| `$0120` | `ISO_ErrorBitRegister2` | 1 | 0 | ObdFfPid04_Load |  |
| `$0121` | `ISO_ErrorBitRegister3` | 1 | 0 | ObdFfPid05_Coolant |  |
| `$0122` | `ISO_ErrorBitRegister4` | 1 | 0 | ObdFfPid06_ShortTermTrim |  |
| `$0123` | `ISO_ErrorBitRegisterStored0` | 1 | 0 | ObdFfPid07_LongTermTrim |  |
| `$0124` | `ISO_ErrorBitRegisterStored1` | 1 | 0 | ObdFfPid0B_Map |  |
| `$0125` | `ISO_ErrorBitRegisterStored2` | 1 | 0 | ObdFfPid0C_Rpm |  |
| `$0126` | `ISO_ErrorBitRegisterStored3` | 1 | 0 | ObdFfPid0D_Speed |  |
| `$0127` | `ISO_ErrorBitRegisterStored4` | 5 | 7 | IsoFinishResponse, MonitorO2Response, StoreMAPVoltsAndCalcMAPValue | EraseErrorCodes, MonitorO2Response, StoreMAPVoltsAndCalcMAPValue |
| `$0128` | `ObdO2Test1Result` | 5 | 7 | IsoFinishResponse, MonitorO2Response, StoreMAPVoltsAndCalcMAPValue | EraseErrorCodes, MonitorO2Response, StoreMAPVoltsAndCalcMAPValue |
| `$0129` | `MisfireCondRpm` | 0 | 0 |  |  |
| `$012A` | `MisfireCondMap` | 0 | 0 |  |  |
| `$012B` | `MisfireCondFlags` | 8 | 2 | CrankMapRpmUpdate, MonitorMisfire, ObdMisfireMilLogic | MonitorMisfire |
| `$012C` | `MisfireCondCount` | 3 | 4 | MonitorMisfire | MonitorMisfire |
| `$012D` | `FuelSysCondRpm` | 0 | 0 |  |  |
| `$012E` | `FuelSysCondMap` | 0 | 0 |  |  |
| `$012F` | `FuelSysCondFlags` | 1 | 0 | ObdMisfireMilLogic |  |
| `$0130` | `FuelSysCondCount` | 0 | 4 |  | FuelSysLean_FailedPass, MonitorFuelSystemRich |
| `$0131` | `RpmScaleA` | 7 | 5 | CrankMapRpmUpdate, ResetAverageValues_MM, ResetInterrupt | ResetAverageValues_MM, ResetInterrupt |
| `$0132` | `RpmScaleA_LB` | 5 | 5 | CrankMapRpmUpdate, ResetAverageValues_MM | ResetAverageValues_MM, ResetInterrupt |
| `$0133` | `RpmScaleB` | 3 | 3 | CrankMapRpmUpdate, ResetAverageValues_MM | ResetAverageValues_MM, ResetInterrupt |
| `$0134` | `RpmScaleB_LB` | 3 | 3 | CrankMapRpmUpdate, ResetAverageValues_MM | ResetAverageValues_MM, ResetInterrupt |
| `$0135` | `FaultBitmap` | 0 | 0 |  |  |
| `$0149` | `SecAirFaultPasses` | 1 | 4 | MonitorSecondaryAir | EraseErrorCodes, MonitorSecondaryAir |
| `$014A` | `CoolantTempCopy1` | 2 | 1 | StoreMAPVoltsAndCalcMAPValue | CalculateInjectorPulsewidthForStarting_MM |
| `$014B` | `RoughRoadRpmFiltered_HB` | 5 | 1 | CrankMapRpmUpdate, ResetAverageValues_MM | ResetAverageValues_MM |
| `$014C` | `RoughRoadRpmFiltered_LB` | 4 | 1 | CrankMapRpmUpdate, ResetAverageValues_MM | ResetAverageValues_MM |
| `$014D` | `VssPulseCheck` | 1 | 1 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$014E` | `CrankActivityTimer` | 2 | 3 | ControlAsdRelay_MM, IncrementLoopCounters_MM | IncrementLoopCounters_MM, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent |
| `$014F` | `MinimumTimerCountBeforeMainloopCanContinue` | 2 | 1 | MainProgramLoop | SetupMainLoopCounter |
| `$0150` | `SubLoopRequests` | 3 | 2 | IncrementLoopCounters_MM, MainProgramLoop | IncrementLoopCounters_MM, MainProgramLoop |
| `$0151` | `CcdTxHeader` | 1 | 13 | CCDBusComs | CCD_Baro, CCD_BatVolts, CCD_Blank, CCD_ConfigConst1, CCD_CoolantTemp … |
| `$0152` | `CcdTxId` | 1 | 13 | CCDBusComs | CCD_Baro, CCD_BatVolts, CCD_Blank, CCD_ConfigConst1, CCD_CoolantTemp … |
| `$0153` | `CcdTxData1` | 1 | 3 | CCDBusComs | LinkSendInitFrame, PrepareCCDDataForXmit_MM_1 |
| `$0154` | `CcdTxData2` | 1 | 3 | CCDBusComs | LinkSendInitFrame, PrepareCCDDataForXmit_MM_1 |
| `$0156` | `CcdRxId` | 2 | 1 | CCDBusComs, PrepareCCDDataForXmit_MM_2 | CCDBusComs |
| `$0157` | `CcdRxData1` | 3 | 1 | CCDBusComs, CcdRx4_TcmLoad, CcdRx8_TcmGear | CCDBusComs |
| `$0158` | `CcdRxData2` | 2 | 1 | CCDBusComs, CcdRx4_TcmLoad | CCDBusComs |
| `$0159` | `LinkRegAddress` | 2 | 3 | LinkRegisterUpdate, LinkSendRegisterFrame | LinkRegisterUpdate |
| `$015A` | `LinkRegDataOutHi` | 1 | 1 | LinkSendRegisterFrame | LinkRegisterUpdate |
| `$015B` | `LinkRegDataOutLo` | 1 | 1 | LinkSendRegisterFrame | LinkRegisterUpdate |
| `$015C` | `LinkRegLastAddress` | 1 | 1 | LinkRegisterUpdate | LinkRegisterUpdate |
| `$015D` | `LinkRegDataInHi` | 3 | 1 | LinkRegisterUpdate, LinkSendRegisterFrame | LinkSendRegisterFrame |
| `$015E` | `LinkRegDataInLo` | 2 | 1 | LinkRegisterUpdate, LinkSendRegisterFrame | LinkSendRegisterFrame |
| `$015F` | `LinkFrameCHeader` | 2 | 2 | Isr_TOC1_Periodic, LinkSendFrameC | LinkSendInitFrame, LinkError |
| `$0160` | `LinkFrameCData1` | 1 | 1 | LinkSendFrameC | LinkSendInitFrame |
| `$0161` | `LinkFrameCData2` | 1 | 1 | LinkSendFrameC | LinkSendInitFrame |
| `$0162` | `LinkInitReplyStep` | 1 | 1 | Isr_TOC1_Periodic | LinkSendInitFrame |
| `$0163` | `LinkFrameCReply1` | 1 | 1 | LinkSendFrameC | LinkSendFrameC |
| `$0164` | `LinkFrameCReply2` | 1 | 1 | LinkSendFrameC | LinkSendFrameC |
| `$0165` | `LinkCommandByte` | 5 | 1 | AisDriveRoutine, CCDBusComs, LinkSendFrameC, LinkSendRegisterFrame | AisDriveRoutine |
| `$0166` | `LinkReplyHeader` | 8 | 4 | AisDriveRoutine, CCDBusComs, LinkSendFrameC, LinkSendRegisterFrame | AisDriveRoutine, CCDBusComs, LinkSendFrameC, LinkSendRegisterFrame |
| `$0167` | `LinkRetryCount` | 1 | 2 | LinkError | LinkError, Load05Into0167_SM |
| `$0168` | `DownloadCount_HB` | 1 | 2 | ExternalFlashWriteByte | ExternalFlashWriteByte |
| `$0169` | `DownloadCount_LB` | 1 | 2 | ExternalFlashWriteByte | ExternalFlashWriteByte |
| `$016A` | `DownloadAddress_HB` | 5 | 3 | DownloadHandler_Start, ExternalFlashWriteByte, EchoSerialData | DownloadHandler_Start, ExternalFlashWriteByte |
| `$016B` | `DownloadAddress_LB` | 5 | 3 | DownloadHandler_Start, ExternalFlashWriteByte, EchoSerialData | DownloadHandler_Start, ExternalFlashWriteByte |
| `$016C` | `LastCoolantTempVolts` | 3 | 2 | CheckAndFilterCoolantTempSensor_SM, UseDefaultCoolantTempLimpIn_MM | A2DAndStoreCoolantAndChargeTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$016D` | `LastChargeTempVolts` | 4 | 2 | CheckAndFilterChargeTempSensor_SM, StoreMAPVoltsAndCalcMAPValue, UseDefaultChargeTempLimpIn_MM | A2DAndStoreCoolantAndChargeTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$016E` | `AnalogMux01_AN4` | 0 | 2 |  | A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$016F` | `DownstreamO2Volts` | 12 | 2 | MonitorSecondaryAir, ObdPid15_O2Sensor2, SCI_DSO2SensorVolts, SwitchOrStayOpenLoop, VerifyOperationOfASDRelayAndO2Sensor_MM … | A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0170` | `AsdOutputVolts` | 6 | 2 | FilterAsdVolts_SM, CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM | A2DAndStoreAmbientTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0171` | `AmbientAirTempVolts` | 5 | 2 | UpdateBatteryAndAmbientTemp_SM, StoreMAPVoltsAndCalcMAPValue | A2DAndStoreAmbientTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0172` | `AnalogMux11_AN4` | 0 | 1 |  | CheckAndFilterAmbientTempSensor_SM |
| `$0173` | `BatteryTempVolts` | 3 | 1 | UpdateBatteryAndAmbientTemp_SM, StoreMAPVoltsAndCalcMAPValue | CheckAndFilterAmbientTempSensor_SM |
| `$0174` | `LastTpsVolts` | 4 | 2 | CheckThrottleRoutine_MM, FurtherMAPAndBaroDiagnostics2_SM, ObdPid11_Throttle | A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0175` | `CruiseControlSwitchStateAnalog` | 2 | 2 | CCD_SwitchState, ControlCruiseServo0_MM | A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0176` | `LinkReg58Data` | 1 | 4 | LinkRegisterUpdate | ControlPurgeSolenoid_MM |
| `$0177` | `LinkReg58DataLo` | 1 | 4 | LinkRegisterUpdate | ControlPurgeSolenoid_MM |
| `$0178` | `EgrMonSampleCount` | 3 | 4 | EgrMon_Accumulate, MonitorEgrFlow | EgrMon_Accumulate, EgrMon_FailedPass, EGR_CheckHiLoLimits, MonitorEgrFlow |
| `$0179` | `EgrMonSampleCount_LB` | 3 | 4 | EgrMon_Accumulate, MonitorEgrFlow | EgrMon_Accumulate, EgrMon_FailedPass, EGR_CheckHiLoLimits, MonitorEgrFlow |
| `$017A` | `EGR_Temp_1` | 4 | 2 | EgrMon_Accumulate, EGR_ResetEGRVars, MonitorEgrFlow | EGR_CheckHiLoLimits, MonitorEgrFlow |
| `$017B` | `EGR_Temp_2` | 2 | 2 | EgrMon_Accumulate | EgrMon_Accumulate, EGR_ResetEGRVars |
| `$017C` | `CcdTxSlot` | 1 | 1 | PrepareCCDDataForXmit_MM_1 | PrepareCCDDataForXmit_MM_1 |
| `$017D` | `Temp0_X` | 0 | 1 |  | HandleBaroReadRequirement_MM |
| `$017E` | `MapNoChangeCount` | 3 | 2 | ScheduleIgnitionCoils | ScheduleIgnitionCoils |
| `$017F` | `Temp1_X` | 1 | 1 | ClearO2SensorFeedbackCounterSigned_MM | TransFuel_IncludeTPSTransients |
| `$0180` | `BatVoltsDiagCounter` | 1 | 2 | BatteryVoltage_LowChargeTest | BatteryVoltage_LowChargeTest |
| `$0181` | `O2SwitchAdvance` | 1 | 2 | ControlAlternator | ControlAlternator |
| `$0182` | `AlternatorOnCount` | 1 | 2 | TurnAlternatorOff | TurnAlternatorOff, TurnAlternatorOn |
| `$0183` | `AlternatorDutyFiltered` | 7 | 1 | CalculateTargetIdleSpeed_MM, MonitorEvapPurgeFlow, StoreVariableRevLimit, TurnAlternatorOff | TurnAlternatorOff |
| `$0185` | `Factor_DecelLeanoutWhenMAPDecreasing_Temp` | 5 | 2 | CrankMapRpmUpdate, MonitorSecondaryAir, TransFuel_CalculateDecreasingMAPTransientFuel, TransFuel_StoreLeanOutFactor | CalculatePartThrottleTransientFuel, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0186` | `Timer_OffThrottleFuelEnrich2` | 3 | 2 | CrankMapRpmUpdate, MonitorSecondaryAir, TransFuel_CalculateDecreasingTPSTransientFuel | TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor |
| `$0187` | `FuelSysMonFlags` | 8 | 6 | FuelSysLean_FailedPass, MonitorFuelSystemLean, MonitorFuelSystemRich | FuelSysLean_FailedPass, MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$0188` | `FuelSysTrimSum` | 3 | 3 | MonitorFuelSystemLean, MonitorFuelSystemRich | MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$0189` | `FuelSysTrimSum_LB` | 3 | 3 | MonitorFuelSystemLean, MonitorFuelSystemRich | MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$018A` | `FuelSysLeanCount` | 1 | 2 | MonitorFuelSystemLean | FuelSysLean_FailedPass, MonitorFuelSystemLean |
| `$018B` | `FuelSysRichCount` | 3 | 4 | MonitorFuelSystemRich | MonitorFuelSystemRich |
| `$018C` | `SparkScatter` | 0 | 2 |  | CalculateSparkScatter |
| `$018D` | `O2SwitchAdvance` | 0 | 2 |  | CalculateIdleAdvance, SparkAdvance_BadO2 |
| `$018E` | `AdvanceTemporary` | 7 | 1 | CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, Interrupt_DwellTimerA, Interrupt_DwellTimerB, ObdPid0E_Advance … | ScheduleIgnitionCoils |
| `$018F` | `CoilDwellTime_A` | 5 | 1 | CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, Interrupt_DwellTimerB, ScheduleIgnitionCoils | StoreMAPVoltsAndCalcMAPValue |
| `$0190` | `CoilDwellTime_B` | 5 | 1 | CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, Interrupt_DwellTimerA, ScheduleIgnitionCoils | StoreMAPVoltsAndCalcMAPValue |
| `$0191` | `TpsFilteredForRetard1_HB` | 5 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, CheckForOtherRetardFactors | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0192` | `TpsFilteredForRetard1_LB` | 2 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0193` | `TpsFilteredForRetard2_HB` | 5 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, CheckForTPSRetard_NoAR | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0194` | *без имени* | 2 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0195` | `MaxAdvanceLookup` | 1 | 2 | LookupNormalAdvance | LookupNormalAdvance |
| `$0196` | `AdaptiveRetardValue_A` | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | LookupNormalAdvance |
| `$0197` | `Counter_DeltaEngineRPM_1` | 2 | 2 | IncrementDeltaRPMCounter_SM, SparkAdvance_BadO2 | CheckConditionsForDeltaRPMRetard, IncrementDeltaRPMCounter_SM |
| `$0198` | `DeltaRpmRetardHeld` | 2 | 3 | CheckConditionsForDeltaRPMRetard | CheckConditionsForDeltaRPMRetard, SparkAdvance_BadO2 |
| `$0199` | `DeltaRpmRetardTime` | 2 | 4 | CheckConditionsForDeltaRPMRetard | CheckConditionsForDeltaRPMRetard |
| `$019A` | `FuelLookupValue3D` | 2 | 5 | VerifyOperationOfASDRelayAndO2Sensor_MM | VerifyOperationOfASDRelayAndO2Sensor_MM |
| `$019B` | `PreviousMAPTemp` | 1 | 1 | PTU_Main | PTU_Main |
| `$019C` | `PtuHoldCounter` | 2 | 1 | PTU_SetPTUBits | PTU_SetPTUBits |
| `$019D` | `MisfireEventCount` | 2 | 2 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$019E` | `MisfireCount100` | 7 | 6 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$019F` | `MisfireBlockCount` | 1 | 2 | MonitorMisfire | MonitorMisfire |
| `$01A0` | `MisfireSum500` | 4 | 4 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$01A1` | `MisfireHealEvents` | 4 | 10 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$01A2` | `MisfireHealCount` | 5 | 8 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$01A3` | `MisfireHealBlocks` | 3 | 6 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$01A4` | `MisfireHealSum` | 4 | 6 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$01A5` | `MisfireInhibitEvents` | 5 | 5 | CrankMapRpmUpdate | CrankMapRpmUpdate |
| `$01A6` | `MisfireRecoveryEvents` | 2 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate |
| `$01A7` | `MisfireRoadFilterDelay` | 3 | 2 | CrankMapRpmUpdate, ResetAverageValues_MM | ResetAverageValues_MM, StoreMAPVoltsAndCalcMAPValue |
| `$01A8` | `MisfireRpmDrop_HB` | 0 | 1 |  | CrankMapRpmUpdate |
| `$01A9` | `MisfireRpmDrop_LB` | 0 | 1 |  | CrankMapRpmUpdate |
| `$01AA` | `StartCoolantTemp` | 3 | 1 | ExhGasRecirc_MM, MonitorMisfire, ObdWarmupCycleCheck | StoreMAPVoltsAndCalcMAPValue |
| `$01AB` | `MapBeforeUpdate` | 1 | 1 | CrankMapRpmUpdate | CrankInterrupt_CalculateFuel |
| `$01AC` | `CrankPeriodPrev` | 1 | 2 | IdleSpeedControl_ClosedThrottle | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AD` | *без имени* | 1 | 2 | IdleSpeedControl_ClosedThrottle | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AE` | `RpmHistory0` | 6 | 2 | IdleSpeedControl_ClosedThrottle, CrankMapRpmUpdate, ResetAverageValues_MM | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AF` | *без имени* | 6 | 2 | IdleSpeedControl_ClosedThrottle, CrankMapRpmUpdate, ResetAverageValues_MM | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B0` | `RpmHistory1` | 3 | 2 | CrankMapRpmUpdate, ResetAverageValues_MM | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B1` | *без имени* | 3 | 2 | CrankMapRpmUpdate, ResetAverageValues_MM | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B2` | `RpmHistory2` | 1 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B3` | *без имени* | 1 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B8` | `RoughRoadRpmChange_HB` | 1 | 1 | ResetAverageValues_MM | CrankMapRpmUpdate |
| `$01B9` | `RoughRoadRpmChange_LB` | 1 | 1 | ResetAverageValues_MM | CrankMapRpmUpdate |
| `$01BA` | `IdleRpmChangeFiltered_HB` | 1 | 1 | IdleSpeedControl_ClosedThrottle | IdleSpeedControl_ClosedThrottle |
| `$01BB` | *без имени* | 1 | 1 | IdleSpeedControl_ClosedThrottle | IdleSpeedControl_ClosedThrottle |
| `$01BC` | `IdleRpmChangeScaled_HB` | 1 | 1 | IdleSpeedControl_ClosedThrottle | IdleSpeedControl_ClosedThrottle |
| `$01BD` | *без имени* | 1 | 1 | IdleSpeedControl_ClosedThrottle | IdleSpeedControl_ClosedThrottle |
| `$01BE` | `IdleRpmDelta_HB` | 0 | 1 |  | IdleSpeedControl_ClosedThrottle |
| `$01BF` | *без имени* | 0 | 1 |  | IdleSpeedControl_ClosedThrottle |
| `$01C0` | `ModifiedDeltaRPMFractionReducing` | 2 | 1 | IdleSpeedControl_ClosedThrottle, CalculateIdleAdvance | IdleSpeedControl_ClosedThrottle |
| `$01C1` | `IdleRpmErrorIndex` | 2 | 1 | IdleSpeedControl_ClosedThrottle | IdleSpeedControl_ClosedThrottle |
| `$01C2` | `IdleRpmErrorTerm` | 2 | 1 | IdleSpeedControl_ClosedThrottle | IdleSpeedControl_ClosedThrottle |
| `$01C3` | `EngineIdleIncrDecrBit7` | 2 | 1 | IdleSpeedControl_ClosedThrottle, CalculateSparkScatter | IdleSpeedControl_ClosedThrottle |
| `$01C4` | `IdleRpmIntegral` | 2 | 2 | IdleSpeedControl_ClosedThrottle | IdleSpeedControl_ClosedThrottle |
| `$01C5` | `AisStepDelay` | 1 | 2 | AisDriveRoutine | AisDriveRoutine |
| `$01C6` | `LinkLastStatus` | 1 | 1 | AisDriveRoutine | AisDriveRoutine |
| `$01C7` | `GearChangeHoldTimer` | 6 | 3 | AisState5_ClosedThrottle, AisState6_SpeedControl, CalculateIdleAdvance, CalculateSparkAdvance_MM, CalculateTargetIdleSpeed_MM … | GearSwitch_UpdateHoldTimer, CalculateIdleAdvance, CalculateSparkAdvance_MM |
| `$01C8` | `AisLoadDelay_FanAc` | 3 | 9 | AisState4_ThrottleOpen, AisState5_ClosedThrottle, AisState6_SpeedControl | AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, AisState4_ThrottleOpen, AisState5_ClosedThrottle … |
| `$01C9` | `AisLoadDelay_PowerSteering` | 2 | 9 | AisState5_ClosedThrottle, AisState6_SpeedControl | AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, AisState4_ThrottleOpen, AisState5_ClosedThrottle … |
| `$01CA` | `TimeSinceAcOff` | 2 | 2 | CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM | CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM |
| `$01CB` | `TimeSincePowerSteeringLoad` | 2 | 2 | CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM | CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM |
| `$01CC` | `Counter_IdleControl2` | 2 | 4 | GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM | GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM |
| `$01CD` | `DecelMapLimit` | 1 | 1 | CrankMapRpmUpdate | CalculateAisPosition2 |
| `$01CE` | `VssCamPulses_Previous` | 2 | 2 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$01CF` | `VssCamPulses` | 3 | 3 | CrankInterrupt_CalculateFuel, Interrupt_SpeedometerSignal | CrankInterrupt_CalculateFuel, Interrupt_SpeedometerSignal |
| `$01D0` | `SpeedToRpmRatio` | 8 | 1 | CruiseSwitch_NoButton, CheckConditionsForDeltaRPMRetard, CheckErrorMaskingAndSetCodes_MM | CruiseSwitch_NoButton |
| `$01D1` | `OutputDriverStatus` | 2 | 1 | CruiseSwitch_NoButton | SendOutputDriverByte |
| `$01D2` | `TccRatioFiltered_HB` | 8 | 2 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01D3` | `TccRatioFiltered_LB` | 6 | 2 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01D4` | `TccSlipPasses` | 2 | 4 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01D5` | `TccReference_HB` | 2 | 3 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01D6` | `TccTpsFiltered_HB` | 3 | 1 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01D7` | `TccTpsFiltered_LB` | 3 | 1 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01D8` | `TccReference_LB` | 2 | 2 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01D9` | `TccSteadyPasses` | 2 | 4 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01DA` | `TccSlipEvents` | 1 | 3 | CheckErrorMaskingAndSetCodes_MM | CheckErrorMaskingAndSetCodes_MM |
| `$01DB` | `BreakInAcRunCounter` | 2 | 3 | AcState15_On_HighDemand, AcSelectNextState | AcState15_On_HighDemand, AcSelectNextState, FactoryBreakInMode_MM |
| `$01DC` | `AcPressureVolts` | 2 | 0 | DebounceAcAndPowerSteeringSwitches_SM, UpdateAcPressureBand_SM |  |
| `$01DF` | `IdleUpBatteryTimer` | 1 | 2 | CalculateTargetIdleSpeed_MM | CalculateTargetIdleSpeed_MM |
| `$01E1` | `TcmLoadByte` | 4 | 2 | AisState14_SpeedControl, CalculateAisPosition2, CalculateTargetIdleSpeed_MM | CcdRx4_TcmLoad, CheckTcmMessages_MM |
| `$01E2` | `TcmGearByte` | 3 | 1 | CalculateTargetIdleSpeed_MM, UpdateGearSwitch_MM | CcdRx8_TcmGear |
| `$01E3` | `AsyncFuelPulse_HB` | 5 | 2 | MonitorSecondaryAir, PTELookupLatency | PTELookupLatency |
| `$01E4` | *без имени* | 4 | 2 | PTELookupLatency | PTELookupLatency |
| `$01E5` | `AsyncFuel_PreviousTps` | 1 | 1 | PTELookupLatency | PTELookupLatency |
| `$01E6` | `AsyncFuel_TpsRise` | 1 | 1 | CheckCamCrankAlignment_SM | PTELookupLatency |
| `$01E7` | `SecAirRunTimer` | 4 | 4 | ExhGasRecirc_MM, MonitorSecondaryAir | ExhGasRecirc_MM |
| `$01E8` | `SecAirWindowFlags` | 3 | 5 | ExhGasRecirc_MM | ExhGasRecirc_MM |
| `$01E9` | `SecAirRestartFlag` | 2 | 3 | ExhGasRecirc_MM | ExhGasRecirc_MM |
| `$01EA` | `PurgeLearnFactor` | 4 | 3 | ControlPurgeSolenoid_MM | ControlPurgeSolenoid_MM |
| `$01EB` | `CylTrimSettleTime` | 4 | 5 | ControlPurgeSolenoid_MM | ControlPurgeSolenoid_MM, IncludeCylTrimWithAdaptiveCells |
| `$01EC` | `PurgeO2SwitchCount` | 1 | 4 | ControlPurgeSolenoid_MM | ControlPurgeSolenoid_MM |
| `$01ED` | `PurgeAirFlow` | 0 | 1 |  | IncludeCylTrimWithAdaptiveCells |
| `$01EE` | `Unused_01EE` | 0 | 0 |  |  |
| `$01EF` | `TcmGearMessageTimer` | 3 | 5 | CheckTcmMessages_MM, UpdateGearSwitch_MM | GearSwitch_UpdateHoldTimer, CcdRx4_TcmLoad, CheckTcmMessages_MM, UpdateGearSwitch_MM, StoreMAPVoltsAndCalcMAPValue |
| `$01F0` | `O2RespSpeedTimer` | 2 | 5 | MonitorO2Response | MonitorO2Response |
| `$01F1` | `O2RespSampleCount` | 1 | 2 | MonitorO2Response | MonitorO2Response |
| `$01F2` | `O2RespElapsed` | 6 | 2 | MonitorO2Response | MonitorO2Response |
| `$01F3` | `O2SwitchSeen` | 1 | 3 | MonitorO2Response | MonitorO2Response, SwitchOrStayOpenLoop |
| `$01F4` | `O2RespSwitches` | 2 | 2 | MonitorO2Response | MonitorO2Response |
| `$01F5` | `O2RespSteps` | 2 | 2 | MonitorO2Response | MonitorO2Response |
| `$01F6` | *без имени* | 2 | 2 | MonitorO2Response | MonitorO2Response |
| `$01F7` | `O2RespStepsTotal` | 2 | 3 | MonitorO2Response | MonitorO2Response |
| `$01F8` | `O2RespStepsTotal_LB` | 2 | 3 | MonitorO2Response | MonitorO2Response |
| `$01F9` | `O2RespSwitchesTotal` | 2 | 3 | MonitorO2Response | MonitorO2Response |
| `$01FA` | `O2RespLastVolts` | 1 | 2 | MonitorO2Response | MonitorO2Response |
| `$01FB` | `FanState` | 8 | 28 | AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, ControlFan_MM, FanStateCountdown_MM | FanState4_20_WaitLoadAdded, FanState5_21_RelayA, FanState9_25_RelayAB, FanState13_29_RelayB, FanState10_26_Settle … |
| `$01FC` | `AcState` | 44 | 27 | AcState15_On_HighDemand, AcRequest_OnLowDemand, AcRequest_OnHighDemand, AcRequest_Off, AcRequest_BackToLowDemand … | AcState0_4_WaitLoadReleased, AcState12_WaitLoadAdded, AcState15_On_HighDemand, AcRequest_OnLowDemand, AcRequest_OnHighDemand … |
| `$01FD` | `CoolingDemandFlags` | 25 | 4 | AcState15_On_HighDemand, AcState3_7_Off, AcSelectNextState, FanState3_RequestAB, FanSelectByDemandFlags … | UpdateAcPressureBand_SM, UpdateAcCoolantBand_SM, UpdateFanCoolantBand_SM, UpdateFanSpeedBand_SM |
| `$01FE` | `FanStateTimer` | 2 | 6 | FanState10_26_Settle, ControlFan_MM | FanState5_21_RelayA, FanState9_25_RelayAB, FanState13_29_RelayB, FanState10_26_Settle, ControlFan_MM |
| `$01FF` | `AcTimer` | 5 | 10 | AcState2_MinimumOffTime, AcState10_14_SettleOn, AcState6_CutoutTimeout | AcState2_MinimumOffTime, AcState6_ThrottleCutoutHold, AcState6_ThrottleCutoutHold, AcState9_13_ClutchOn, AcState10_14_SettleOn … |
| `$0200` | `Timer_RadSteamingCountdown` | 1 | 2 | ControlFan_MM | ControlFan_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0201` | `EvapFilterWeight` | 4 | 1 | MonitorEvapPurgeFlow | StoreMAPVoltsAndCalcMAPValue |
| `$0202` | `EvapStartDelay` | 1 | 2 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0203` | `EvapBaselineTime` | 2 | 2 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0204` | `EvapBaseAisPos` | 1 | 1 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0205` | `EvapBaseO2Trim` | 3 | 2 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0206` | `EvapBaseRpm` | 3 | 2 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0207` | *без имени* | 2 | 2 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0208` | `EvapTestO2Trim` | 2 | 2 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0209` | `EvapTestRpm` | 2 | 2 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$020A` | *без имени* | 1 | 2 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$020B` | `EvapPurgeDuty` | 5 | 3 | ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow | ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow |
| `$020C` | `EvapO2TrimNow` | 3 | 1 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$020D` | `IdleStepResidue` | 3 | 5 | IdleSpeedControl_ClosedThrottle, StoreKnockVoltsAvgCounter | IdleSpeedControl_ClosedThrottle, CheckAndSetMinSparkAdvance |
| `$020E` | `Timer_DelayBeforeUpdating_MINTHR` | 1 | 3 | CheckThrottle_AtFullThrottle | CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$020F` | `MinthrStartDelay` | 1 | 2 | CheckThrottle_AtFullThrottle | CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$0210` | `FuelSysMonHoldTimer` | 1 | 2 | MonitorFuelSystemRich | MonitorFuelSystemRich |
| `$0211` | `HotHighRpmTime_HB` | 3 | 2 | HotHighRpmTimer_Update, CalculatePartThrottleEnrichmentAndLatency_MM | HotHighRpmTimer_Update |
| `$0212` | *без имени* | 3 | 2 | HotHighRpmTimer_Update, CalculatePartThrottleEnrichmentAndLatency_MM | HotHighRpmTimer_Update |
| `$0213` | `HotHighRpmHoldTime_HB` | 1 | 4 | HotHighRpmTimer_Update | HotHighRpmTimer_Update, StoreMAPVoltsAndCalcMAPValue |
| `$0214` | *без имени* | 1 | 4 | HotHighRpmTimer_Update | HotHighRpmTimer_Update, StoreMAPVoltsAndCalcMAPValue |
| `$0215` | `Counter_BatteryVoltsOK` | 2 | 2 | IncrementBatteryVoltsOKCounter_MM | IncrementBatteryVoltsOKCounter_MM |
| `$0216` | `TcmMessageTimeout` | 1 | 2 | CheckTcmMessages_MM | CcdRx4_TcmLoad, CheckTcmMessages_MM |
| `$0217` | `PowerSteeringSwitchDebounce` | 2 | 2 | DebounceAcAndPowerSteeringSwitches_SM | DebounceAcAndPowerSteeringSwitches_SM |
| `$0218` | `AsdVoltsCheckDelay` | 3 | 2 | CheckHighAsdVoltsCondition_SM, FilterAsdVolts_SM, DetectHighAsdVolts_SM | FilterAsdVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0219` | `ObdMapValue` | 2 | 1 | CaptureFreezeFrame, ObdPid0B_Map | TurnAlternatorOff |
| `$021A` | `CoolantTempUnfiltered` | 2 | 2 | CaptureFreezeFrame, ObdPid05_Coolant | CheckAndFilterCoolantTempSensor_SM, StoreMAPVoltsAndCalcMAPValue |
| `$021B` | `ChargeTempUnfiltered` | 1 | 2 | ObdPid0F_IntakeAirTemp | CheckAndFilterChargeTempSensor_SM, StoreMAPVoltsAndCalcMAPValue |
| `$021C` | `DrbRamBuffer` | 0 | 1 |  | DRB_UseRAM2ForSpecialProgramRoutine |
| `$021E` | `DrbRamProgramEntry` | 1 | 0 | DRB_UseRAM2ForSpecialProgramRoutine |  |

## Регистры внешнего устройства ввода-вывода ($0400-$0437)

| Адрес | Имя | R | W | Читают | Пишут |
|---|---|---|---|---|---|
| `$0400` | `SwitchPortAccessReg1` | 12 | 0 | CheckGeneratorFieldFeedback_SM, DebounceAcAndPowerSteeringSwitches_SM, CrankInterrupt_HandleCamSensorRisingEdgeA, GetControlFeedback_DetermineIfShutdownRequired_MM, IncludeInjectorLatency … |  |
| `$0401` | `SwitchPortAccessReg2` | 6 | 0 | ATM_Tachometer, PTELookupLatency, VerifyOperationOfFuelInjectorDrivers_MM |  |
| `$0403` | `IODev_TachOut` | 0 | 1 |  | ATM_Tachometer |
| `$0409` | `IODev_SwitchesAndWatchdog` | 4 | 3 | ControlCruiseServo0_MM, IncrementOrClearDiagFaultCounter_SM, MainSubLoop, ResetCOPTimer | MainSubLoop, ResetCOPTimer |
| `$0410` | `IODev_InjectorCommand` | 1 | 4 | VerifyOperationOfFuelInjectorDrivers_MM | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, VerifyOperationOfFuelInjectorDrivers_MM |
| `$0418` | `IODev_TachPulse` | 0 | 1 |  | CrankMapRpmUpdate |
| `$0419` | *без имени* | 0 | 1 |  | CrankMapRpmUpdate |
| `$0424` | `InjectorPulsewidth_HB_Cyl1` | 1 | 2 | PTELookupLatency | IncludeInjectorLatency, PTELookupLatency |
| `$0425` | *без имени* | 1 | 2 | PTELookupLatency | IncludeInjectorLatency, PTELookupLatency |
| `$0428` | `InjectorPulsewidth_HB_Cyl2` | 1 | 2 | PTELookupLatency | IncludeInjectorLatency, PTELookupLatency |
| `$0429` | *без имени* | 1 | 2 | PTELookupLatency | IncludeInjectorLatency, PTELookupLatency |
| `$042C` | `InjectorPulsewidth_HB_Cyl3` | 1 | 2 | PTELookupLatency | IncludeInjectorLatency, PTELookupLatency |
| `$042D` | *без имени* | 1 | 2 | PTELookupLatency | IncludeInjectorLatency, PTELookupLatency |
| `$0430` | `InjectorPulsewidth_HB_Cyl4` | 1 | 2 | PTELookupLatency | IncludeInjectorLatency, PTELookupLatency |
| `$0431` | *без имени* | 1 | 2 | PTELookupLatency | IncludeInjectorLatency, PTELookupLatency |

## Внешнее ОЗУ (от $0438)

| Адрес | Имя | R | W | Читают | Пишут |
|---|---|---|---|---|---|
| `$0438` | `MisfireMilFlasher` | 3 | 2 | ObdMisfireMilLogic | ObdMisfireMilLogic |
| `$0439` | `MisfireMilHoldCount` | 3 | 3 | ObdMisfireMilLogic | ObdMisfireMilLogic |
| `$043B` | `FuelSystemStatus` | 2 | 5 | CaptureFreezeFrame, ObdPid03_FuelSystem | HandleAmTimer_MM, HandleO2Processing_MM, O2_UsingFeedback, SwitchOrStayOpenLoop |
| `$043C` | `MaxRPMxMaxMAPFraction` | 2 | 1 | CaptureFreezeFrame, ObdPid04_Load | CalculateMaxRPMxMaxMAPFraction_MM |
| `$043E` | `CatTestTimer` | 1 | 2 | MonitorCatalyst | MonitorCatalyst |
| `$043F` | *без имени* | 1 | 2 | MonitorCatalyst | MonitorCatalyst |
| `$0440` | `CatSettleTimer` | 1 | 3 | MonitorCatalyst | MonitorCatalyst |
| `$0441` | *без имени* | 1 | 3 | MonitorCatalyst | MonitorCatalyst |
| `$0442` | `CatWarmupEstimate` | 2 | 2 | MonitorCatalyst | MonitorCatalyst |
| `$0443` | `CatUpstreamSwitches_HB` | 1 | 2 | SwitchOrStayOpenLoop | MonitorCatalyst, SwitchOrStayOpenLoop |
| `$0444` | `CatUpstreamSwitches_LB` | 1 | 2 | SwitchOrStayOpenLoop | MonitorCatalyst, SwitchOrStayOpenLoop |
| `$0445` | `CatDownstreamSwitches_HB` | 2 | 2 | MonitorCatalyst, SwitchOrStayOpenLoop | MonitorCatalyst, SwitchOrStayOpenLoop |
| `$0446` | `CatDownstreamSwitches_LB` | 2 | 2 | MonitorCatalyst, SwitchOrStayOpenLoop | MonitorCatalyst, SwitchOrStayOpenLoop |
| `$0447` | `InjTimingCode` | 7 | 2 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency | IncludeInjectorLatency, StoreMAPVoltsAndCalcMAPValue |
| `$0448` | `InjTimingCode_Next` | 1 | 1 | IncludeInjectorLatency | PTELookupLatency |
| `$0449` | `CrankEventCounter` | 3 | 5 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, Isr_PAI_CamPhase | CrankInterrupt_FallingEdge, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent |
| `$044A` | `InjTimingRpmBand` | 1 | 1 | PTELookupLatency | PTELookupLatency |
| `$044B` | `InjTimingMapBand` | 1 | 1 | PTELookupLatency | PTELookupLatency |
| `$044C` | `AsyncFuel_MapAtTipIn` | 2 | 2 | PTELookupLatency | PTELookupLatency, StoreMAPVoltsAndCalcMAPValue |
| `$044D` | `AsyncFuel_RpmAtTipIn` | 2 | 1 | PTELookupLatency | PTELookupLatency |
| `$044E` | `InjectorFaultIndex` | 1 | 1 | VerifyOperationOfFuelInjectorDrivers_MM | CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$044F` | `AISEnleanmentPW` | 1 | 2 | IncludeInjectorLatency | TransFuel_StoreLeanOutFactor |
| `$0450` | `FuelReturnEvents` | 3 | 5 | CrankInterrupt_CalculateFuel, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency | ControlEngineCutout_MM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, Cutout_CheckRevLimitingValues, ShutOffEngineForThisRotation |
| `$0451` | `DeltaToDesiredAISPos` | 2 | 2 | TransFuel_StoreLeanOutFactor | TransFuel_StoreLeanOutFactor |
| `$0452` | `FuelPressureFactor` | 2 | 1 | IncludeInjectorLatency, PTELookupLatency | CalculateSumOfAllFuelModifiers_MM |
| `$0453` | `SpeedDecayDivider` | 2 | 1 | LinkSendInitFrame | LinkSendInitFrame |
| `$0454` | `LoopTimeWorst` | 1 | 1 | MainProgramLoop | MainProgramLoop |
| `$0455` | `LoopTimeLast` | 0 | 1 |  | MainProgramLoop |
| `$0456` | `MisfireLampHoldEvents` | 2 | 2 | CrankMapRpmUpdate, HandleO2Processing_MM | CrankMapRpmUpdate |
| `$0457` | `RpmRiseEvents` | 1 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate |
| `$0458` | `MisfireEventsElapsed` | 4 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate |
| `$0459` | `O2RespAcDelay` | 1 | 2 | MonitorO2Response | MonitorO2Response |
| `$045A` | `ObdTrimSettleTimer` | 2 | 3 | CrankInterrupt_CalculateFuel, MonitorFuelSystemRich | EgrMon_Accumulate, EgrMon_FailedPass, CrankInterrupt_CalculateFuel |
| `$045B` | `DsO2FaultTimer` | 2 | 6 | VerifyOperationOfDownstreamO2Sensor_MM | VerifyOperationOfDownstreamO2Sensor_MM |
| `$045C` | `DsO2FaultCount` | 3 | 2 | IsoFinishResponse, VerifyOperationOfDownstreamO2Sensor_MM | VerifyOperationOfDownstreamO2Sensor_MM |
| `$045D` | `MAPTemp_A` | 3 | 5 | HandleBaroReadRequirement_MM, ScheduleIgnitionCoils, TurnAlternatorOff | ResetInterrupt, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue, TurnAlternatorOff |
| `$045E` | `MAPTemp_B` | 3 | 4 | HandleBaroReadRequirement_MM, ScheduleIgnitionCoils, TurnAlternatorOff | ResetInterrupt, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue, TurnAlternatorOff |
| `$045F` | `EgrCamEvents` | 3 | 3 | ExhGasRecirc_MM, ScheduleIgnitionCoils | ExhGasRecirc_MM, ScheduleIgnitionCoils |
| `$0460` | `EgrStartDelay` | 1 | 2 | ExhGasRecirc_MM | ExhGasRecirc_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0461` | `BadMAPCOunter` | 2 | 1 | CheckForBadMAP, IncrementBadMAPCounter_MM | IncrementBadMAPCounter_MM |
| `$0462` | `FuelSysHighTrimCount` | 1 | 2 | MonitorFuelSystemRich | MonitorFuelSystemRich |
| `$0463` | `EvapTestFlags` | 3 | 3 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0468` | `EvapStartBattVolts` | 1 | 1 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$0469` | `EvapStartVar0183` | 1 | 1 | MonitorEvapPurgeFlow | MonitorEvapPurgeFlow |
| `$046C` | `EvapFailCount` | 1 | 1 | EvapMon_FailedPass | EvapMon_FailedPass |
| `$046D` | `CruiseHoldTimer` | 2 | 3 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$046E` | `AisAlternatorLoadSteps` | 5 | 1 | IdleSpeedControl_ClosedThrottle, AisState14_SpeedControl, CalculateAisOpenThrottlePosition, CalculateAisPosition1 | ControlAIS_MM |
| `$046F` | `AlternatorLoadFiltered` | 3 | 1 | ControlAIS_MM, Cutout_UseHysteresisToDetermineWhenToTurnFuelBackOn, TurnAlternatorOff | TurnAlternatorOff |
| `$0470` | `CylTrimRampTimer` | 1 | 3 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0471` | `CylTrimRampA` | 2 | 2 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0472` | `CylTrimRampB` | 2 | 2 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0473` | `FanDelayTimer` | 1 | 5 | FanState3_RequestAB | FanState3_RequestAB, FanState23_RelayA_Running, FanState27_RelayAB_Running |
| `$0474` | `FuelTrimSum` | 2 | 1 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM |
| `$0475` | `MisfireRecheckEvents` | 1 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate |
| `$0476` | `MisfireRpmDropLimit` | 3 | 1 | CrankMapRpmUpdate | LookupValueFor0476_SM |
| `$0477` | `CamCrankAngle` | 5 | 1 | CheckCamCrankAlignment_SM | CheckCamCrankAlignment_SM |
| `$0478` | `CrankTimerOverflows` | 4 | 9 | CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent, Isr_TIC3, Isr_TOF |
| `$0479` | `CrankEdgePeriod_HB` | 2 | 2 | CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent |
| `$047A` | *без имени* | 2 | 2 | CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent |
| `$047B` | `CamGateCount_HB` | 4 | 6 | CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge | CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, Isr_PAOV |
| `$047C` | *без имени* | 1 | 1 | CheckCamCrankAlignment_SM | CrankInterrupt_FallingEdge |
| `$047D` | `EventsOutOfGear` | 1 | 1 | CheckParkNeutralSwitch_MM | CrankInterrupt_CalculateFuel |
| `$047E` | `CounterOperatingNormal` | 1 | 2 | IncrementOrClearNormalOpCounter_SM | IncrementOrClearNormalOpCounter_SM |
| `$0480` | `DownloadState` | 1 | 2 | ExternalFlashWriteByte | AltSerialComsRoutine, ExternalFlashWriteByte |
| `$0481` | `DrbOverrideTarget` | 4 | 4 | ControlPurgeSolenoid_MM, ExhGasRecirc_MM, MonitorEgrFlow | EraseErrorCodes, DrbOverrideTimeout_MM |
| `$0482` | `DrbOverrideState` | 4 | 4 | ControlPurgeSolenoid_MM, ExhGasRecirc_MM, MonitorEgrFlow | EraseErrorCodes, DrbOverrideTimeout_MM |
| `$0483` | `DrbOverrideTimer` | 1 | 2 | DrbOverrideTimeout_MM | EraseErrorCodes, DrbOverrideTimeout_MM |
| `$0484` | `O2LoopFlagsCopy` | 0 | 1 |  | O2_UsingFeedback |
| `$0485` | `IsoStep` | 1 | 32 | IsoState16_ReceiveRequest | IsoState15_FirstByte, IsoState05_SendSync55, IsoState02, IsoState03, IsoState01 … |
| `$0486` | `ISODiagTestOffset` | 1 | 29 | HanldeISODiagnosticComs | IsoState15_FirstByte, IsoState05_SendSync55, IsoState02, IsoState03, IsoState01 … |
| `$0487` | `IsoRxEndPtr` | 8 | 2 | IsoState16_ReceiveRequest, IsoValidateRequest | IsoState15_FirstByte, IsoState16_ReceiveRequest |
| `$0488` | *без имени* | 8 | 2 | IsoState16_ReceiveRequest, IsoValidateRequest | IsoState15_FirstByte, IsoState16_ReceiveRequest |
| `$0489` | `IsoTxPtr_HB` | 1 | 2 | IsoState17_SendResponse | IsoFinishResponse, IsoState17_SendResponse |
| `$048A` | *без имени* | 1 | 2 | IsoState17_SendResponse | IsoFinishResponse, IsoState17_SendResponse |
| `$048B` | `IsoTxEndPtr_HB` | 3 | 1 | IsoFinishResponse, IsoState17_SendResponse | IsoFinishResponse |
| `$048C` | *без имени* | 3 | 1 | IsoFinishResponse, IsoState17_SendResponse | IsoFinishResponse |
| `$048D` | `IsoTimer` | 3 | 4 | UpdateIsoSessionTimer_SM, IsoState15_FirstByte, IsoState00_WaitBreak | UpdateIsoSessionTimer_SM, IsoState16_ReceiveRequest, IsoState14_Listen, IsoState17_SendResponse |
| `$048E` | `IsoReqHeader1` | 3 | 5 | IsoState01, IsoValidateRequest | IsoState02, IsoState01, IsoState00_WaitBreak, IsoBuildResponse |
| `$048F` | `IsoReqHeader2` | 4 | 6 | IsoState02, IsoState03, IsoValidateRequest | IsoState02, IsoState03, IsoState01, IsoBuildResponse |
| `$0490` | `IsoReqSource` | 2 | 3 | IsoState03, IsoValidateRequest | IsoState02, IsoState03, IsoBuildResponse |
| `$0491` | `IsoReqService` | 4 | 9 | IsoState03, IsoState16_ReceiveRequest, IsoBuildResponse, IsoValidateRequest | IsoFinishResponse, IsoState02, IsoState03, IsoState17_SendResponse |
| `$0492` | `IsoReqPid` | 6 | 11 | IsoFinishResponse, IsoState03, IsoValidateRequest | IsoFinishResponse, IsoState02, IsoState03 |
| `$0493` | `IsoRespData1` | 8 | 28 | IsoFinishResponse, IsoValidateRequest | IsoFinishResponse, ObdPid00_Supported, ObdPid01_MonitorStatus, ObdPid03_FuelSystem, ObdPid04_Load … |
| `$0494` | `IsoRespData2` | 0 | 26 |  | IsoFinishResponse, ObdFfPid03_FuelSystem, ObdFfPid04_Load, ObdFfPid05_Coolant, ObdFfPid06_ShortTermTrim … |
| `$0495` | `IsoRespData3` | 0 | 16 |  | IsoFinishResponse, ObdFfPid03_FuelSystem, ObdFfPid0C_Rpm, ObdFfPid02_StoredCode, ObdFfPid00_Supported … |
| `$0496` | `IsoRespData4` | 0 | 12 |  | IsoFinishResponse, ObdFfPid00_Supported, ObdPid00_Supported, ObdPid01_MonitorStatus |
| `$0497` | `IsoRespData5` | 0 | 6 |  | IsoFinishResponse, ObdFfPid00_Supported |
| `$0498` | `IsoDtcTemp_HB` | 1 | 1 | ObdFfPid02_StoredCode | ObdFfPid02_StoredCode |
| `$0499` | `IsoDtcCursor` | 9 | 6 | IsoFinishResponse, ObdFfPid02_StoredCode | IsoFinishResponse, ObdFfPid02_StoredCode |
| `$049A` | `IsoDtcRemaining` | 2 | 5 | IsoFinishResponse, IsoState17_SendResponse | IsoFinishResponse, IsoState02 |
| `$049B` | `DrbFastEcho` | 1 | 3 | XmitRequestedRamLocation_DRBIII | XmitRequestedRamLocation_DRBIII |
| `$049C` | `DrbFastAddress` | 1 | 2 | XmitRequestedRamLocation_DRBIII | XmitRequestedRamLocation_DRBIII |
| `$049D` | `DrbFastData` | 1 | 1 | XmitRequestedRamLocation_DRBIII | XmitRequestedRamLocation_DRBIII |
| `$049E` | `BitFlags049E` | 26 | 14 | AdaptiveMemory_UpdateCellIfRequired, CheckPowerSteeringSwitch_SM, CheckThrottleRoutine_MM, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, DRBIISerialCommunications_MM … | CheckPowerSteeringSwitch_SM, FurtherMAPAndBaroDiagnostics2_SM, IsoState00_WaitBreak, MonitorSecondaryAir, O2_UsingFeedback … |
| `$049F` | `DiagCounter_FaultCondition` | 1 | 2 | IncrementOrClearDiagFaultCounter_SM | IncrementOrClearDiagFaultCounter_SM |
| `$04A0` | `BaroFaultHealTimer` | 0 | 2 |  | FurtherMAPAndBaroDiagnostics2_SM |
| `$04A1` | `SecAirTestTries` | 1 | 3 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04A2` | `SecAirTestStep` | 1 | 3 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04A3` | `SecAirTestDelay_HB` | 4 | 9 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04A4` | `SecAirTestDelay_LB` | 4 | 9 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04A5` | `SecAirTestState` | 2 | 24 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04A6` | `SecAirTestTime_HB` | 4 | 10 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04A7` | `SecAirTestTime_LB` | 4 | 7 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04A8` | `SecAirTestStepSaved` | 1 | 4 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04A9` | `PreviousInjectorPWMaybe` | 1 | 1 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04AA` | *без имени* | 1 | 1 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04AB` | `SecAirTestRetries` | 2 | 3 | MonitorSecondaryAir | MonitorSecondaryAir |
| `$04AD` | `AirPumpDelayEvents` | 2 | 2 | CrankInterrupt_CalculateFuel, MonitorSecondaryAir | CrankInterrupt_CalculateFuel, MonitorSecondaryAir |
| `$04AE` | `AcClutchOnDelay` | 2 | 2 | AcState9_13_ClutchOn, UpdateAcClutchOnDelay_SM | DecideToUseDecelFuelCut, UpdateAcClutchOnDelay_SM |
| `$04AF` | `EgrMonFailCount` | 1 | 1 | EgrMon_FailedPass | EgrMon_FailedPass |
| `$04B0` | `FuelSysHealCounter` | 2 | 9 | MonitorFuelSystemLean, MonitorFuelSystemRich | FuelSysLean_FailedPass, MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$04B1` | `PteRampHighMap` | 4 | 2 | CalculatePartThrottleEnrichmentAndLatency_MM | CalculatePartThrottleEnrichmentAndLatency_MM |
| `$04B2` | `SecAirTrimStep_NeverWritten` | 2 | 0 | DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1 |  |
| `$04B3` | `DiagCounter_DSO2SensorSigned` | 4 | 2 | DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, DecrementDSO2SensorDiagnosticCounter_MM, MonitorSecondaryAir | DecrementDSO2SensorDiagnosticCounter_MM, MonitorSecondaryAir |
| `$04B4` | `DiagCounter_DSO2SensorDiagnostics` | 1 | 3 | DecrementDSO2SensorDiagnosticCounter_MM | DecrementDSO2SensorDiagnosticCounter_MM, MonitorSecondaryAir |
| `$04B5` | `DiagCounter_KnockSensorActive` | 1 | 2 | IncrementOrClearKnockDiagCounter_SM | IncrementOrClearKnockDiagCounter_SM |
| `$04B6` | `SystemStatusFlags` | 27 | 15 | CheckHighAsdVoltsCondition_SM, FilterAsdVolts_SM, CalculateTargetIdleSpeed_MM, CalculateVariableRevLimit_MM, CheckAnalog0170Limits2_SM … | FilterAsdVolts_SM, CalculateTargetIdleSpeed_MM, CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM, DetectHighAsdVolts_SM … |
| `$04B7` | `VarRevLimitCounterA` | 1 | 3 | StoreVariableRevLimit | StoreVariableRevLimit, TurnOffVariableRevLimit |
| `$04B8` | `VarRevLimitCounterB` | 1 | 2 | StoreVariableRevLimit | StoreVariableRevLimit, TurnOffVariableRevLimit |
| `$04B9` | `VariableRevLimit` | 2 | 9 | Cutout_DetermineLimpModeCutoutRPM, Cutout_SetOBCodeAndShutdown | CalculateVariableRevLimit_MM, StoreMAPVoltsAndCalcMAPValue, StoreVariableRevLimit, TurnOffVariableRevLimit, TurnOffVariableRevLimit2 … |
| `$04BA` | `VarRevLimitMAPRef` | 3 | 1 | StoreVariableRevLimit, TPSandMAP_OK, TurnOnVariableRevLimitNow | CalculateVariableRevLimit_MM |
| `$04BB` | `AsdVoltsCorrected` | 4 | 3 | FilterAsdVolts_SM, DetectHighAsdVolts_SM | FilterAsdVolts_SM |
| `$04BC` | `AsdVoltsCorrected_Previous` | 1 | 2 | DetectHighAsdVolts_SM | FilterAsdVolts_SM |
| `$04BD` | `AsdVoltsCorrected_AtStart` | 1 | 1 | DetectHighAsdVolts_SM | FilterAsdVolts_SM |
| `$04BE` | `Timer_ThermostatDiagnostics` | 1 | 3 | VerifyOperationOfThermostat_MM | StoreMAPVoltsAndCalcMAPValue, UseDefaultCoolantTempLimpIn_MM, VerifyOperationOfThermostat_MM |
| `$04BF` | `DebugRAM` | 2 | 0 | AltSerialComsRoutine, DebugMode_InjectorOverride |  |
| `$04C0` | `DebugTemp0` | 1 | 0 | AltSerialComsRoutine |  |
| `$04C1` | `DebugTemp1` | 2 | 0 | DebugMode_InjectorOverride |  |
| `$04C2` | `DebugTemp2` | 1 | 0 | DebugMode_InjectorOverride |  |
| `$04C3` | `DebugTemp3` | 1 | 2 | AltSerialComsRoutine | AltSerialComsRoutine |
| `$04C4` | `DebugTemp4Counter` | 0 | 0 |  |  |
| `$083E` | `Unref_083E` | 0 | 0 |  |  |

## Биты флагов

Биты, смысл которых расшифрован, из `annotations/ram_bits.json`. Сгенерированный исходник повторяет их в комментариях к инструкциям `bset`, `bclr`, `brset` и `brclr`.

### `$003A` `OutputDriverBits`

| Бит | Значение |
|---|---|
| 7 | клапан круиз-контроля |
| 6 | клапан круиз-контроля |
| 5 | выход вкл/выкл продувки (с опцией — вторичный воздух) |
| 4 | реле топливного насоса |
| 3 | реле вентилятора радиатора |
| 2 | реле ASD |
| 1 | клапан EGR |
| 0 | реле муфты компрессора кондиционера |

### `$0065` `BitFlags65`

| Бит | Значение |
|---|---|
| 7 | дроссель открыт (не холостой ход) |
| 6 | MINTHR поднят за это открытие дросселя |
| 5 | таймер замкнутого контура CLTIME истёк |
| 4 | замкнутый контур (обратная связь по O2) |
| 3 | шаг самокалибровки MINTHR выполнен |
| 2 | состояние O2 богато/бедно, меняется при каждом переключении O2 |
| 1 | обогащение при частичном дросселе включено |
| 0 | дроссель открыт полностью |

### `$0071` `BitFlags71`

| Бит | Значение |
|---|---|
| 7 | двигатель не работает (стоит или прокручивается стартером) |
| 4 | ожидается переход от пуска к работе |
| 1 | импульс коленвала после последнего расчёта катушек |

### `$00EE` `OutputBits2`

| Бит | Значение |
|---|---|
| 7 | скважность продувки задана принудительно (цель 1 DRB) |
| 6 | лампа Check Engine |
| 5 | клапан TCC / PTU |
| 4 | лампа зарядки |
| 3 | ключ нагрузки на линиях O2 (тест подогрева) |
| 0 | удержание питания после выключения зажигания (тест подогрева O2) |
