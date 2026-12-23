# Карта ОЗУ

Генерируется `tools/gen_ram_docs.py`; не редактируйте вручную. Имена берутся из `annotations/ram_symbols.json` (имена вида `Lxxxx` пока неизвестны). **R** и **W** — число инструкций, которые читают и пишут адрес (16-битное обращение считается для обоих байтов); в списках показано до пяти подпрограмм. Обращения через индексный регистр (например, `ldx #$0135`, затем `brset 6,x`) не учитываются, так что малый счёт не значит, что адрес не используется.

Соглашения об именах: описательное имя значит, что смысл известен. `Владелец_xxxx` (например, `MonEvap_0205`, `IsoTxPtr_HB`) — внутреннее состояние одной подпрограммы или модуля, смысл которого не расшифрован; `Var_xxxx` — переменная, общая для нескольких несвязанных подпрограмм; `BitFlagsxx` — байт, с которым работают только (или в основном) битовыми командами; `Unref_xxxx` — прямых обращений в коде нет. Строки без имени — младшие байты, к которым обращаются только 16-битной командой через предыдущий адрес.

Всего адресов: 657, с именами: 615; временных имён (`Lxxxx`) осталось: 0.

## ОЗУ прямой страницы ($0000-$00FF)

| Адрес | Имя | R | W | Читают | Пишут |
|---|---|---|---|---|---|
| `$0000` | `TrapCause` | 1 | 2 | Trap_IRQ | ResetInterrupt, Trap_IRQ |
| `$0001` | `TrapStackWord_HB` | 0 | 2 |  | ResetInterrupt, Trap_IRQ |
| `$0002` | `TrapStackWord_LB` | 0 | 2 |  | ResetInterrupt, Trap_IRQ |
| `$0003` | `RetainedRamSum_HB` | 5 | 3 | ResetInterrupt, StoreMAPVoltsAndCalcMAPValue, Trap_IRQ | GetControlFeedback_DetermineIfShutdownRequired_MM, MainSubLoop, ResetInterrupt |
| `$0004` | `RetainedRamSum_LB` | 6 | 3 | ResetInterrupt, StoreMAPVoltsAndCalcMAPValue, Trap_IRQ | GetControlFeedback_DetermineIfShutdownRequired_MM, MainSubLoop, ResetInterrupt |
| `$0005` | `MINTHR_LowestSessionTPS` | 19 | 7 | CalculateInjectorPulsewidthForStarting_MM, CalculateKnockRetard_MM, CheckErrorMaskingAndSetCodes_MM, CheckThrottle_AtFullThrottle, CheckThrottle_ErrorAlreadyFlagged … | CheckThrottle_AtFullThrottle, CheckThrottle_ErrorAlreadyFlagged, CheckThrottle_VehicleSpeedStillAboveDecelIdle, DRB_ResetLearnedValues, ResetInterrupt |
| `$0006` | `AverageKnockVolts` | 3 | 3 | CalculateAverageKnockVolts_SM, CalculateKnockRetard_MM | CalculateAverageKnockVolts_SM, ResetInterrupt |
| `$0007` | *без имени* | 2 | 3 | CalculateAverageKnockVolts_SM | CalculateAverageKnockVolts_SM, ResetInterrupt |
| `$0008` | `Timer_DacalCountdown` | 4 | 2 | CalculateAisPosition1, CalculateAisPosition2, CalculateDecelMapReference, IdleAirLearning_ClosedThrottle | IdleAirLearning_ClosedThrottle, ResetInterrupt |
| `$0009` | `CurrentAisPosition` | 8 | 6 | AdjustAisToDecelMapReference, AisDriveRoutine, AisState1_Cranking, AisZeroPositionGuard, IdleAirLearning_ClosedThrottle … | AisDriveRoutine, AisZeroPositionGuard, DRB_ResetLearnedValues, IdleAirLearning_ClosedThrottle, ResetInterrupt |
| `$000A` | `BitFlags_GearSwitches` | 38 | 16 | AdaptiveMemory_DetermineWhichCellApplies_MM, AisDriveRoutine, AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState1_Cranking … | AisDriveRoutine, CalculateIdleAdvance, DRB_ResetLearnedValues, DebounceAcAndPowerSteeringSwitches_SM, GearSwitch_UpdateHoldTimer … |
| `$000B` | `AsdVoltsFiltered` | 4 | 2 | DetectHighAsdVolts_SM, FilterAsdVolts_SM | FilterAsdVolts_SM |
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
| `$0023` | `ErrorCodeUpdateKeyOnCount` | 4 | 4 | FlashFaultCodes_MM, StoreFlashCodeInList, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes, StoreFlashCodeInList, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0024` | `ErrorCodeUpdateKeyOnCount2` | 1 | 3 | UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0025` | `ErrorCodeUpdateKeyOnCount3` | 1 | 2 | UpdateErrorTimersAndPossiblyClearErrors_MM | EraseErrorCodes, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0026` | `Cyl2_InjPWTrim` | 11 | 1 | AdaptiveMemory_UpdateCellIfRequired, DetermineIndividualInjectorTrims_MM, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | DRB_ResetLearnedValues |
| `$0027` | `Cyl1_InjPWTrim` | 10 | 1 | AdaptiveMemory_UpdateCellIfRequired, FindCyl1Trim, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | DRB_ResetLearnedValues |
| `$0028` | `Cyl3_InjPWTrim` | 10 | 1 | AdaptiveMemory_UpdateCellIfRequired, FindCyl3Trim, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | DRB_ResetLearnedValues |
| `$0029` | `CylTrimFlags` | 12 | 14 | ControlPurgeSolenoid_MM, DetermineIndividualInjectorTrims_MM, FindCyl1Trim, FindCyl3Trim, IncludeCylTrimWithAdaptiveCells … | ControlPurgeSolenoid_MM, DRB_ResetLearnedValues, DetermineIndividualInjectorTrims_MM, FindCyl1Trim, FindCyl3Trim … |
| `$002E` | `Counter_SpeedSensorInterrupt` | 2 | 2 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$002F` | *без имени* | 2 | 2 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0030` | `AdaptiveRetardIndex` | 6 | 3 | CalculateInjectorPulsewidthForEngineRunning, CalculateKnockRetard_MM, CheckForOtherRetardFactors, CrankFuel_ToCommonEnd, DecrementAdaptiveRetardFactor … | CalculateKnockRetard_MM, CrankFuel_ToCommonEnd, DecrementAdaptiveRetardFactor |
| `$0031` | `AISCounterIndex` | 3 | 1 | AisDriveRoutine | AisDriveRoutine |
| `$0032` | `BatteryVoltsTrim` | 2 | 1 | CcdTx_ScaleBatteryVolts, DetermineTargetBatteryVoltage_MM | FactoryBreakInMode_MM |
| `$0033` | `BaroPressure` | 33 | 3 | CCD_Baro, CalculateDecelMapReference, CalculateInjectorPulsewidthForStarting_MM, CalculateMaxRPMxMaxMAPFraction_MM, CalculatePurgeFlowFactors … | ResetInterrupt, SaveBaroPressure, StoreMAPVoltsAndCalcMAPValue |
| `$0034` | `AISSubIndex` | 4 | 5 | AisState_Unused, ControlAIS_MM, SelectAisStateA, SelectAisStateB | AisState0_EngineStopped, AisState_Unused, ControlAIS_MM, SelectAisStateA, SelectAisStateB |
| `$0035` | `WarmupCycleCount` | 2 | 5 | ObdAutoClearCodes, ObdWarmupCycleCheck | EraseErrorCodes, ObdAutoClearCodes, ObdProcessMonitorResult, ObdWarmupCycleCheck, ThrowNonCriticalError |
| `$0036` | `BitFlags36` | 3 | 4 | StoreVariableRevLimit, TPSandMAP_OK, TurnOnVariableRevLimitNow | StoreMAPVoltsAndCalcMAPValue, StoreVariableRevLimit, TurnOffVariableRevLimit, TurnOnVariableRevLimitNow |
| `$0037` | `BitFlags37` | 8 | 8 | AdaptiveMemory_UpdateCellIfRequired, ClearO2SensorFeedbackCounterSigned_MM, ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow, MonitorO2Response … | AdaptiveCell_SelectNotIdle, ControlPurgeSolenoid_MM |
| `$0038` | `EngineRunningTimeMaxFF` | 6 | 1 | ClearO2SensorFeedbackCounterSigned_MM, IncrementBatteryVoltsOKCounter_MM, IncrementLoopCounters_MM, KeyOffO2HeaterTest, ObdTripEndLogic | IncrementLoopCounters_MM |
| `$0039` | `StartInjectionStep` | 7 | 3 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue | IncludeInjectorLatency, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue |
| `$003A` | `OutputDriverBits` | 26 | 45 | ATM_ACClutchRelay, ATM_AllSolenoidsRelays, ATM_FanRelayA_Only, ATM_FanRelaysAB, ActuatorTestMode_MM … | ATM_ACClutchRelay, ATM_AllSolenoidsRelays, ATM_AsdRelayOn, ATM_EgrSolenoid, ATM_FanRelay … |
| `$003B` | `OutputDriverSentLast` | 2 | 1 | SendOutputDriverByte | SendOutputDriverByte |
| `$003C` | `OutputDriverErrorBits` | 1 | 1 | CruiseSwitch_NoButton | SendOutputDriverByte |
| `$003D` | `CruiseStatus_1` | 31 | 19 | CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton | CruiseScaleSaturate, CruiseSwitch_NoButton, StoreMAPVoltsAndCalcMAPValue |
| `$003E` | `CruiseStatus_2` | 9 | 16 | CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton | CruiseErrorToDuty, CruiseSwitch_NoButton |
| `$003F` | `Counter_Cruise_1` | 1 | 18 | CruiseSwitch_NoButton | CruiseSwitch_NoButton, StoreMAPVoltsAndCalcMAPValue |
| `$0040` | `CruiseSwitchDebounce` | 2 | 1 | ControlCruiseServo0_MM | ControlCruiseServo0_MM |
| `$0041` | `CruiseSwitchFlags` | 13 | 17 | CCD_SwitchState, ControlCruiseServo0_MM, CruiseErrorToDuty, CruiseSwitch_Bit2, CruiseSwitch_Cancel … | CruiseSwitch_Bit2, CruiseSwitch_Cancel, CruiseSwitch_NoButton, CruiseSwitch_Off, CruiseSwitch_OnOffButton … |
| `$0042` | `Counter_Cruise` | 2 | 8 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0043` | `Counter_TimerRegHalfOverflowBetweenSpeedoPulses` | 4 | 4 | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal, StoreMAPVoltsAndCalcMAPValue |
| `$0044` | `PreviousVehicleSpeed_HB` | 3 | 1 | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0045` | *без имени* | 3 | 1 | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0046` | `TimerOverflowsBetweenSpeedoPulses` | 4 | 4 | CruiseSwitch_NoButton, DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal, StoreMAPVoltsAndCalcMAPValue |
| `$0047` | `SpeedoSensorPulsewidth_HB` | 2 | 1 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0048` | *без имени* | 2 | 1 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$0049` | `VehicleSpeed_HB` | 62 | 3 | AcSelectNextState, AcState10_14_SettleOn, AcState15_On_HighDemand, AcState6_CutoutTimeout, CCD_VehicleSpeed … | CruiseSwitch_NoButton, Interrupt_SpeedometerSignal, LinkSendInitFrame |
| `$004A` | `VehicleSpeed_LB` | 45 | 3 | AcSelectNextState, AcState10_14_SettleOn, AcState15_On_HighDemand, AcState6_CutoutTimeout, CCD_VehicleSpeed … | CruiseSwitch_NoButton, Interrupt_SpeedometerSignal, LinkSendInitFrame |
| `$004B` | `VehicleSpeedScaled` | 22 | 3 | AisLoadStep_BySpeed, CalculateAisOpenThrottlePosition, CheckErrorMaskingAndSetCodes_MM, CheckThrottle_AtIdle, ControlCruiseServo1_MM … | CruiseSwitch_NoButton, Interrupt_SpeedometerSignal, LinkSendInitFrame |
| `$004C` | `Counter_Cruise_2` | 3 | 5 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$004D` | `Counter_Cruise_3` | 5 | 7 | CruiseErrorToDuty, CruiseSwitch_NoButton | CruiseErrorToDuty, CruiseSwitch_NoButton |
| `$004E` | `CruiseSpeedSetpoint` | 17 | 8 | CCD_ThrottlePos, CruiseErrorToDuty, CruiseInitialDuty, CruiseScaleSaturate, CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$004F` | `CruiseControlVar0` | 3 | 9 | CruiseScaleSaturate, CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0050` | `CruiseControlVar1` | 2 | 2 | CruiseScaleSaturate, CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0051` | `CruiseControlVar2` | 1 | 3 | CruiseScaleSaturate | CruiseScaleSaturate, CruiseSwitch_NoButton |
| `$0052` | `CruiseControlVar3` | 8 | 5 | CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton | CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton |
| `$0053` | `CruiseControlVar4` | 3 | 4 | CruiseSwitch_NoButton | CruiseSwitch_NoButton |
| `$0054` | `FaultMaturingSlot0` | 3 | 1 | CheckErrorMaskingAndSetCodes_MM, OutputErrorBits, UpdateErrorTimersAndPossiblyClearErrors_MM | UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0055` | `FaultMaturingSlot1` | 3 | 1 | CheckErrorMaskingAndSetCodes_MM, OutputErrorBits, UpdateErrorTimersAndPossiblyClearErrors_MM | UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0056` | `FaultMaturingCount0` | 0 | 1 |  | UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0057` | `FaultMaturingCount1` | 0 | 1 |  | UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0058` | `b58_IPL1` | 67 | 12 | AisState15_MapLimpIn, CCD_ToggleFlags, CalculateAverageKnockVolts_SM, CalculateKnockRetard_MM, CalculateSumOfAllFuelModifiers_MM … | CheckErrorMaskingAndSetCodes_MM, CheckLinkReply_TccSolenoid, CheckThrottle_BadTpsSignal, EraseErrorCodes, FurtherMAPAndBaroDiagnostics2_SM … |
| `$0059` | `b59_IPL2` | 11 | 10 | CalculateKnockRetard_MM, CheckCamCrankAlignment_SM, CheckErrorMaskingAndSetCodes_MM, CheckVehicleSpeedSensor_MM, EepromWriteStep_MM … | CheckCamCrankAlignment_SM, CheckCompanionChip_Unused, CheckLinkReply_Purge, CheckOutputDriver_Egr, CheckVehicleSpeedSensor_MM … |
| `$005A` | `b5a_IPL3` | 14 | 13 | CheckCamCrankAlignment_SM, CheckErrorMaskingAndSetCodes_MM, CheckParkNeutralSwitch_MM, CheckTcmMessages_MM, CrankInterrupt_CalculateFuel … | CcdRx4_TcmLoad, CheckCamCrankAlignment_SM, CheckLinkReply_Stepper, CheckOutputDriver_SecondaryAir, CheckParkNeutralSwitch_MM … |
| `$005B` | `CrankFaultRequests` | 3 | 4 | ProcessErrorBits_WorkWithData_MM | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankMapRpmUpdate, ProcessErrorBits_WorkWithData_MM, ScheduleIgnitionCoils |
| `$005C` | `FaultClearTimer` | 3 | 3 | ResetErrorCodeIfTimerExpired, UpdateErrorTimersAndPossiblyClearErrors_MM | ResetErrorCodeIfTimerExpired, SELECT_ERROR_BIT_POSITION_ROUT, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$005D` | `TimerOverflowsBetweenCamPulses` | 28 | 3 | CalculateSparkScatter, ClearErrorCodes, ControlAsdRelay_MM, ControlEngineCutout_MM, CrankFuel_ToCommonEnd … | CrankInterrupt_FallingEdge, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM, StoreMAPVoltsAndCalcMAPValue |
| `$005E` | `DistributorFallingEdgePulsewidth_HB` | 26 | 4 | CalculateAisPosition1, CalculateAisPosition2, CalculateDecelMapReference, CalculateSparkScatter, CheckCamCrankAlignment_SM … | CrankInterrupt_FallingEdge, CrankMapRpmUpdate |
| `$005F` | *без имени* | 9 | 4 | CheckCamCrankAlignment_SM, CrankMapRpmUpdate, CruiseSwitch_NoButton, Isr_TIC1_CrankEvent, ScheduleIgnitionCoils | CrankInterrupt_FallingEdge, CrankMapRpmUpdate |
| `$0060` | `Counter_TimerPastHalfwayBetweenCamPulses` | 4 | 3 | ControlAsdRelay_MM, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM | CrankInterrupt_FallingEdge, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0061` | `LastCamFallingEdgeTime` | 6 | 3 | CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankMapRpmUpdate, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM … | CrankInterrupt_FallingEdge, FlashFaultCodes_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0062` | `LastCamFallingEdgeTime_LB` | 6 | 3 | ClearErrorCodes, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankMapRpmUpdate … | ClearErrorCodes, CrankInterrupt_FallingEdge |
| `$0063` | `LastRisingEdgeTimeA_HB` | 2 | 1 | CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB | CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$0064` | *без имени* | 2 | 1 | CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB | CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$0065` | `BitFlags65` | 87 | 14 | AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateIdleAdvance, CalculateInjectorPulsewidthForEngineRunning … | CalculatePartThrottleEnrichmentAndLatency_MM, CheckThrottle_AtFullThrottle, CheckThrottle_ErrorAlreadyFlagged, CheckThrottle_VehicleSpeedStillAboveDecelIdle, HandleAmTimer_MM … |
| `$0066` | `BitFlags66` | 34 | 21 | AdaptiveMemory_UpdateCellIfRequired, CalculateIdleAdvance, CalculateSumOfAllFuelModifiers_MM, CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM … | CalculatePartThrottleEnrichmentAndLatency_MM, ControlCruiseServo1_MM, DRB_ResetLearnedValues, ExhGasRecirc_MM, HandleO2Processing_MM … |
| `$0067` | `BitFlags67` | 18 | 12 | AcSelectNextState, AcState15_On_HighDemand, AcState3_7_Off, CalculateAisOpenThrottlePosition, CalculateTargetIdleSpeed_MM … | AisZeroPositionGuard, ControlAsdRelay_MM, DebounceAcAndPowerSteeringSwitches_SM, GearSwitch_UpdateHoldTimer, HandleBaroReadRequirement_MM … |
| `$0068` | `BitFlags68` | 15 | 8 | AisOpenThrottle_ScaleAndStore, AisState13_ClosedThrottle, AisState14_SpeedControl, CalculateTargetIdleSpeed_MM, CheckAndFilterCoolantTempSensor_SM … | AisOpenThrottle_ScaleAndStore, CheckAndFilterCoolantTempSensor_SM, CheckThrottle_AtIdle, DebounceAcAndPowerSteeringSwitches_SM, PrepareCCDDataForXmit_MM_1 |
| `$0069` | `BitFlags69` | 17 | 22 | AisDriveRoutine, CheckLinkReply_Stepper, CrankInterrupt_CalculateFuel, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankMapRpmUpdate … | AisDriveRoutine, CheckLinkReply_Stepper, ControlEngineCutout_MM, CrankInterrupt_FallingEdge, Cutout_CheckMPHLimitingValues … |
| `$006A` | `BitFlags6a` | 12 | 12 | CalculateSparkScatter, CheckAndFilterChargeTempSensor_SM, ControlEngineCutout_MM, Cutout_CheckRevLimitingValues, Cutout_SpeedIsBelow128Mph … | AisPosition_ScaleAndStore, AisState12_ThrottleOpen, AisState14_SpeedControl, AisState4_ThrottleOpen, AisState6_SpeedControl … |
| `$006B` | `BitFlags6b` | 13 | 18 | AcSelectNextState, AcState15_On_HighDemand, CalculateSparkScatter, CalculateTargetIdleSpeed_MM, DealWithSpecialIdle_SetBasicTiming_MM … | AcSelectNextState, AcState15_On_HighDemand, CheckThrottle_AtFullThrottle, ControlAsdRelay_MM, DRBIISerialCommunications_MM … |
| `$006C` | `BitFlags6C` | 7 | 6 | CCD_SwitchState | CCD_SwitchState |
| `$006D` | `BitFlags6D` | 9 | 7 | AdjustAisToDecelMapReference, CheckIfCheckEngineLightShouldBeOn_B_MM, CheckOutputDriver_AcClutch, DebounceAcAndPowerSteeringSwitches_SM, MonitorO2Response | AIS_Init00DF, AdjustAisToDecelMapReference, CheckIfCheckEngineLightShouldBeOn_B_MM, DebounceAcAndPowerSteeringSwitches_SM, MonitorO2Response |
| `$006E` | `BitFlags6E` | 11 | 16 | AcSelectNextState, AcState15_On_HighDemand, ControlAirConditioning_MM, MonitorEgrFlow, MonitorSecondaryAir … | AcSelectNextState, AcState15_On_HighDemand, AcState6_CutoutTimeout, MonitorEgrFlow, MonitorSecondaryAir … |
| `$006F` | `IPL1` | 17 | 12 | BatteryVoltage_LowChargeTest, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CCD_ToggleFlags, CheckForErrorsAndSetCodes_MM, CheckGeneratorFieldFeedback_SM … | BatteryVoltage_LowChargeTest, CalculateAverageKnockVolts_SM, CheckForErrorsAndSetCodes_MM, CheckGeneratorFieldFeedback_SM, CrankInterrupt_CalculateFuel … |
| `$0070` | `IPL2` | 17 | 22 | CalculatePartThrottleEnrichmentAndLatency_MM, CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM, CheckConditionsForDeltaRPMRetard, CheckHighAsdVoltsCondition_SM … | BatteryVoltage_LowChargeTest, CalculatePartThrottleEnrichmentAndLatency_MM, CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM, CheckConditionsForDeltaRPMRetard … |
| `$0071` | `BitFlags71` | 77 | 15 | AisState0_EngineStopped, AisState1_Cranking, CCD_HandleAlarm, CCD_SwitchState, CalculateAverageKnockVolts_SM … | ControlCruiseServo1_MM, CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, IncrementLoopCounters_MM … |
| `$0072` | `BitFlags72` | 31 | 45 | BatteryVoltage_LowChargeTest, CCD_HandleAlarm, CheckCamCrankAlignment_SM, CheckGeneratorFieldFeedback_SM, ControlAlternator … | ATM_GeneratorField, BatteryVoltage_LowChargeTest, CCD_HandleAlarm, CheckCamCrankAlignment_SM, ControlAlternator … |
| `$0073` | `BitFlags73` | 9 | 16 | CruiseSwitch_NoButton, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, Interrupt_SpeedometerSignal, LinkSendInitFrame, OdometerInitAndEmrCheck_MM … | CruiseSwitch_NoButton, Interrupt_SpeedometerSignal, OdometerInitAndEmrCheck_MM, SwitchOrStayOpenLoop, VerifyOperationOfASDRelayAndO2Sensor_MM |
| `$0074` | `SyncFlags74` | 24 | 21 | ControlAsdRelay_MM, CrankFuel_ToCommonEnd, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | ControlAsdRelay_MM, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, Isr_PAI_CamPhase … |
| `$0075` | `SyncFlags75` | 13 | 20 | CoilDwellDecay_SM, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, Interrupt_DwellTimerA, Interrupt_DwellTimerB … | CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, CrankMapRpmUpdate … |
| `$0076` | `BitFlags76` | 5 | 15 | CrankMapRpmUpdate, UpdateIdleRpmDelta | CheckThrottle_AtIdle, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge, CrankMapRpmUpdate, DecideToUseDecelFuelCut … |
| `$0077` | `BitFlags77` | 17 | 14 | AcState3_7_Off, CalculateAisPosition1, CalculateAisPosition2, CalculateDecelMapReference, CalculateTargetIdleSpeed_MM … | AcState9_13_ClutchOn, CalculateTargetIdleSpeed_MM, UpdateAcTimer_SM |
| `$0078` | `TargetIdleSpeedHB` | 18 | 2 | AdaptiveMemory_DetermineWhichCellApplies_MM, CCD_EEPromData, CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM, CrankInterrupt_HandleCamSensorRisingEdgeA … | CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM |
| `$0079` | `TargetIdleSpeedLB` | 16 | 2 | CCD_EEPromData, CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM, Cutout_SpeedIsBelow128Mph, Cutout_UseHysteresisToDetermineWhenToTurnFuelBackOn … | CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM |
| `$007A` | `EngineRpm_HB` | 147 | 2 | AcSelectNextState, AcState10_14_SettleOn, AcState11_On_LowDemand, AcState15_On_HighDemand, AcState3_7_Off … | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$007B` | `EngineRpm_LB` | 39 | 2 | AcState10_14_SettleOn, AcState11_On_LowDemand, AcState3_7_Off, AdjustAisToDecelMapReference, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT … | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$007C` | `SignedDeltaRPM` | 9 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckConditionsForDeltaRPMRetard, CrankMapRpmUpdate | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007D` | `EngineRpmDouble_HB` | 5 | 1 | AdjustAisToDecelMapReference, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckCamCrankAlignment_SM, ClearKnockVoltsAvgCounter | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007E` | `EngineRpmDouble_LB` | 2 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007F` | `AverageRPMIncremental` | 3 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckConditionsForDeltaRPMRetard | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0080` | *без имени* | 2 | 1 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0081` | `Timer_BaroReadInterval` | 4 | 3 | HandleBaroReadRequirement_MM | HandleBaroReadRequirement_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0082` | `MapVolts` | 3 | 3 | CrankMapRpmUpdate, HandleBaroReadRequirement_MM, ScheduleIgnitionCoils | ResetInterrupt, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue |
| `$0083` | `MapPrevious` | 7 | 5 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculatePartThrottleTransientFuel, CheckCamCrankAlignment_SM, TransFuel_CalculateDecreasingMAPTransientFuel | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckThrottle_AtFullThrottle, ResetInterrupt, StoreMAPVoltsAndCalcMAPValue, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0084` | *без имени* | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0085` | `Factor_LeanoutOrEnrichTime_MAP` | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel | CalculatePartThrottleTransientFuel, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0086` | `TpsAverageValue_HB` | 6 | 4 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue, TransFuel_StoreLeanOutFactor |
| `$0087` | *без имени* | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor |
| `$0088` | `Factor_LeanoutOrEnrichTime_TPS` | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor | TransFuel_CalculateDecreasingTPSTransientFuel, TransFuel_IncludeTPSTransients |
| `$0089` | `Counter_MINTHR` | 1 | 2 | CheckThrottle_AtFullThrottle | CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$008A` | `TPSOverMINTHR` | 34 | 1 | AcSelectNextState, AcState10_14_SettleOn, AcState11_On_LowDemand, AcState15_On_HighDemand, AcState6_CutoutTimeout … | CheckThrottle_ErrorAlreadyFlagged |
| `$008B` | `MapValue` | 106 | 3 | AdaptiveMemory_DetermineWhichCellApplies_MM, AdjustAisToDecelMapReference, AisLoadStep_AcOff, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CCD_EngineRPM … | CrankMapRpmUpdate, ResetInterrupt, StoreMAPVoltsAndCalcMAPValue |
| `$008C` | `BatteryVolts` | 29 | 3 | AisDriveRoutine, BatteryVoltage_LowChargeTest, CCD_BatVolts, CalculateTargetIdleSpeed_MM, CheckAnalog0170Limits2_SM … | A2DAndStoreBatteryVolts_MM, ControlAlternator, ResetInterrupt |
| `$008D` | `O2SensorVolts` | 14 | 2 | DecrementDSO2SensorDiagnosticCounter_MM, HandleO2Processing_MM, MonitorO2Response, O2_UsingFeedback, ObdPid14_O2Sensor1 … | A2DAndStoreBatteryVolts_MM, ResetInterrupt |
| `$008E` | `KnockVolts` | 4 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, IncrementOrClearKnockDiagCounter_SM | Isr_TOC4_KnockSample, ResetInterrupt |
| `$008F` | `TpsVolts` | 33 | 2 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, CalculateInjectorPulsewidthForStarting_MM, CalculateKnockRetard_MM, CheckErrorMaskingAndSetCodes_MM … | CheckThrottle_ErrorAlreadyFlagged, StoreMAPVoltsAndCalcMAPValue |
| `$0090` | `CoolantTemp` | 109 | 3 | AMTimer_EngineRunning, AcSelectNextState, AcState10_14_SettleOn, AcState15_On_HighDemand, AisLoadStep_GearOff … | StoreCoolantTempValue, StoreMAPVoltsAndCalcMAPValue, UseDefaultCoolantTempLimpIn_MM |
| `$0091` | `ChargeTemp` | 11 | 3 | CCD_Baro, CalculateAverageKnockVolts_SM, CalculateIdleAdvance, CalculateSparkAdvance_MM, CalculateSumOfAllFuelModifiers_MM … | StoreChargeTempValue, StoreMAPVoltsAndCalcMAPValue, UseDefaultChargeTempLimpIn_MM |
| `$0092` | `AmbientAirTemp` | 9 | 2 | CCD_CoolantTemp, CalculateTargetIdleSpeed_MM, StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM, VerifyOperationOfAmbientTempSensor_MM | StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM |
| `$0093` | `TimeEngineRunningAlt` | 2 | 1 | CalculatePartThrottleEnrichmentAndLatency_MM, CalculateSumOfAllFuelModifiers_MM | CalculatePartThrottleEnrichmentAndLatency_MM |
| `$0094` | `Timer_FuelEnrich` | 3 | 1 | CalculateSumOfAllFuelModifiers_MM, DealWithSpecialIdle_SetBasicTiming_MM, O2_UsingFeedback | LOAD_FUELENRICHVAR |
| `$0095` | `InjectorLatencyPW` | 3 | 1 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency | PTELookupLatency |
| `$0096` | `MAPRescaledfor3D` | 3 | 1 | CalculateIdleAdvance, CalculateInjectorPulsewidthForEngineRunning, LookupNormalAdvance | CalculateInjectorPulsewidthForEngineRunning |
| `$0097` | `RPMRescaledfor3D` | 6 | 1 | CalculateIdleAdvance, CalculateInjectorPulsewidthForEngineRunning, CalculatePartThrottleEnrichmentAndLatency_MM, LookupNormalAdvance | RescaleEngineRPM_MM |
| `$0098` | `SumOfFuelModifiers_HB` | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | CalculateSumOfAllFuelModifiers_MM |
| `$0099` | *без имени* | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | CalculateSumOfAllFuelModifiers_MM |
| `$009A` | `InjectorPulsewidth_HB` | 10 | 5 | AdaptiveMemory_UpdateCellIfRequired, CrankInterrupt_HandleCamSensorRisingEdgeA, DRB_SendWordValue, HandleTransitionFromStartToRun, IncludeInjectorLatency … | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, StoreMAPVoltsAndCalcMAPValue, ThrottleFlooredWhileStarting_UnloadFuel |
| `$009B` | `InjectorPulsewidth_LB` | 10 | 5 | AdaptiveMemory_UpdateCellIfRequired, CrankInterrupt_HandleCamSensorRisingEdgeA, DRB_SendWordValue, HandleTransitionFromStartToRun, IncludeInjectorLatency … | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, StoreMAPVoltsAndCalcMAPValue, ThrottleFlooredWhileStarting_UnloadFuel |
| `$009C` | `BaseFuelModifier` | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | CalculateSumOfAllFuelModifiers_MM |
| `$009D` | *без имени* | 1 | 1 | CalculateInjectorPulsewidthForEngineRunning | CalculateSumOfAllFuelModifiers_MM |
| `$009E` | `ThrottleEnrichmentFactor` | 2 | 1 | CalculateInjectorPulsewidthForEngineRunning | PTEStoreThorttleFactor |
| `$009F` | `BaroCompFactorFuel` | 1 | 1 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM |
| `$00A0` | `ChargeTempCompFactorFuel` | 0 | 1 |  | CalculateSumOfAllFuelModifiers_MM |
| `$00A1` | `BaseInjectorPulsewidthX` | 2 | 1 | CalculateInjectorPulsewidthForEngineRunning, CalculatePurgeFlowFactors | CalculateInjectorPulsewidthForEngineRunning |
| `$00A2` | *без имени* | 2 | 1 | CalculateInjectorPulsewidthForEngineRunning, CalculatePurgeFlowFactors | CalculateInjectorPulsewidthForEngineRunning |
| `$00A3` | `Factor_StartFuelDecayIntoRunFuel` | 1 | 1 | HandleTransitionFromStartToRun | ThrottleFlooredWhileStarting_UnloadFuel |
| `$00A4` | `Factor_DecelLeanoutWhenMAPDecreasing` | 4 | 2 | CalculateSumOfAllFuelModifiers_MM, HandleO2Processing_MM, O2_UsingFeedback, SecAirTest_CheckFuelSteady | TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor |
| `$00A5` | `Unused_00A5` | 0 | 0 |  |  |
| `$00A6` | `Timer_OffThrottleFuelEnrich` | 9 | 1 | CalculateInjectorPulsewidthForEngineRunning, CalculatePartThrottleEnrichmentAndLatency_MM, CalculateSumOfAllFuelModifiers_MM, HandleO2Processing_MM, LookupNormalAdvance … | CalculatePartThrottleEnrichmentAndLatency_MM |
| `$00A7` | `Timer_O2InhibitSwitchingRichIdleToClosedLoop` | 2 | 3 | CalculatePartThrottleTransientFuel, HandleO2Processing_MM | CalculatePartThrottleTransientFuel, DealWithSpecialIdle_SetBasicTiming_MM, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$00A8` | `Pulsewidth_PartThrottleEnrichment_HB` | 4 | 2 | AcState2_MinimumOffTime, AcState3_7_Off, AdaptiveMemory_UpdateCellIfRequired, CalculateInjectorPulsewidthForEngineRunning | CalculateInjectorPulsewidthForStarting_MM, TransFuel_StoreLeanOutFactor |
| `$00A9` | *без имени* | 4 | 2 | AcState2_MinimumOffTime, AcState3_7_Off, AdaptiveMemory_UpdateCellIfRequired, CalculateInjectorPulsewidthForEngineRunning | CalculateInjectorPulsewidthForStarting_MM, TransFuel_StoreLeanOutFactor |
| `$00AA` | `Pulsewidth_AISEnrichment_HB` | 2 | 2 | CalculateInjectorPulsewidthForEngineRunning, IncludeInjectorLatency | IncludeInjectorLatency, TransFuel_StoreLeanOutFactor |
| `$00AB` | *без имени* | 2 | 2 | CalculateInjectorPulsewidthForEngineRunning, IncludeInjectorLatency | IncludeInjectorLatency, TransFuel_StoreLeanOutFactor |
| `$00AC` | `Counter_FallingEdgeEPP_MaxFF` | 2 | 3 | CalculatePartThrottleEnrichmentAndLatency_MM, CrankInterrupt_CalculateFuel | CalculatePartThrottleEnrichmentAndLatency_MM, CrankInterrupt_CalculateFuel |
| `$00AD` | `Counter_EPP_MaxFF` | 3 | 1 | CalculateInjectorPulsewidthForStarting_MM, CrankInterrupt_CalculateFuel | CrankInterrupt_CalculateFuel |
| `$00AE` | `TargetBatteryVolts` | 5 | 1 | BatteryVoltage_LowChargeTest, CCD_BatVolts, CalculateTargetIdleSpeed_MM, CheckForErrorsAndSetCodes_MM, ControlAlternator | DetermineTargetBatteryVoltage_MM |
| `$00AF` | `Counter_O2SensorFeedbackCount_Signed` | 23 | 12 | AdaptiveMemory_UpdateCellIfRequired, CalculateIdleAdvance, CalculateSumOfAllFuelModifiers_MM, CaptureFreezeFrame, ClearO2SensorFeedbackCounterSigned_MM … | AdaptiveMemory_UpdateCellIfRequired, CalculatePartThrottleEnrichmentAndLatency_MM, ClearO2SensorFeedbackCounterSigned_MM, Cutout_CheckMPHLimitingValues, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1 … |
| `$00B0` | `Timer_CountdownFromStartRunForAisFeedback` | 9 | 3 | AdjustAisToDecelMapReference, CheckThrottle_AtFullThrottle, CheckThrottle_VehicleSpeedStillAboveDecelIdle, ControlCruiseServo1_MM, HandleSparkScatter … | CheckThrottle_VehicleSpeedStillAboveDecelIdle, ControlCruiseServo1_MM, CrankFuel_ToCommonEnd |
| `$00B1` | `KeyOnOrEngineRunningTime` | 35 | 3 | ActuatorTestMode_MM, CCD_SwitchState, CalculateAisOpenThrottlePosition, CalculateAisPosition2, CalculateAverageKnockVolts_SM … | CrankFuel_ToCommonEnd, IncrementLoopCounters_MM, SetupATM |
| `$00B2` | `Counter_MainLoop` | 109 | 2 | AMTimer_EngineRunning, ATM_ACClutchRelay, ATM_AISMotorOpenClose, ATM_ASDRelay, ATM_AllSolenoidsRelays … | CrankFuel_ToCommonEnd, IncrementLoopCounters_MM |
| `$00B3` | `EngineRunningTimeBeforeStall` | 1 | 1 | AllowForHeatSoakAfterStall | IncrementLoopCounters_MM |
| `$00B4` | `Timer_AlternatorDutyCycle` | 5 | 1 | ControlAlternator, LinkSendInitFrame, TurnAlternatorOff | Isr_TOC1_Periodic |
| `$00B5` | `CountdownTimerFromKeyOn` | 13 | 4 | AisDriveRoutine, CheckLinkReply_HighByte, CheckLinkReply_LowByte, CrankMapRpmUpdate, EepromWriteStep_MM … | EepromWriteStep_MM, GetControlFeedback_DetermineIfShutdownRequired_MM |
| `$00B6` | `Timer_CLTIME_ClosedLoopTimer` | 4 | 7 | HandleO2Processing_MM, O2_InvalidSignal_InMiddleRange, O2_UsingFeedback | HandleAmTimer_MM, HandleO2Processing_MM, O2_InvalidSignal_InMiddleRange, O2_UsingFeedback, UseDefaultCoolantTempLimpIn_MM |
| `$00B7` | `Timer_O2CNTR_CountdownFromAbove196FtoEnableClosedLoop` | 5 | 3 | AMTimer_EngineRunning, CalculateIdleAdvance, O2_UsingFeedback, ObdSaveConditions, ObdSimilarConditions | AMTimer_EngineRunning, HandleAmTimer_MM |
| `$00B8` | `AdaptiveCellUpdateTimer_IncrementedEveryCamRisingEdge` | 2 | 5 | AdaptiveMemory_UpdateCellIfRequired | AdaptiveCell_SelectNotIdle, AdaptiveMemory_UpdateCellIfRequired, CrankMapRpmUpdate, O2_UsingFeedback |
| `$00B9` | `PointerIntoAdaptiveMemory` | 13 | 1 | AdaptiveCell_SelectNotIdle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CalculateSumOfAllFuelModifiers_MM, ControlPurgeSolenoid_MM … | AdaptiveCell_SelectNotIdle |
| `$00BA` | `ValueFromAdaptiveMemory` | 5 | 4 | CalculateSumOfAllFuelModifiers_MM, CaptureFreezeFrame, MonitorFuelSystemLean, MonitorFuelSystemRich, ObdPid07_LongTermTrim | AdaptiveMemory_UpdateCellIfRequired, DRB_ResetLearnedValues |
| `$00BB` | `Timer_OutOfClosedLoopMode` | 4 | 5 | O2HasNotToggled, SwitchOrStayOpenLoop, WorkWithPrimaryRamp | HandleO2Processing_MM, O2_StopUsingFeedback, SwitchOrStayOpenLoop, WorkWithPrimaryRamp |
| `$00BC` | `Timer_O2ToggleDuration` | 1 | 4 | WorkWithSecondaryRamp | CrankMapRpmUpdate, ModifyO2FeedbackCountVarToMaintainStoich_MM, O2_SensorStuckOnOneSideTooLong, SwitchOrStayOpenLoop |
| `$00BD` | `DesiredNewAisPosition` | 22 | 18 | AdjustAISPosition_A, AdjustAISPosition_B, AdjustAisToDecelMapReference, AisDriveRoutine, AisOpenThrottle_ScaleAndStore … | ATM_AISMotorOpenClose, ATM_AllSolenoidsRelays, AdjustAISPosition_A, AdjustAISPosition_B, AdjustAisToDecelMapReference … |
| `$00BE` | `Counter_AISACCompensation` | 2 | 1 | IdleAirLearning_ClosedThrottle, IncDecAISACCompensationCounter | IncDecAISACCompensationCounter |
| `$00BF` | `Counter_IdleControl` | 3 | 4 | AisState13_ClosedThrottle, CalculateIdleAdvance, UpdateGearSwitch_MM | AisState13_ClosedThrottle, GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM |
| `$00C0` | `BaroAISComp` | 9 | 1 | AisLoadStep_AcOff, AisLoadStep_AcOn, AisLoadStep_GearOff, AisLoadStep_GearOn, AisOpenThrottle_ScaleAndStore … | ControlAIS_MM |
| `$00C1` | `Timer_AisChanges` | 3 | 2 | AdjustAisToDecelMapReference, IncrementLoopCounters_MM | AdjustAisToDecelMapReference, IncrementLoopCounters_MM |
| `$00C2` | `AISACCompensation` | 6 | 2 | AisLoadStep_AcOff, AisLoadStep_AcOn, CalculateAisOpenThrottlePosition, CalculateDecelMapReference, IdleAirLearning_ClosedThrottle … | IdleAirLearning_ClosedThrottle, StoreMAPVoltsAndCalcMAPValue |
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
| `$00CF` | `DRBOffsetStored_HB` | 8 | 12 | EepromWriteStep_MM, FactoryBreakInMode_MM, OdometerInitAndEmrCheck_MM | CCD_HandleAlarm, CheckCamCrankAlignment_SM, DRB_ResetEMR, DRB_ResetLearnedValues, FactoryBreakInMode_MM … |
| `$00D0` | `DRBOffsetStored_LB` | 3 | 11 | EepromWriteStep_MM | CCD_HandleAlarm, CheckCamCrankAlignment_SM, DRB_ResetEMR, DRB_ResetLearnedValues, FactoryBreakInMode_MM … |
| `$00D1` | `ATMOffset` | 7 | 6 | ActuatorTestMode_MM, ControlAIS_MM, ControlAirConditioning_MM, ControlAlternator, ControlFan_MM … | ATM_SerialOut, ActuatorTestMode_MM, ControlAsdRelay_MM, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent … |
| `$00D2` | `DRBPointer1` | 9 | 32 | ATM_AllSolenoidsRelays, AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, CheckIfCheckEngineLightShouldBeOn_MM, ControlAsdRelay_MM … | AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, ClearErrorCodes, ControlAsdRelay_MM, DRBIISerialCommunications_MM … |
| `$00D3` | `DRBPointer2` | 23 | 12 | AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, ControlAsdRelay_MM, DRB_OverrideOutput, DRB_ResetEMR … | AltSerialComsRoutine, ControlAsdRelay_MM, DRBIISerialCommunications_MM, FlashFaultCodes_MM, OutputErrorBits … |
| `$00D4` | `DRBPointer3` | 11 | 5 | DRB_OverrideOutput, DRB_ResetEMR, DRB_RunProgramBuffer, DRB_SendWordValue, DRB_WriteProgramBuffer … | DRBIISerialCommunications_MM, DRB_RunProgramBuffer, DRB_SendWordValue, SendConstValues |
| `$00D5` | `DRBSerialMode` | 13 | 14 | AltSerialComsRoutine, ByteModeDownload_SM, CalculateTargetIdleSpeed_MM, ControlAsdRelay_MM, DRBIIOuput_MM … | AltSerialComsRoutine, DRBIISerialCommunications_MM, DebugMode_EnterFastSerial, DownloadHandler_Start, Download_ResetState … |
| `$00D6` | `CCDFlags4` | 3 | 5 | CCD_ToggleFlags | CCD_HandleAlarm, CCD_ToggleFlags, CcdRx1_TheftAlarm |
| `$00D7` | `CCDFlags5` | 11 | 10 | AisDriveRoutine, CCD_HandleAlarm, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency | AisDriveRoutine, CCD_HandleAlarm, CcdRx1_TheftAlarm, PrepareCCDDataForXmit_MM_2 |
| `$00D8` | `CCDFlags6` | 5 | 3 | CCD_HandleAlarm, CcdRx1_TheftAlarm | CCD_HandleAlarm |
| `$00D9` | `CylTrim_Adaptive_Var1` | 5 | 6 | AdaptiveMemory_UpdateCellIfRequired, ControlPurgeSolenoid_MM, MonitorO2Response, O2_UsingFeedback | AdaptiveCell_SelectNotIdle, ControlPurgeSolenoid_MM, DRB_ResetLearnedValues |
| `$00DA` | `CylTrim_Flags_1` | 11 | 11 | AdaptiveCell_SelectNotIdle, ControlPurgeSolenoid_MM, DetermineIndividualInjectorTrims_MM, MonitorEvapPurgeFlow | AdaptiveCell_SelectNotIdle, ControlPurgeSolenoid_MM, DRB_ResetLearnedValues, IncludeCylTrimWithAdaptiveCells |
| `$00DB` | `CylTrim_Flags_2` | 1 | 2 | AdaptiveMemory_UpdateCellIfRequired | AdaptiveMemory_UpdateCellIfRequired |
| `$00DC` | `Counter_FuelEngRunning` | 8 | 14 | CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency | ControlEngineCutout_MM, CrankInterrupt_HandleCamSensorRisingEdgeA, Cutout_CheckRevLimitingValues, IncludeInjectorLatency |
| `$00DD` | `EGRVar2` | 1 | 2 | MonitorEgrFlow | EGR_CheckHiLoLimits, ExhGasRecirc_MM |
| `$00DE` | `MAPReferenceValueAIS` | 4 | 2 | AdjustAisToDecelMapReference, AisLoadStep_AcOff, IdleAirLearning_ClosedThrottle | CalculateAisPosition1, CalculateDecelMapReference |
| `$00DF` | `AisMapFollowDelay` | 1 | 2 | AdjustAisToDecelMapReference | AIS_Init00DF, AdjustAisToDecelMapReference |
| `$00E0` | `AisLoadFlagsRequested` | 60 | 16 | AcRequest_BackToLowDemand, AcRequest_Off, AcRequest_Off4_Unused, AcRequest_OnHighDemand, AcRequest_OnLowDemand … | AdjustAISPosition_A, AdjustAISPosition_B, AisPosition_ScaleAndStore, AisState12_ThrottleOpen, AisState13_ClosedThrottle … |
| `$00E1` | `AisLoadFlagsApplied` | 51 | 21 | AcRequest_BackToLowDemand, AcRequest_Off, AcRequest_Off4_Unused, AcRequest_OnHighDemand, AcRequest_OnLowDemand … | AisPosition_ScaleAndStore, AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, AisState15_MapLimpIn … |
| `$00E2` | `TempA` | 4 | 2 | CalculatePartThrottleEnrichmentAndLatency_MM | CalculatePartThrottleEnrichmentAndLatency_MM |
| `$00E3` | `BitFlagsE3` | 8 | 14 | CalculateSumOfAllFuelModifiers_MM, ControlPurgeSolenoid_MM | ControlPurgeSolenoid_MM, IncludeCylTrimWithAdaptiveCells |
| `$00E4` | `PurgeDuty` | 2 | 1 | ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow | ControlPurgeSolenoid_MM |
| `$00E5` | `BitFlagsE5` | 9 | 13 | CrankMapRpmUpdate, MonitorMisfire, ResetAverageValues_MM | CheckThrottle_VehicleSpeedStillAboveDecelIdle, CrankMapRpmUpdate, MonitorMisfire, ResetAverageValues_MM, StoreMAPVoltsAndCalcMAPValue |
| `$00E6` | `MisfireCylBits` | 3 | 5 | CrankMapRpmUpdate, MonitorMisfire | CrankMapRpmUpdate, MonitorMisfire |
| `$00E7` | `MisfireCylConfirmed` | 6 | 4 | MonitorMisfire, ObdMisfireSelectCode, ObdProcessMonitorResult | MonitorMisfire, ObdMisfireSelectCode, ObdProcessMonitorResult |
| `$00E8` | `BatteryTemp` | 4 | 2 | DetermineTargetBatteryVoltage_MM, UpdateBatteryAndAmbientTemp_SM | StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM |
| `$00E9` | `AcMinOffTimer` | 2 | 2 | AcState2_MinimumOffTime | AcState1_ClutchOff, AcState2_MinimumOffTime |
| `$00EA` | `LinkRequestFlags` | 16 | 9 | AisDriveRoutine, CCDBusComs, Isr_TOC1_Periodic, LinkRegisterUpdate, LinkSendFrameC … | AisDriveRoutine, CCDBusComs, LinkRegisterUpdate, LinkSendFrameC, LinkSendInitFrame … |
| `$00EB` | `LinkStatusFlags` | 9 | 8 | AisDriveRoutine, CCDBusComs, CheckCompanionChip_Unused, Isr_TOC1_Periodic, LinkRegisterUpdate … | AisDriveRoutine, CCDBusComs, CheckCompanionChip_Unused, LinkRegisterUpdate, LinkSendFrameC … |
| `$00EC` | `LinkReg48Data` | 1 | 2 | LinkRegisterUpdate | CheckIfCheckEngineLightShouldBeOn_B_MM |
| `$00ED` | `SwitchInputs` | 15 | 3 | CCD_SwitchState, CalculateTargetIdleSpeed_MM, CheckThrottle_VehicleSpeedStillAboveDecelIdle, CruiseSwitch_NoButton, DebounceAcAndPowerSteeringSwitches_SM … | LinkRegisterUpdate, StoreMAPVoltsAndCalcMAPValue |
| `$00EE` | `OutputBits2` | 11 | 30 | ActuatorTestMode_MM, CCD_SwitchState, CheckErrorMaskingAndSetCodes_MM, ControlPurgeSolenoid_MM, FlashFaultCodes_MM … | ATM_AllSolenoidsRelays, ATM_TccSolenoid, CheckBatVoltsFlag, CheckIfCheckEngineLightShouldBeOn_B_MM, ControlPurgeSolenoid_MM … |
| `$00EF` | `OutputBits2Lo` | 4 | 6 | ATM_FanRelaysAB, CruiseSwitch_NoButton, LinkRegisterUpdate | ATM_FanRelaysAB, CruiseErrorToDuty, FanRelays_A, FanRelays_AB |
| `$00F0` | `LinkInputWordHi` | 4 | 1 | CheckLinkReply_HighByte, KeyOffO2HeaterTest, O2LoadTestSample | LinkRegisterUpdate |
| `$00F1` | `LinkInputWordLo` | 1 | 1 | CheckLinkReply_LowByte | LinkRegisterUpdate |
| `$00F2` | `LinkInitStep` | 2 | 3 | Isr_TOC1_Periodic, LinkSendInitFrame | Isr_TOC1_Periodic, LinkError, LinkSendInitFrame |
| `$00F3` | `CamCrankBalance` | 8 | 12 | CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent, StoreMAPVoltsAndCalcMAPValue | CheckCamCrankAlignment_SM, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent, StoreMAPVoltsAndCalcMAPValue |
| `$00F4` | `Temp0` | 122 | 128 | AdaptiveCell_SelectNotIdle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CCD_EEPromData, CCD_VehicleSpeed … | AdaptiveCell_SelectNotIdle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CCD_EEPromData, CCD_VehicleSpeed … |
| `$00F5` | `Temp1` | 67 | 69 | CaculateChecksum, CalculateDecelMapReference, CalculateInjectorPulsewidthForStarting_MM, CalculatePartThrottleEnrichmentAndLatency_MM, CalculateSparkAdvance_MM … | CaculateChecksum, CalculateDecelMapReference, CalculateInjectorPulsewidthForStarting_MM, CalculatePartThrottleEnrichmentAndLatency_MM, CalculatePurgeFlowFactors … |
| `$00F6` | `Temp2` | 26 | 22 | CheckConditionsForDeltaRPMRetard, ControlPurgeSolenoid_MM, CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton … | CalculatePartThrottleTransientFuel, CalculatePurgeFlowFactors, CheckConditionsForDeltaRPMRetard, CruiseErrorToDuty, CruiseScaleSaturate … |
| `$00F7` | `Temp3` | 19 | 17 | CheckConditionsForDeltaRPMRetard, CruiseErrorToDuty, CruiseScaleSaturate, KeyOffO2HeaterTest, PTELookupLatency … | CalculatePartThrottleTransientFuel, CheckConditionsForDeltaRPMRetard, CruiseScaleSaturate, O2LoadTestSample, PTELookupLatency … |
| `$00F8` | `Temp4` | 26 | 22 | AisLoadStep_AcOff, AisLoadStep_AcOn, AisLoadStep_GearOff, AisLoadStep_GearOn, AisOpenThrottle_ScaleAndStore … | AisLoadStep_AcOff, AisLoadStep_AcOn, AisLoadStep_GearOff, AisLoadStep_GearOn, AisOpenThrottle_ScaleAndStore … |
| `$00F9` | `Temp5` | 39 | 24 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CalculateSparkScatter, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge … |
| `$00FA` | `Temp6` | 33 | 17 | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … |
| `$00FB` | `LastDistributorFallingEdgeTime` | 38 | 17 | CrankFuel_ToCommonEnd, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB … | CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, IncludeInjectorLatency … |
| `$00FC` | *без имени* | 32 | 12 | CrankFuel_ToCommonEnd, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB … | CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, IncludeInjectorLatency, Isr_TIC1_CrankEvent … |
| `$00FD` | `InjCylinderMask` | 21 | 19 | CCDBusComs, CrankInterrupt_FallingEdge, IncludeInjectorLatency, LinkSendFrameC, LinkSendInitFrame … | CCDBusComs, CrankInterrupt_FallingEdge, IncludeInjectorLatency, LinkSendFrameC, LinkSendInitFrame … |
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
| `$0112` | `ObdMonStatus_SecondaryAir` | 13 | 5 | AdaptiveMemory_UpdateCellIfRequired, ControlPurgeSolenoid_MM, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, EraseErrorCodes, ModifyO2FeedbackCountVarToMaintainStoich_MM … | EraseErrorCodes, MonitorSecondaryAir, SecAirTest14_Pass, SecAirTest8_SetTrim, SecAirTest_CheckConditions |
| `$0113` | `ObdMonStatus_O2HeaterUp` | 2 | 1 | EraseErrorCodes, LinkRegisterUpdate | EraseErrorCodes |
| `$0114` | `ObdMonStatus_O2HeaterDown` | 2 | 1 | EraseErrorCodes, LinkRegisterUpdate | EraseErrorCodes |
| `$0115` | `ObdMonStatus_Egr` | 9 | 5 | EGR_CheckHiLoLimits, EGR_ResetEGRVars, EgrMon_Accumulate, EgrMon_FailedPass, EraseErrorCodes … | EGR_CheckHiLoLimits, EGR_ResetEGRVars, EgrMon_Accumulate, EgrMon_FailedPass, EraseErrorCodes |
| `$0116` | `ObdMonStatus_EvapPurge` | 7 | 3 | CalculateAisOpenThrottlePosition, EraseErrorCodes, EvapMon_Abort, IdleAirLearning_ClosedThrottle, MonitorEvapPurgeFlow … | EraseErrorCodes, EvapMon_Abort, MonitorEvapPurgeFlow |
| `$0117` | `ObdMonStatus_FuelRich` | 13 | 8 | ControlPurgeSolenoid_MM, EraseErrorCodes, MonitorFuelSystemRich, O2_UsingFeedback | EraseErrorCodes, MonitorFuelSystemRich |
| `$0118` | `ObdMonStatus_FuelLean` | 7 | 5 | EraseErrorCodes, FuelSysLean_FailedPass, MonitorFuelSystemLean | EraseErrorCodes, FuelSysLean_FailedPass, MonitorFuelSystemLean |
| `$0119` | `ObdMonStatus_Misfire` | 6 | 4 | EraseErrorCodes, MonitorMisfire, StoreMAPVoltsAndCalcMAPValue | EraseErrorCodes, MonitorMisfire |
| `$011A` | `ObdStatusFlags` | 12 | 2 | EgrMon_FailedPass, FuelSysLean_FailedPass, MonitorEgrFlow, MonitorEvapPurgeFlow, MonitorFuelSystemLean … | EraseErrorCodes, MonitorMisfire |
| `$011B` | `ObdGoodTripCount` | 4 | 3 | ObdCountGoodTrip, ObdMisfireMilLogic, ObdProcessMonitorResult, ObdTripEndLogic | EraseErrorCodes, ObdClearGoodTrips, ObdCountGoodTrip |
| `$011C` | `LastEmissionFault` | 3 | 3 | ObdCountGoodTrip, ObdTripEndLogic | EraseErrorCodes, ObdProcessMonitorResult, ThrowNonCriticalError |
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
| `$0149` | `SecAirFaultPasses` | 1 | 4 | SecAirTest14_Pass | EraseErrorCodes, SecAirTest14_Pass |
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
| `$015F` | `LinkFrameCHeader` | 2 | 2 | Isr_TOC1_Periodic, LinkSendFrameC | LinkError, LinkSendInitFrame |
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
| `$016A` | `DownloadAddress_HB` | 5 | 3 | DownloadHandler_Start, Download_CheckAddress, ExternalFlashWriteByte | DownloadHandler_Start, ExternalFlashWriteByte |
| `$016B` | `DownloadAddress_LB` | 5 | 3 | DownloadHandler_Start, Download_CheckAddress, ExternalFlashWriteByte | DownloadHandler_Start, ExternalFlashWriteByte |
| `$016C` | `LastCoolantTempVolts` | 3 | 2 | CheckAndFilterCoolantTempSensor_SM, UseDefaultCoolantTempLimpIn_MM | A2DAndStoreCoolantAndChargeTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$016D` | `LastChargeTempVolts` | 4 | 2 | CheckAndFilterChargeTempSensor_SM, StoreMAPVoltsAndCalcMAPValue, UseDefaultChargeTempLimpIn_MM | A2DAndStoreCoolantAndChargeTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$016E` | `AnalogMux01_AN4` | 0 | 2 |  | A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$016F` | `DownstreamO2Volts` | 12 | 2 | ObdPid15_O2Sensor2, SCI_DSO2SensorVolts, SecAirTest10_WaitRich, SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean … | A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0170` | `AsdOutputVolts` | 6 | 2 | CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM, FilterAsdVolts_SM | A2DAndStoreAmbientTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0171` | `AmbientAirTempVolts` | 5 | 2 | StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM | A2DAndStoreAmbientTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0172` | `AnalogMux11_AN4` | 0 | 1 |  | CheckAndFilterAmbientTempSensor_SM |
| `$0173` | `BatteryTempVolts` | 3 | 1 | StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM | CheckAndFilterAmbientTempSensor_SM |
| `$0174` | `LastTpsVolts` | 4 | 2 | CheckThrottleRoutine_MM, FurtherMAPAndBaroDiagnostics2_SM, ObdPid11_Throttle | A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0175` | `CruiseControlSwitchStateAnalog` | 2 | 2 | CCD_SwitchState, ControlCruiseServo0_MM | A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0176` | `LinkReg58Data` | 1 | 4 | LinkRegisterUpdate | ControlPurgeSolenoid_MM |
| `$0177` | `LinkReg58DataLo` | 1 | 4 | LinkRegisterUpdate | ControlPurgeSolenoid_MM |
| `$0178` | `EgrMonSampleCount` | 3 | 4 | EgrMon_Accumulate, MonitorEgrFlow | EGR_CheckHiLoLimits, EgrMon_Accumulate, EgrMon_FailedPass, MonitorEgrFlow |
| `$0179` | `EgrMonSampleCount_LB` | 3 | 4 | EgrMon_Accumulate, MonitorEgrFlow | EGR_CheckHiLoLimits, EgrMon_Accumulate, EgrMon_FailedPass, MonitorEgrFlow |
| `$017A` | `EGR_Temp_1` | 4 | 2 | EGR_ResetEGRVars, EgrMon_Accumulate, MonitorEgrFlow | EGR_CheckHiLoLimits, MonitorEgrFlow |
| `$017B` | `EGR_Temp_2` | 2 | 2 | EgrMon_Accumulate | EGR_ResetEGRVars, EgrMon_Accumulate |
| `$017C` | `CcdTxSlot` | 1 | 1 | PrepareCCDDataForXmit_MM_1 | PrepareCCDDataForXmit_MM_1 |
| `$017D` | `Temp0_X` | 0 | 1 |  | HandleBaroReadRequirement_MM |
| `$017E` | `MapNoChangeCount` | 3 | 2 | ScheduleIgnitionCoils | ScheduleIgnitionCoils |
| `$017F` | `Temp1_X` | 1 | 1 | ClearO2SensorFeedbackCounterSigned_MM | TransFuel_IncludeTPSTransients |
| `$0180` | `BatVoltsDiagCounter` | 1 | 2 | BatteryVoltage_LowChargeTest | BatteryVoltage_LowChargeTest |
| `$0181` | `O2AdvanceIncrement` | 1 | 2 | ControlAlternator | ControlAlternator |
| `$0182` | `AlternatorOnCount` | 1 | 2 | TurnAlternatorOff | TurnAlternatorOff, TurnAlternatorOn |
| `$0183` | `AlternatorDutyFiltered` | 7 | 1 | CalculateTargetIdleSpeed_MM, MonitorEvapPurgeFlow, StoreVariableRevLimit, TurnAlternatorOff | TurnAlternatorOff |
| `$0185` | `Factor_DecelLeanoutWhenMAPDecreasing_Temp` | 5 | 2 | CrankMapRpmUpdate, SecAirTest_CheckFuelSteady, TransFuel_CalculateDecreasingMAPTransientFuel, TransFuel_StoreLeanOutFactor | CalculatePartThrottleTransientFuel, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0186` | `Timer_OffThrottleFuelEnrich2` | 3 | 2 | CrankMapRpmUpdate, SecAirTest_CheckFuelSteady, TransFuel_CalculateDecreasingTPSTransientFuel | TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor |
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
| `$019A` | `O2DiagCounter` | 2 | 5 | VerifyOperationOfASDRelayAndO2Sensor_MM | VerifyOperationOfASDRelayAndO2Sensor_MM |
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
| `$01AC` | `CrankPeriodPrev` | 1 | 2 | UpdateIdleRpmDelta | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AD` | *без имени* | 1 | 2 | UpdateIdleRpmDelta | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AE` | `RpmHistory0` | 6 | 2 | CrankMapRpmUpdate, ResetAverageValues_MM, UpdateIdleRpmDelta | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AF` | *без имени* | 6 | 2 | CrankMapRpmUpdate, ResetAverageValues_MM, UpdateIdleRpmDelta | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B0` | `RpmHistory1` | 3 | 2 | CrankMapRpmUpdate, ResetAverageValues_MM | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B1` | *без имени* | 3 | 2 | CrankMapRpmUpdate, ResetAverageValues_MM | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B2` | `RpmHistory2` | 1 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B3` | *без имени* | 1 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B8` | `RoughRoadRpmChange_HB` | 1 | 1 | ResetAverageValues_MM | CrankMapRpmUpdate |
| `$01B9` | `RoughRoadRpmChange_LB` | 1 | 1 | ResetAverageValues_MM | CrankMapRpmUpdate |
| `$01BA` | `IdleRpmChangeFiltered_HB` | 1 | 1 | UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01BB` | *без имени* | 1 | 1 | UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01BC` | `IdleRpmChangeScaled_HB` | 1 | 1 | UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01BD` | *без имени* | 1 | 1 | UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01BE` | `IdleRpmDelta_HB` | 0 | 1 |  | UpdateIdleRpmDelta |
| `$01BF` | *без имени* | 0 | 1 |  | UpdateIdleRpmDelta |
| `$01C0` | `ModifiedDeltaRPMFractionReducing` | 2 | 1 | CalculateIdleAdvance, UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01C1` | `IdleRpmErrorIndex` | 2 | 1 | UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01C2` | `IdleRpmErrorTerm` | 2 | 1 | UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01C3` | `EngineIdleIncrDecrBit7` | 2 | 1 | CalculateSparkScatter, UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01C4` | `IdleRpmIntegral` | 2 | 2 | UpdateIdleRpmDelta | UpdateIdleRpmDelta |
| `$01C5` | `AisStepDelay` | 1 | 2 | AisDriveRoutine | AisDriveRoutine |
| `$01C6` | `LinkLastStatus` | 1 | 1 | AisDriveRoutine | AisDriveRoutine |
| `$01C7` | `GearChangeHoldTimer` | 6 | 3 | AisState5_ClosedThrottle, AisState6_SpeedControl, CalculateIdleAdvance, CalculateSparkAdvance_MM, CalculateTargetIdleSpeed_MM … | CalculateIdleAdvance, CalculateSparkAdvance_MM, GearSwitch_UpdateHoldTimer |
| `$01C8` | `AisLoadDelay_FanAc` | 3 | 9 | AisState4_ThrottleOpen, AisState5_ClosedThrottle, AisState6_SpeedControl | AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, AisState4_ThrottleOpen, AisState5_ClosedThrottle … |
| `$01C9` | `AisLoadDelay_PowerSteering` | 2 | 9 | AisState5_ClosedThrottle, AisState6_SpeedControl | AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, AisState4_ThrottleOpen, AisState5_ClosedThrottle … |
| `$01CA` | `TimeSinceAcOff` | 2 | 2 | CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM | CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM |
| `$01CB` | `TimeSincePowerSteeringLoad` | 2 | 2 | CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM | CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM |
| `$01CC` | `Counter_IdleControl2` | 2 | 4 | GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM | GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM |
| `$01CD` | `DecelMapLimit` | 1 | 1 | CrankMapRpmUpdate | CalculateAisPosition2 |
| `$01CE` | `VssCamPulses_Previous` | 2 | 2 | Interrupt_SpeedometerSignal | Interrupt_SpeedometerSignal |
| `$01CF` | `VssCamPulses` | 3 | 3 | CrankInterrupt_CalculateFuel, Interrupt_SpeedometerSignal | CrankInterrupt_CalculateFuel, Interrupt_SpeedometerSignal |
| `$01D0` | `SpeedToRpmRatio` | 8 | 1 | CheckConditionsForDeltaRPMRetard, CheckErrorMaskingAndSetCodes_MM, CruiseSwitch_NoButton | CruiseSwitch_NoButton |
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
| `$01DB` | `BreakInAcRunCounter` | 2 | 3 | AcSelectNextState, AcState15_On_HighDemand | AcSelectNextState, AcState15_On_HighDemand, FactoryBreakInMode_MM |
| `$01DC` | `AcPressureVolts` | 2 | 0 | DebounceAcAndPowerSteeringSwitches_SM, UpdateAcPressureBand_SM |  |
| `$01DF` | `IdleUpBatteryTimer` | 1 | 2 | CalculateTargetIdleSpeed_MM | CalculateTargetIdleSpeed_MM |
| `$01E1` | `TcmLoadByte` | 4 | 2 | CalculateAisPosition2, CalculateDecelMapReference, CalculateTargetIdleSpeed_MM | CcdRx4_TcmLoad, CheckTcmMessages_MM |
| `$01E2` | `TcmGearByte` | 3 | 1 | CalculateTargetIdleSpeed_MM, UpdateGearSwitch_MM | CcdRx8_TcmGear |
| `$01E3` | `AsyncFuelPulse_HB` | 5 | 2 | PTELookupLatency, SecAirTest_CheckFuelSteady | PTELookupLatency |
| `$01E4` | *без имени* | 4 | 2 | PTELookupLatency | PTELookupLatency |
| `$01E5` | `AsyncFuel_PreviousTps` | 1 | 1 | PTELookupLatency | PTELookupLatency |
| `$01E6` | `AsyncFuel_TpsRise` | 1 | 1 | CheckCamCrankAlignment_SM | PTELookupLatency |
| `$01E7` | `SecAirRunTimer` | 4 | 4 | ControlSecondaryAir_MM, SecAirTest1_WaitPumpOn, SecAirTest3_WaitPumpOff | ControlSecondaryAir_MM |
| `$01E8` | `SecAirWindowFlags` | 3 | 5 | ControlSecondaryAir_MM | ControlSecondaryAir_MM |
| `$01E9` | `SecAirRestartFlag` | 2 | 3 | ControlSecondaryAir_MM | ControlSecondaryAir_MM |
| `$01EA` | `PurgeLearnFactor` | 4 | 3 | ControlPurgeSolenoid_MM | ControlPurgeSolenoid_MM |
| `$01EB` | `CylTrimSettleTime` | 4 | 5 | ControlPurgeSolenoid_MM | ControlPurgeSolenoid_MM, IncludeCylTrimWithAdaptiveCells |
| `$01EC` | `PurgeO2SwitchCount` | 1 | 4 | ControlPurgeSolenoid_MM | ControlPurgeSolenoid_MM |
| `$01ED` | `PurgeAirFlow` | 0 | 1 |  | CalculatePurgeFlowFactors |
| `$01EE` | `Unused_01EE` | 0 | 0 |  |  |
| `$01EF` | `TcmGearMessageTimer` | 3 | 5 | CheckTcmMessages_MM, UpdateGearSwitch_MM | CcdRx4_TcmLoad, CheckTcmMessages_MM, GearSwitch_UpdateHoldTimer, StoreMAPVoltsAndCalcMAPValue, UpdateGearSwitch_MM |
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
| `$01FB` | `FanState` | 8 | 28 | AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, ControlFan_MM, FanStateCountdown_MM | ControlFan_MM, FanGoTo0_Stopped, FanGoTo12_Stopped, FanGoTo16_Running, FanGoTo20_Running … |
| `$01FC` | `AcState` | 44 | 27 | AcRequest_BackToLowDemand, AcRequest_Off, AcRequest_Off4_Unused, AcRequest_OnHighDemand, AcRequest_OnLowDemand … | AcRequest_BackToLowDemand, AcRequest_Off, AcRequest_Off4_Unused, AcRequest_OnHighDemand, AcRequest_OnLowDemand … |
| `$01FD` | `CoolingDemandFlags` | 25 | 4 | AcSelectNextState, AcState15_On_HighDemand, AcState3_7_Off, FanSelectByDemandFlags, FanState19_OffRunning … | UpdateAcCoolantBand_SM, UpdateAcPressureBand_SM, UpdateFanCoolantBand_SM, UpdateFanSpeedBand_SM |
| `$01FE` | `FanStateTimer` | 2 | 6 | FanState10_26_Settle, FanState_Settle | FanState10_26_Settle, FanState13_29_RelayB, FanState1_17_Off, FanState5_21_RelayA, FanState9_25_RelayAB … |
| `$01FF` | `AcTimer` | 5 | 10 | AcState10_14_SettleOn, AcState2_MinimumOffTime, AcState6_CutoutTimeout | AcState10_14_SettleOn, AcState2_MinimumOffTime, AcState3_7_Off, AcState5_ThrottleCutout, AcState6_ThrottleCutoutHold … |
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
| `$020D` | `IdleStepResidue` | 3 | 5 | StoreKnockVoltsAvgCounter, UpdateIdleRpmDelta | CheckAndSetMinSparkAdvance, UpdateIdleRpmDelta |
| `$020E` | `Timer_DelayBeforeUpdating_MINTHR` | 1 | 3 | CheckThrottle_AtFullThrottle | CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$020F` | `MinthrStartDelay` | 1 | 2 | CheckThrottle_AtFullThrottle | CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$0210` | `FuelSysMonHoldTimer` | 1 | 2 | MonitorFuelSystemRich | MonitorFuelSystemRich |
| `$0211` | `HotHighRpmTime_HB` | 3 | 2 | CalculatePartThrottleEnrichmentAndLatency_MM, HotHighRpmTimer_Update | HotHighRpmTimer_Update |
| `$0212` | *без имени* | 3 | 2 | CalculatePartThrottleEnrichmentAndLatency_MM, HotHighRpmTimer_Update | HotHighRpmTimer_Update |
| `$0213` | `HotHighRpmHoldTime_HB` | 1 | 4 | HotHighRpmTimer_Update | HotHighRpmTimer_Update, StoreMAPVoltsAndCalcMAPValue |
| `$0214` | *без имени* | 1 | 4 | HotHighRpmTimer_Update | HotHighRpmTimer_Update, StoreMAPVoltsAndCalcMAPValue |
| `$0215` | `Counter_BatteryVoltsOK` | 2 | 2 | IncrementBatteryVoltsOKCounter_MM | IncrementBatteryVoltsOKCounter_MM |
| `$0216` | `TcmMessageTimeout` | 1 | 2 | CheckTcmMessages_MM | CcdRx4_TcmLoad, CheckTcmMessages_MM |
| `$0217` | `PowerSteeringSwitchDebounce` | 2 | 2 | DebounceAcAndPowerSteeringSwitches_SM | DebounceAcAndPowerSteeringSwitches_SM |
| `$0218` | `AsdVoltsCheckDelay` | 3 | 2 | CheckHighAsdVoltsCondition_SM, DetectHighAsdVolts_SM, FilterAsdVolts_SM | FilterAsdVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0219` | `ObdMapValue` | 2 | 1 | CaptureFreezeFrame, ObdPid0B_Map | TurnAlternatorOff |
| `$021A` | `CoolantTempUnfiltered` | 2 | 2 | CaptureFreezeFrame, ObdPid05_Coolant | CheckAndFilterCoolantTempSensor_SM, StoreMAPVoltsAndCalcMAPValue |
| `$021B` | `ChargeTempUnfiltered` | 1 | 2 | ObdPid0F_IntakeAirTemp | CheckAndFilterChargeTempSensor_SM, StoreMAPVoltsAndCalcMAPValue |
| `$021C` | `DrbRamBuffer` | 0 | 1 |  | DRB_WriteProgramBuffer |
| `$021E` | `DrbRamProgramEntry` | 1 | 0 | DRB_RunProgramBuffer |  |

## Регистры внешнего устройства ввода-вывода ($0400-$0437)

| Адрес | Имя | R | W | Читают | Пишут |
|---|---|---|---|---|---|
| `$0400` | `SwitchPortAccessReg1` | 12 | 0 | CheckGeneratorFieldFeedback_SM, CrankInterrupt_HandleCamSensorRisingEdgeA, DebounceAcAndPowerSteeringSwitches_SM, GetControlFeedback_DetermineIfShutdownRequired_MM, IncludeInjectorLatency … |  |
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
| `$044C` | `InjTimingMapLast` | 2 | 2 | PTELookupLatency | PTELookupLatency, StoreMAPVoltsAndCalcMAPValue |
| `$044D` | `InjTimingRpmLast` | 2 | 1 | PTELookupLatency | PTELookupLatency |
| `$044E` | `InjectorFaultIndex` | 1 | 1 | VerifyOperationOfFuelInjectorDrivers_MM | CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$044F` | `AISEnleanmentPW` | 1 | 2 | IncludeInjectorLatency | TransFuel_StoreLeanOutFactor |
| `$0450` | `FuelReturnEvents` | 3 | 5 | CrankInterrupt_CalculateFuel, CrankInterrupt_HandleCamSensorRisingEdgeA, CylinderCutPattern | ControlEngineCutout_MM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, Cutout_CheckRevLimitingValues, ShutOffEngineForThisRotation |
| `$0451` | `DeltaToDesiredAISPos` | 2 | 2 | TransFuel_StoreLeanOutFactor | TransFuel_StoreLeanOutFactor |
| `$0452` | `FuelPressureFactor` | 2 | 1 | IncludeInjectorLatency, PTELookupLatency | CalculateSumOfAllFuelModifiers_MM |
| `$0453` | `SpeedDecayDivider` | 2 | 1 | LinkSendInitFrame | LinkSendInitFrame |
| `$0454` | `LoopTimeWorst` | 1 | 1 | MainProgramLoop | MainProgramLoop |
| `$0455` | `LoopTimeLast` | 0 | 1 |  | MainProgramLoop |
| `$0456` | `MisfireLampHoldEvents` | 2 | 2 | CrankMapRpmUpdate, HandleO2Processing_MM | CrankMapRpmUpdate |
| `$0457` | `RpmRiseEvents` | 1 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate |
| `$0458` | `MisfireEventsElapsed` | 4 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate |
| `$0459` | `O2RespAcDelay` | 1 | 2 | MonitorO2Response | MonitorO2Response |
| `$045A` | `ObdTrimSettleTimer` | 2 | 3 | CrankInterrupt_CalculateFuel, MonitorFuelSystemRich | CrankInterrupt_CalculateFuel, EgrMon_Accumulate, EgrMon_FailedPass |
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
| `$046E` | `AisAlternatorLoadSteps` | 5 | 1 | CalculateAisOpenThrottlePosition, CalculateAisPosition1, CalculateDecelMapReference, IdleAirLearning_ClosedThrottle | ControlAIS_MM |
| `$046F` | `AlternatorLoadFiltered` | 3 | 1 | ControlAIS_MM, Cutout_UseHysteresisToDetermineWhenToTurnFuelBackOn, TurnAlternatorOff | TurnAlternatorOff |
| `$0470` | `CylTrimRampTimer` | 1 | 3 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0471` | `CylTrimRampA` | 2 | 2 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0472` | `CylTrimRampB` | 2 | 2 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0473` | `FanDelayTimer` | 1 | 5 | FanState19_OffRunning | FanState19_OffRunning, FanState23_RelayA_Running, FanState27_RelayAB_Running |
| `$0474` | `FuelTrimSum` | 2 | 1 | CalculateSumOfAllFuelModifiers_MM | CalculateSumOfAllFuelModifiers_MM |
| `$0475` | `MisfireRecheckEvents` | 1 | 2 | CrankMapRpmUpdate | CrankMapRpmUpdate |
| `$0476` | `MisfireRpmDropLimit` | 3 | 1 | CrankMapRpmUpdate | LookupValueFor0476_SM |
| `$0477` | `CamCrankAngle` | 5 | 1 | CheckCamCrankAlignment_SM | CheckCamCrankAlignment_SM |
| `$0478` | `CrankTimerOverflows` | 4 | 9 | CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent, Isr_TIC3, Isr_TOF |
| `$0479` | `CrankEdgePeriod_HB` | 2 | 2 | CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent |
| `$047A` | *без имени* | 2 | 2 | CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent |
| `$047B` | `CamGateCount_HB` | 4 | 6 | CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge | CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, Isr_PAOV |
| `$047C` | `CamGateCount_LB` | 1 | 1 | CheckCamCrankAlignment_SM | CrankInterrupt_FallingEdge |
| `$047D` | `EventsOutOfGear` | 1 | 1 | CheckParkNeutralSwitch_MM | CrankInterrupt_CalculateFuel |
| `$047E` | `CounterOperatingNormal` | 1 | 2 | IncrementOrClearNormalOpCounter_SM | IncrementOrClearNormalOpCounter_SM |
| `$0480` | `DownloadState` | 1 | 2 | ExternalFlashWriteByte | DebugMode_EnterFastSerial, ExternalFlashWriteByte |
| `$0481` | `DrbOverrideTarget` | 4 | 4 | ControlPurgeSolenoid_MM, ControlSecondaryAir_MM, ExhGasRecirc_MM, MonitorEgrFlow | DRB_OverrideOutput, DrbOverrideTimeout_MM |
| `$0482` | `DrbOverrideState` | 4 | 4 | ControlPurgeSolenoid_MM, ControlSecondaryAir_MM, ExhGasRecirc_MM, MonitorEgrFlow | DRB_OverrideOutput, DrbOverrideTimeout_MM |
| `$0483` | `DrbOverrideTimer` | 1 | 2 | DrbOverrideTimeout_MM | DRB_OverrideOutput, DrbOverrideTimeout_MM |
| `$0484` | `O2LoopFlagsCopy` | 0 | 1 |  | O2_UsingFeedback |
| `$0485` | `IsoStep` | 1 | 32 | IsoState16_ReceiveRequest | IsoState00_WaitBreak, IsoState01, IsoState02, IsoState03, IsoState04_Wait … |
| `$0486` | `ISODiagTestOffset` | 1 | 29 | HanldeISODiagnosticComs | IsoState00_WaitBreak, IsoState01, IsoState02, IsoState03, IsoState04_Wait … |
| `$0487` | `IsoRxEndPtr` | 8 | 2 | IsoState16_ReceiveRequest, IsoValidateRequest | IsoState15_FirstByte, IsoState16_ReceiveRequest |
| `$0488` | *без имени* | 8 | 2 | IsoState16_ReceiveRequest, IsoValidateRequest | IsoState15_FirstByte, IsoState16_ReceiveRequest |
| `$0489` | `IsoTxPtr_HB` | 1 | 2 | IsoState17_SendResponse | IsoFinishResponse, IsoState17_SendResponse |
| `$048A` | *без имени* | 1 | 2 | IsoState17_SendResponse | IsoFinishResponse, IsoState17_SendResponse |
| `$048B` | `IsoTxEndPtr_HB` | 3 | 1 | IsoFinishResponse, IsoState17_SendResponse | IsoFinishResponse |
| `$048C` | *без имени* | 3 | 1 | IsoFinishResponse, IsoState17_SendResponse | IsoFinishResponse |
| `$048D` | `IsoTimer` | 3 | 4 | IsoState00_WaitBreak, IsoState15_FirstByte, UpdateIsoSessionTimer_SM | IsoState14_Listen, IsoState16_ReceiveRequest, IsoState17_SendResponse, UpdateIsoSessionTimer_SM |
| `$048E` | `IsoReqHeader1` | 3 | 5 | IsoState01, IsoValidateRequest | IsoBuildResponse, IsoState00_WaitBreak, IsoState01, IsoState02 |
| `$048F` | `IsoReqHeader2` | 4 | 6 | IsoState02, IsoState03, IsoValidateRequest | IsoBuildResponse, IsoState01, IsoState02, IsoState03 |
| `$0490` | `IsoReqSource` | 2 | 3 | IsoState03, IsoValidateRequest | IsoBuildResponse, IsoState02, IsoState03 |
| `$0491` | `IsoReqService` | 4 | 9 | IsoBuildResponse, IsoState03, IsoState16_ReceiveRequest, IsoValidateRequest | IsoFinishResponse, IsoState02, IsoState03, IsoState17_SendResponse |
| `$0492` | `IsoReqPid` | 6 | 11 | IsoFinishResponse, IsoState03, IsoValidateRequest | IsoFinishResponse, IsoState02, IsoState03 |
| `$0493` | `IsoRespData1` | 8 | 28 | IsoFinishResponse, IsoValidateRequest | IsoFinishResponse, ObdPid00_Supported, ObdPid01_MonitorStatus, ObdPid03_FuelSystem, ObdPid04_Load … |
| `$0494` | `IsoRespData2` | 0 | 26 |  | IsoFinishResponse, ObdFfPid00_Supported, ObdFfPid02_StoredCode, ObdFfPid03_FuelSystem, ObdFfPid04_Load … |
| `$0495` | `IsoRespData3` | 0 | 16 |  | IsoFinishResponse, ObdFfPid00_Supported, ObdFfPid02_StoredCode, ObdFfPid03_FuelSystem, ObdFfPid0C_Rpm … |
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
| `$04A1` | `SecAirTestTries` | 1 | 3 | SecAirTest11_NextStep | SecAirTest11_NextStep, SecAirTest8_SetTrim |
| `$04A2` | `SecAirTestStep` | 1 | 3 | SecAirTest11_NextStep | SecAirTest11_NextStep, SecAirTest8_SetTrim |
| `$04A3` | `SecAirTestDelay_HB` | 4 | 9 | SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean, SecAirTest7_Delay, SecAirTest9_Delay | SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean, SecAirTest6_Begin … |
| `$04A4` | `SecAirTestDelay_LB` | 4 | 9 | SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean, SecAirTest7_Delay, SecAirTest9_Delay | SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean, SecAirTest6_Begin … |
| `$04A5` | `SecAirTestState` | 2 | 24 | MonitorSecondaryAir | MonitorSecondaryAir, SecAirTest0_Start, SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich … |
| `$04A6` | `SecAirTestTime_HB` | 4 | 10 | SecAirTest10_WaitRich, SecAirTest12_HoldRich, SecAirTest2_WaitLeanA, SecAirTest4_WaitLeanB | SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean, SecAirTest1_WaitPumpOn … |
| `$04A7` | `SecAirTestTime_LB` | 4 | 7 | SecAirTest10_WaitRich, SecAirTest12_HoldRich, SecAirTest2_WaitLeanA, SecAirTest4_WaitLeanB | SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich, SecAirTest1_WaitPumpOn, SecAirTest2_WaitLeanA … |
| `$04A8` | `SecAirTestStepSaved` | 1 | 4 | SecAirTest8_SetTrim | SecAirTest11_NextStep, SecAirTest14_Pass, SecAirTest6_Begin |
| `$04A9` | `PreviousInjectorPWMaybe` | 1 | 1 | SecAirTest_CheckFuelSteady | SecAirTest1_WaitPumpOn |
| `$04AA` | *без имени* | 1 | 1 | SecAirTest_CheckFuelSteady | SecAirTest1_WaitPumpOn |
| `$04AB` | `SecAirTestRetries` | 2 | 3 | SecAirTest14_Pass, SecAirTest_CheckFuelSteady | SecAirTest14_Pass, SecAirTest5_Retry |
| `$04AD` | `AirPumpDelayEvents` | 2 | 2 | CrankInterrupt_CalculateFuel, MonitorSecondaryAir | CrankInterrupt_CalculateFuel, MonitorSecondaryAir |
| `$04AE` | `AcClutchOnDelay` | 2 | 2 | AcState9_13_ClutchOn, UpdateAcClutchOnDelay_SM | DecideToUseDecelFuelCut, UpdateAcClutchOnDelay_SM |
| `$04AF` | `EgrMonFailCount` | 1 | 1 | EgrMon_FailedPass | EgrMon_FailedPass |
| `$04B0` | `FuelSysHealCounter` | 2 | 9 | MonitorFuelSystemLean, MonitorFuelSystemRich | FuelSysLean_FailedPass, MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$04B1` | `PteRampHighMap` | 4 | 2 | CalculatePartThrottleEnrichmentAndLatency_MM | CalculatePartThrottleEnrichmentAndLatency_MM |
| `$04B2` | `SecAirTrimStep_NeverWritten` | 2 | 0 | DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1 |  |
| `$04B3` | `DiagCounter_DSO2SensorSigned` | 4 | 2 | DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, DecrementDSO2SensorDiagnosticCounter_MM, SecAirTest10_WaitRich, SecAirTest12_HoldRich | DecrementDSO2SensorDiagnosticCounter_MM, SecAirTest8_SetTrim |
| `$04B4` | `DiagCounter_DSO2SensorDiagnostics` | 1 | 3 | DecrementDSO2SensorDiagnosticCounter_MM | DecrementDSO2SensorDiagnosticCounter_MM, SecAirTest6_Begin |
| `$04B5` | `DiagCounter_KnockSensorActive` | 1 | 2 | IncrementOrClearKnockDiagCounter_SM | IncrementOrClearKnockDiagCounter_SM |
| `$04B6` | `SystemStatusFlags` | 27 | 15 | CalculateTargetIdleSpeed_MM, CalculateVariableRevLimit_MM, CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM, CheckHighAsdVoltsCondition_SM … | CalculateTargetIdleSpeed_MM, CheckAnalog0170Limits2_SM, CheckAnalog0170Limits_SM, CheckThrottle_AtFullThrottle, Cutout_DetermineLimpModeCutoutRPM … |
| `$04B7` | `VarRevLimitCounterA` | 1 | 3 | StoreVariableRevLimit | StoreVariableRevLimit, TurnOffVariableRevLimit |
| `$04B8` | `VarRevLimitCounterB` | 1 | 2 | StoreVariableRevLimit | StoreVariableRevLimit, TurnOffVariableRevLimit |
| `$04B9` | `VariableRevLimit` | 2 | 9 | Cutout_DetermineLimpModeCutoutRPM, Cutout_SetOBCodeAndShutdown | CalculateVariableRevLimit_MM, StoreMAPVoltsAndCalcMAPValue, StoreVariableRevLimit, TurnOffVariableRevLimit, TurnOffVariableRevLimit2 … |
| `$04BA` | `VarRevLimitMAPRef` | 3 | 1 | StoreVariableRevLimit, TPSandMAP_OK, TurnOnVariableRevLimitNow | CalculateVariableRevLimit_MM |
| `$04BB` | `AsdVoltsCorrected` | 4 | 3 | DetectHighAsdVolts_SM, FilterAsdVolts_SM | FilterAsdVolts_SM |
| `$04BC` | `AsdVoltsCorrected_Previous` | 1 | 2 | DetectHighAsdVolts_SM | FilterAsdVolts_SM |
| `$04BD` | `AsdVoltsCorrected_AtStart` | 1 | 1 | DetectHighAsdVolts_SM | FilterAsdVolts_SM |
| `$04BE` | `Timer_ThermostatDiagnostics` | 1 | 3 | VerifyOperationOfThermostat_MM | StoreMAPVoltsAndCalcMAPValue, UseDefaultCoolantTempLimpIn_MM, VerifyOperationOfThermostat_MM |
| `$04BF` | `DebugRAM` | 2 | 0 | DebugMode_InjectorOverride, DebugMode_SparkOverride |  |
| `$04C0` | `DebugTemp0` | 1 | 0 | DebugMode_SparkOverride |  |
| `$04C1` | `DebugTemp1` | 2 | 0 | DebugMode_InjectorOverride |  |
| `$04C2` | `DebugTemp2` | 1 | 0 | DebugMode_InjectorOverride |  |
| `$04C3` | `DebugTemp3` | 1 | 2 | DebugMode_EnterFastSerial | AltSerialComsRoutine, DebugMode_EnterFastSerial |
| `$04C4` | `DebugTemp4Counter` | 0 | 0 |  |  |
| `$083E` | `Unref_083E` | 0 | 0 |  |  |

## Биты флагов

Биты, смысл которых расшифрован, из `annotations/ram_bits.json`. Сгенерированный исходник повторяет их в комментариях к инструкциям `bset`, `bclr`, `brset` и `brclr`.

### `$000A` `BitFlags_GearSwitches`

| Бит | Значение |
|---|---|
| 6 | датчик давления ГУР прошёл антидребезг |
| 5 | РХХ надо довести до упора |
| 3 | передача включена (только автомат) |
| 2 | передача только что сменилась, УОЗ и шаги РХХ удерживаются |

### `$0029` `CylTrimFlags`

| Бит | Значение |
|---|---|
| 7 | пуск двигателя, продувка ещё не начиналась |
| 6 | адаптация сейчас запрещена |
| 5 | коррекция цилиндра 2 выше предела |
| 4 | коррекция цилиндра 1 выше предела |
| 3 | коррекция цилиндра 3 выше предела |
| 2 | коррекция цилиндра 2 выучена |
| 1 | коррекция цилиндра 1 выучена |
| 0 | коррекция цилиндра 3 выучена |

### `$0036` `BitFlags36`

| Бит | Значение |
|---|---|
| 7 | действует ограничитель при заклинившем дросселе |

### `$0037` `BitFlags37`

| Бит | Значение |
|---|---|
| 7 | ячейка адаптации только что сменилась |
| 6 | идёт фаза обучения коррекции |
| 4 | достигнута ячейка монитора продувки |
| 3 | в ячейке коррекции идёт фаза продувки |
| 2 | фаза обучения коррекции в ячейке холостого хода завершена |

### `$0039` `StartInjectionStep`

| Бит | Значение |
|---|---|
| 2 | пусковой впрыск закончен, впрыск последовательный |

### `$003A` `OutputDriverBits`

| Бит | Значение |
|---|---|
| 7 | клапан круиз-контроля |
| 6 | клапан круиз-контроля |
| 5 | выход насоса вторичного воздуха |
| 4 | реле топливного насоса |
| 3 | реле вентилятора радиатора |
| 2 | реле ASD |
| 1 | клапан EGR |
| 0 | реле муфты компрессора кондиционера |

### `$003D` `CruiseStatus_1`

| Бит | Значение |
|---|---|
| 7 | круиз не активен |
| 6 | круиз заблокирован из-за неисправности выхода |
| 5 | возобновление запрещено |
| 4 | накат |
| 3 | разгон |
| 2 | фаза возобновления |
| 1 | удерживается «resume/разгон» |
| 0 | удерживается «set/накат» |

### `$003E` `CruiseStatus_2`

| Бит | Значение |
|---|---|
| 3 | конец разгона |
| 2 | первая фаза после set или resume |
| 1 | обучение: идёт наблюдение |
| 0 | обучение: ожидание наблюдения |

### `$0041` `CruiseSwitchFlags`

| Бит | Значение |
|---|---|
| 5 | следующее нажатие выключит круиз |
| 4 | нажатие кнопки вкл/выкл уже обработано |
| 3 | нажата «отмена» |
| 2 | нажата «resume/разгон» |
| 1 | кнопка set не нажата, запрос возможен |
| 0 | круиз включён |

### `$0058` `b58_IPL1`

| Бит | Значение |
|---|---|
| 7 | флаг неисправности: сигнал MAP не меняется |
| 6 | флаг неисправности: ДПДЗ |
| 5 | флаг неисправности: напряжение датчика MAP |
| 4 | флаг неисправности: блокировка гидротрансформатора |
| 3 | флаг неисправности: катушка зажигания |
| 1 | флаг неисправности: датчик ОЖ |
| 0 | флаг неисправности: датчик температуры впуска |

### `$0059` `b59_IPL2`

| Бит | Значение |
|---|---|
| 7 | флаг неисправности: клапан EGR |
| 6 | флаг неисправности: положение распредвала |
| 5 | флаг неисправности: клапан продувки |
| 4 | флаг неисправности: драйвер форсунки |
| 3 | флаг неисправности: датчик скорости |
| 2 | флаг неисправности: запись EEPROM |
| 1 | флаг неисправности: датчик температуры батареи или воздуха |

### `$005A` `b5a_IPL3`

| Бит | Значение |
|---|---|
| 7 | флаг неисправности: нет сообщений от контроллера коробки |
| 6 | флаг неисправности: температура замкнутого контура не достигнута |
| 5 | флаг неисправности: выход вторичного воздуха |
| 4 | флаг неисправности: РХХ |
| 3 | флаг неисправности: датчик распредвала |
| 2 | флаг неисправности: датчик коленвала |
| 1 | флаг неисправности: датчик передачи, ставится и для механики |
| 0 | флаг неисправности: положение распредвала, выученное значение |

### `$005B` `CrankFaultRequests`

| Бит | Значение |
|---|---|
| 7 | доложить: сигнал MAP не меняется (код 13) |
| 3 | доложить: катушка B |
| 1 | доложить: сигнал распредвала или коленвала (код 54) |
| 0 | доложить: катушка A |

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

### `$0066` `BitFlags66`

| Бит | Значение |
|---|---|
| 6 | замедление (дроссель закрыт, автомобиль движется) |
| 5 | идёт проверка цепи ДК |
| 4 | принудительно разомкнутый контур (обогащение, обеднение) |
| 3 | холостой ход в движении (дроссель закрыт, медленное движение) |
| 2 | долговременная коррекция сейчас не обучается |
| 0 | EGR открыт достаточно долго для поправки УОЗ |

### `$0067` `BitFlags67`

| Бит | Значение |
|---|---|
| 7 | реле ASD включено или уже включалось |
| 6 | атмосферное давление прочитано |
| 5 | после пуска разрешено замещающее значение MAP |
| 4 | РХХ в нуле, опорное положение недействительно |
| 3 | доложено: высокий сигнал ДК после катализатора |
| 2 | нет запроса кондиционера |
| 1 | вход $040E бит 0 в нуле |

### `$0068` `BitFlags68`

| Бит | Значение |
|---|---|
| 7 | датчик ОЖ: счётчик смены диапазона, старший бит |
| 6 | датчик ОЖ: счётчик смены диапазона, младший бит |
| 5 | дроссель только что закрылся |
| 3 | первое сообщение CCD отправлено |
| 2 | высокое давление в ГУР |

### `$0069` `BitFlags69`

| Бит | Значение |
|---|---|
| 7 | блокировка ГТ: падение MAP при малом открытии |
| 6 | блокировка ГТ: падение MAP при открытом дросселе |
| 5 | условие планировщика мониторов OBD-II |
| 4 | драйвер РХХ: ошибка замечена один раз |
| 3 | топливо отсечено при замедлении |
| 2 | топливо отсечено |
| 1 | драйвер РХХ проверяется на этом шаге |
| 0 | при включении подготовлен первый впрыск |

### `$006A` `BitFlags6a`

| Бит | Значение |
|---|---|
| 7 | датчик впуска: счётчик смены диапазона, старший бит |
| 6 | датчик впуска: счётчик смены диапазона, младший бит |
| 1 | запрошена отсечка на закрытом дросселе |

### `$006B` `BitFlags6b`

| Бит | Значение |
|---|---|
| 5 | DRB: режим базового угла зажигания |
| 4 | DRB: режим минимального воздуха холостого хода |
| 3 | заводской режим: выйти |
| 2 | заводской режим: записать отметку конца |
| 1 | заводской режим нового контроллера |
| 0 | заводской режим: этот пуск уже сосчитан |

### `$006C` `BitFlags6C`

| Бит | Значение |
|---|---|
| 5 | есть сообщение охраны |
| 4 | бит 1 сообщения охраны |
| 3 | бит 0 сообщения охраны |
| 2 | состояние лампы охраны, ожидание |
| 1 | состояние лампы охраны, счётчик |

### `$006D` `BitFlags6D`

| Бит | Значение |
|---|---|
| 5 | ДК дал богатый сигнал в тесте отклика |
| 2 | давление кондиционера вне диапазона |
| 1 | проверка лампы зарядки закончена (бит 5 CONFIG2) |
| 0 | замедление: быстрая фаза РХХ |

### `$006E` `BitFlags6E`

| Бит | Значение |
|---|---|
| 7 | проверка ДК после катализатора закончена |
| 6 | проверка ДК после катализатора: богатая сторона закончена |
| 5 | проверка ДК после катализатора: бедная сторона закончена |
| 4 | проверка ДК после катализатора: идёт богатая сторона |
| 3 | монитор EGR: скорость достаточна |
| 2 | кондиционер разрешён после пуска |
| 1 | отключение кондиционера снято по времени |
| 0 | вторичный воздух: ждёт задержки после пуска |

### `$006F` `IPL1`

| Бит | Значение |
|---|---|
| 7 | флаг неисправности: высокое напряжение зарядки |
| 6 | флаг неисправности: обмотка генератора |
| 5 | флаг неисправности: низкое напряжение зарядки |
| 4 | обучение в замкнутом контуре уже начиналось |
| 3 | счёт событий передачи закончен |
| 2 | среднее датчика детонации действительно |
| 1 | катализатор прогрет |
| 0 | обмотка генератора: обратное чтение не совпало |

### `$0070` `IPL2`

| Бит | Значение |
|---|---|
| 7 | запрос лампы зарядки из-за неисправности |
| 6 | флаг неисправности: низкое напряжение на выходе ASD |
| 5 | флаг неисправности: высокое напряжение на выходе ASD |
| 4 | тест вторичного воздуха со своими шагами ДК |
| 3 | MAP выше границы большой нагрузки |
| 2 | проверка датчика передачи закончена |
| 1 | отскок при рывке трансмиссии: фаза, старший бит |
| 0 | отскок при рывке трансмиссии: фаза, младший бит |

### `$0071` `BitFlags71`

| Бит | Значение |
|---|---|
| 7 | двигатель не работает (стоит или прокручивается стартером) |
| 4 | ожидается переход от пуска к работе |
| 1 | импульс коленвала после последнего расчёта катушек |

### `$0072` `BitFlags72`

| Бит | Значение |
|---|---|
| 7 | быстрые данные DRB III: следующий байт — адрес |
| 6 | управление генератором разрешено (обороты достаточны) |
| 5 | проверка зарядки: генератор работает, проверка окончена |
| 4 | проверка зарядки: обмотка выключена для сравнения |
| 3 | проверка зарядки: первое время вышло |
| 2 | обмотка генератора включена |
| 1 | запись EEPROM входит в последовательность |
| 0 | запрошена запись EEPROM |

### `$0073` `BitFlags73`

| Бит | Значение |
|---|---|
| 4 | малая скорость (ниже примерно 30 км/ч, пока стоит — 40): другой расчёт скорости |
| 3 | скорость достаточно ровная для круиза |
| 2 | неисправность ДК уже доложена |
| 1 | нужна новая запись одометра |
| 0 | наступил срок напоминания об обслуживании |

### `$0074` `SyncFlags74`

| Бит | Значение |
|---|---|
| 7 | повторный пуск почти с той же температурой ОЖ |
| 6 | быстрые данные DRB III: таблица адресов вместо ОЗУ |
| 5 | был импульс датчика с начала проверки реле |
| 2 | импульс форсунки начат, проверить драйвер |
| 1 | фаза цилиндра, бит 1 |
| 0 | фаза цилиндра, бит 0 |

### `$0075` `SyncFlags75`

| Бит | Значение |
|---|---|
| 7 | окно импульса распредвала, вторая половина |
| 6 | окно импульса распредвала, первая половина |
| 5 | есть синхронизация по распредвалу |
| 4 | накопление катушки увеличено или проверено |
| 3 | событие коленвала обрабатывается |

### `$0076` `BitFlags76`

| Бит | Значение |
|---|---|
| 5 | регулятор ждёт шага нагрузки |
| 4 | регулятор: перезапустить фильтр (после отсечки) |
| 3 | регулятор: перезапустить фильтр (дроссель закрылся) |
| 2 | обороты растут |
| 1 | новое значение оборотов для регулятора холостого хода |
| 0 | первое событие после пуска |

### `$0077` `BitFlags77`

| Бит | Значение |
|---|---|
| 7 | повышенный холостой ход (сброшен: обычный) |
| 6 | муфта кондиционера включается |
| 4 | повышенный холостой ход: батарее нужна зарядка |
| 3 | повышенный холостой ход: высокая температура воздуха |
| 2 | повышенный холостой ход: низкая температура воздуха |
| 1 | повышенный холостой ход: порог ОЖ A |
| 0 | повышенный холостой ход: порог ОЖ B |

### `$00CE` `InjMaskCE`

| Бит | Значение |
|---|---|
| 7 | фаза впрыска холостого хода разрешена |
| 6 | действует фаза впрыска холостого хода |

### `$00D5` `DRBSerialMode`

| Бит | Значение |
|---|---|
| 7 | быстрые данные на 62500 бод |
| 6 | идёт загрузка кода |
| 5 | SCI в режиме ISO 9141 или разработки, бит 1 |
| 4 | SCI в режиме ISO 9141 или разработки, бит 0 |

### `$00D6` `CCDFlags4`

| Бит | Значение |
|---|---|
| 5 | состояние охраны изменилось |
| 4 | нужен ответ на сообщение охраны |

### `$00D7` `CCDFlags5`

| Бит | Значение |
|---|---|
| 7 | охрана: топливо разрешено (охраны нет, снята или пришло сообщение) |
| 6 | получено сообщение охраны |
| 5 | охрана: топливо заблокировано |
| 4 | охрана: состояние для этого пуска определено |
| 0 | пауза при смене направления РХХ |

### `$00DA` `CylTrim_Flags_1`

| Бит | Значение |
|---|---|
| 7 | первый заход в ячейку коррекции после пуска |
| 6 | коррекции цилиндров заморожены на этот пуск |
| 5 | ячейка цилиндра 2: дальше фаза обучения |

### `$00DB` `CylTrim_Flags_2`

| Бит | Значение |
|---|---|
| 4 | кратковременная коррекция обнулена для этой фазы |

### `$00DD` `EGRVar2`

| Бит | Значение |
|---|---|
| 4 | монитор EGR: EGR переключился во время теста |

### `$00E3` `BitFlagsE3`

| Бит | Значение |
|---|---|
| 7 | идёт плавный ввод коррекций цилиндров |
| 6 | обучение продувки: время установления вышло |
| 4 | продувка: медленная фаза |
| 3 | продувка разрешена (задержка после пуска вышла) |
| 2 | обучение продувки начато |
| 1 | клапан продувки: вторая шкала скважности |
| 0 | обучение продувки: переключение ДК учтено |

### `$00E5` `BitFlagsE5`

| Бит | Значение |
|---|---|
| 7 | сохранить условия, при которых был пропуск |
| 6 | дроссель только что изменился, пауза теста пропусков |
| 5 | пропуски были в прошлой поездке |
| 3 | счёт пропусков запрещён другой неисправностью |
| 2 | холодный пуск, тест пропусков ждёт прогрева |
| 1 | новый отсчёт для поправки задающего диска |
| 0 | найден пропуск, идёт удержание лампы |

### `$00EA` `LinkRequestFlags`

| Бит | Значение |
|---|---|
| 7 | линк: ждёт сообщение CCD |
| 6 | линк: ждёт обновление регистров |
| 5 | линк: ждёт начальный кадр |
| 4 | линк: ждут шаги РХХ |

### `$00EB` `LinkStatusFlags`

| Бит | Значение |
|---|---|
| 7 | линк: сообщение CCD выполнено |
| 6 | линк: обновление регистров выполнено |
| 5 | линк: начальный кадр выполнен |
| 2 | линк: микросхема сообщила об ошибке |

### `$00EC` `LinkReg48Data`

| Бит | Значение |
|---|---|
| 4 | проверка лампы зарядки через линк (бит 5 CONFIG2) |

### `$00ED` `SwitchInputs`

| Бит | Значение |
|---|---|
| 7 | датчик давления ГУР |
| 6 | тормоз нажат |
| 5 | передача включена (автомат: D или R) |

### `$00EE` `OutputBits2`

| Бит | Значение |
|---|---|
| 7 | клапан продувки закрыт (скважность в $0176/$0177) |
| 6 | лампа Check Engine |
| 5 | клапан TCC / PTU |
| 4 | лампа зарядки, а при бите 6 CONFIG2 второе реле вентилятора |
| 3 | ключ нагрузки на линиях O2 (тест подогрева) |
| 0 | проверка цепи ДК; удержание питания после выключения |

### `$00EF` `OutputBits2Lo`

| Бит | Значение |
|---|---|
| 7 | второе реле вентилятора (бит 5 CONFIG2) |
| 4 | лампа круиза (бит 5 CONFIG2 сброшен) |

### `$00F3` `CamCrankBalance`

| Бит | Значение |
|---|---|
| 7 | потеряна синхронизация коленвала и распредвала |
| 4 | идёт измерение угла распредвала |

### `$00FF` `BitFlagsFF`

| Бит | Значение |
|---|---|
| 7 | тест отклика ДК не прошёл в прошлой поездке |
| 6 | тест отклика ДК: прогревочная езда выполнена |
| 5 | тест отклика ДК: блок закончен |
| 4 | тест отклика ДК: первый отсчёт взят |
| 3 | состояние муфты кондиционера на прошлом проходе |
| 2 | повышенный холостой ход на прошлом проходе |
