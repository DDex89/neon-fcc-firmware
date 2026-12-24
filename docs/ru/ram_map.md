# Карта ОЗУ

Генерируется `tools/gen_ram_docs.py`; не редактируйте вручную. Имена берутся из `annotations/ram_symbols.json`, смысл и единицы — из `annotations/ram_desc.json`. **Читают** и **Пишут** начинаются с числа инструкций (16-битное обращение считается для обоих байтов) и показывают до четырёх подпрограмм. Обращения через индексный регистр (например, `ldx #$0135`, затем `brset 6,x`) не учитываются, так что ноль не значит, что адрес не используется.

**Шкала** переводит код в величину: °C = код - 128, MAP в кПа = код x 0,410 и так далее; пустая ячейка — просто число, счётчик или время в проходах. Все адреса можно прочитать командой сканера `$15` ([диагностика](diagnostics.md)), так что таблица годится как список для логирования. Адреса даны для кодовой базы B4CC; в других базах несколько адресов отличаются, см. `src_*/inc/ram.inc`.

Всего адресов: 657, с именем и описанием: 615.

## ОЗУ прямой страницы ($0000-$00FF)

| Адрес | Имя | Смысл | Шкала | Читают | Пишут |
|---|---|---|---|---|---|
| `$0000` | `TrapCause` | Причина последнего непредвиденного прерывания, см. architecture.md | флаги | 1: Trap_IRQ | 2: ResetInterrupt, Trap_IRQ |
| `$0001` | `TrapStackWord_HB` | Слово стека, сохранённое ловушкой, старший байт |  | 0 | 2: ResetInterrupt, Trap_IRQ |
| `$0002` | `TrapStackWord_LB` | То же, младший байт |  | 0 | 2: ResetInterrupt, Trap_IRQ |
| `$0003` | `RetainedRamSum_HB` | Маркер тёплого старта $AAA5 при работе; сумма сохраняемого ОЗУ после выключения |  | 5: ResetInterrupt, StoreMAPVoltsAndCalcMAPValue, Trap_IRQ | 3: GetControlFeedback_DetermineIfShutdownRequired_MM, MainSubLoop, ResetInterrupt |
| `$0004` | `RetainedRamSum_LB` | Младший байт `RetainedRamSum_HB` |  | 6: ResetInterrupt, StoreMAPVoltsAndCalcMAPValue, Trap_IRQ | 3: GetControlFeedback_DetermineIfShutdownRequired_MM, MainSubLoop, ResetInterrupt |
| `$0005` | `MINTHR_LowestSessionTPS` | Наименьшее напряжение ДПДЗ, опорная точка закрытого дросселя (MINTHR) | В = код x 5/255 В | 19: CalculateInjectorPulsewidthForStarting_MM, CalculateKnockRetard_MM, CheckErrorMaskingAndSetCodes_MM, CheckThrottle_AtFullThrottle … | 7: CheckThrottle_AtFullThrottle, CheckThrottle_ErrorAlreadyFlagged, CheckThrottle_VehicleSpeedStillAboveDecelIdle, DRB_ResetLearnedValues … |
| `$0006` | `AverageKnockVolts` | Средний уровень датчика детонации, 16 бит, сохраняется | В = код x 5/255 В | 3: CalculateAverageKnockVolts_SM, CalculateKnockRetard_MM | 3: CalculateAverageKnockVolts_SM, ResetInterrupt |
| `$0007` |  | Младший байт `AverageKnockVolts` |  | 2: CalculateAverageKnockVolts_SM | 3: CalculateAverageKnockVolts_SM, ResetInterrupt |
| `$0008` | `IdleAirLearned` | Выученное значение воздуха холостого хода (DACAL), сохраняется |  | 4: CalculateAisPosition1, CalculateAisPosition2, CalculateDecelMapReference, IdleAirLearning_ClosedThrottle | 2: IdleAirLearning_ClosedThrottle, ResetInterrupt |
| `$0009` | `CurrentAisPosition` | Текущее положение РХХ | шагов = шаги РХХ | 8: AdjustAisToDecelMapReference, AisDriveRoutine, AisState1_Cranking, AisZeroPositionGuard … | 6: AisDriveRoutine, AisZeroPositionGuard, DRB_ResetLearnedValues, IdleAirLearning_ClosedThrottle … |
| `$000A` | `BitFlags_GearSwitches` | Передача, кондиционер и ГУР, см. биты | флаги | 38: AdaptiveMemory_DetermineWhichCellApplies_MM, AisDriveRoutine, AisState12_ThrottleOpen, AisState13_ClosedThrottle … | 16: AisDriveRoutine, CalculateIdleAdvance, DRB_ResetLearnedValues, DebounceAcAndPowerSteeringSwitches_SM … |
| `$000B` | `FuelLevelFiltered` | Уровень топлива, исправленный по напряжению батареи и сглаженный: чем больше, тем меньше топлива |  | 4: CheckFuelLevelNoChange_SM, FilterFuelLevel_SM | 2: FilterFuelLevel_SM |
| `$000C` | `LowFuelDistance` | Путь с почти пустым баком, единица 65536 импульсов скорости (13,2 км) |  | 2: CheckFuelLevelNoChange_SM, Interrupt_SpeedometerSignal | 2: CheckFuelLevelNoChange_SM, Interrupt_SpeedometerSignal |
| `$000D` | `AutoCalCell0` | Долговременная коррекция ячейки 0, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$000E` | `AutoCalCell1` | Долговременная коррекция ячейки 1, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$000F` | `AutoCalCell2` | Долговременная коррекция ячейки 2, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0010` | `AutoCalCell3` | Долговременная коррекция ячейки 3, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0011` | `AutoCalCell4` | Долговременная коррекция ячейки 4, со знаком; сохраняется | % = код со знаком / 512 | 1: CCD_SwitchState | 0 |
| `$0012` | `AutoCalCell5` | Долговременная коррекция ячейки 5, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0013` | `AutoCalCell6` | Долговременная коррекция ячейки 6, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0014` | `AutoCalCell7` | Долговременная коррекция ячейки 7, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0015` | `AutoCalCell8` | Долговременная коррекция ячейки 8, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0016` | `AutoCalCell9` | Долговременная коррекция ячейки 9, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0017` | `AutoCalCell10` | Долговременная коррекция ячейки 10, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0018` | `AutoCalCell11` | Долговременная коррекция ячейки 11, со знаком; сохраняется | % = код со знаком / 512 | 0 | 0 |
| `$0019` | `AutoCalCell12idle` | Долговременная коррекция ячейки холостого хода, со знаком | % = код со знаком / 512 | 2: IncludeCylTrimWithAdaptiveCells | 0 |
| `$001A` | `AutoCalCellEnd` | Последний байт адаптивной памяти |  | 1: IncludeCylTrimWithAdaptiveCells | 1: IncludeCylTrimWithAdaptiveCells |
| `$001B` | `FaultList0` | Сохранённая ошибка 1: смещение описателя (самая новая) |  | 0 | 1: EraseErrorCodes |
| `$001C` | `FaultList1` | Сохранённая ошибка 2: смещение описателя |  | 0 | 1: EraseErrorCodes |
| `$001D` | `FaultList2` | Сохранённая ошибка 3: смещение описателя |  | 0 | 1: EraseErrorCodes |
| `$001E` | `FaultList3` | Сохранённая ошибка 4: смещение описателя |  | 0 | 1: EraseErrorCodes |
| `$001F` | `FaultList4` | Сохранённая ошибка 5: смещение описателя |  | 0 | 1: EraseErrorCodes |
| `$0020` | `FaultList5` | Сохранённая ошибка 6: смещение описателя |  | 1: UpdateErrorTimersAndPossiblyClearErrors_MM | 1: EraseErrorCodes |
| `$0021` | `FaultList6` | Сохранённая ошибка 7: смещение описателя |  | 3: ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM | 2: EraseErrorCodes, ThrowNonCriticalError |
| `$0022` | `FaultList7` | Сохранённая ошибка 8: смещение описателя |  | 3: ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM | 2: EraseErrorCodes, ThrowNonCriticalError |
| `$0023` | `ErrorCodeUpdateKeyOnCount` | Прогревы после последней ошибки, первый счётчик |  | 4: FlashFaultCodes_MM, StoreFlashCodeInList, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM | 4: EraseErrorCodes, StoreFlashCodeInList, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0024` | `ErrorCodeUpdateKeyOnCount2` | То же, второй счётчик |  | 1: UpdateErrorTimersAndPossiblyClearErrors_MM | 3: EraseErrorCodes, ThrowNonCriticalError, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0025` | `ErrorCodeUpdateKeyOnCount3` | То же, третий счётчик |  | 1: UpdateErrorTimersAndPossiblyClearErrors_MM | 2: EraseErrorCodes, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0026` | `Cyl2_InjPWTrim` | Коррекция длительности впрыска цилиндра 2, со знаком | % = код со знаком / 512 | 11: AdaptiveMemory_UpdateCellIfRequired, DetermineIndividualInjectorTrims_MM, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | 1: DRB_ResetLearnedValues |
| `$0027` | `Cyl1_InjPWTrim` | Коррекция длительности впрыска цилиндра 1, со знаком | % = код со знаком / 512 | 10: AdaptiveMemory_UpdateCellIfRequired, FindCyl1Trim, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | 1: DRB_ResetLearnedValues |
| `$0028` | `Cyl3_InjPWTrim` | Коррекция длительности впрыска цилиндра 3, со знаком | % = код со знаком / 512 | 10: AdaptiveMemory_UpdateCellIfRequired, FindCyl3Trim, IncludeCylTrimWithAdaptiveCells, MonitorFuelSystemRich | 1: DRB_ResetLearnedValues |
| `$0029` | `CylTrimFlags` | Состояние обучения коррекций по цилиндрам | флаги | 12: ControlPurgeSolenoid_MM, DetermineIndividualInjectorTrims_MM, FindCyl1Trim, FindCyl3Trim … | 14: ControlPurgeSolenoid_MM, DRB_ResetLearnedValues, DetermineIndividualInjectorTrims_MM, FindCyl1Trim … |
| `$002E` | `Counter_SpeedSensorInterrupt` | Импульсы датчика скорости для одометра, 16 бит |  | 2: Interrupt_SpeedometerSignal | 2: Interrupt_SpeedometerSignal |
| `$002F` |  | Младший байт `Counter_SpeedSensorInterrupt` |  | 2: Interrupt_SpeedometerSignal | 2: Interrupt_SpeedometerSignal |
| `$0030` | `AdaptiveRetardIndex` | Доля адаптивного уменьшения угла (0 нет, $FF полная) |  | 6: CalculateInjectorPulsewidthForEngineRunning, CalculateKnockRetard_MM, CheckForOtherRetardFactors, CrankFuel_ToCommonEnd … | 3: CalculateKnockRetard_MM, CrankFuel_ToCommonEnd, DecrementAdaptiveRetardFactor |
| `$0031` | `AISCounterIndex` | Фаза мотора РХХ (0-3) |  | 3: AisDriveRoutine | 1: AisDriveRoutine |
| `$0032` | `BatteryVoltsTrim` | Выученная поправка напряжения батареи, со знаком |  | 2: CcdTx_ScaleBatteryVolts, DetermineTargetBatteryVoltage_MM | 1: FactoryBreakInMode_MM |
| `$0033` | `BaroPressure` | Атмосферное давление | кПа = код x 0,410 | 33: CCD_Baro, CalculateDecelMapReference, CalculateInjectorPulsewidthForStarting_MM, CalculateMaxRPMxMaxMAPFraction_MM … | 3: ResetInterrupt, SaveBaroPressure, StoreMAPVoltsAndCalcMAPValue |
| `$0034` | `AISSubIndex` | Состояние регулятора холостого хода, младший полубайт |  | 4: AisState_Unused, ControlAIS_MM, SelectAisStateA, SelectAisStateB | 5: AisState0_EngineStopped, AisState_Unused, ControlAIS_MM, SelectAisStateA … |
| `$0035` | `WarmupCycleCount` | Циклы прогрева без ошибки по выбросам (OBD-II) |  | 2: ObdAutoClearCodes, ObdWarmupCycleCheck | 5: EraseErrorCodes, ObdAutoClearCodes, ObdProcessMonitorResult, ObdWarmupCycleCheck … |
| `$0036` | `BitFlags36` | Флаги ограничителя оборотов и сохраняемые флаги, см. биты | флаги | 3: StoreVariableRevLimit, TPSandMAP_OK, TurnOnVariableRevLimitNow | 4: StoreMAPVoltsAndCalcMAPValue, StoreVariableRevLimit, TurnOffVariableRevLimit, TurnOnVariableRevLimitNow |
| `$0037` | `BitFlags37` | Флаги фаз продувки и коррекций по цилиндрам, см. биты | флаги | 8: AdaptiveMemory_UpdateCellIfRequired, ClearO2SensorFeedbackCounterSigned_MM, ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow … | 8: AdaptiveCell_SelectNotIdle, ControlPurgeSolenoid_MM |
| `$0038` | `EngineRunningTimeMaxFF` | Время работы после этого пуска, останавливается на $FF | с = код x 2,75 с | 6: ClearO2SensorFeedbackCounterSigned_MM, IncrementBatteryVoltsOKCounter_MM, IncrementLoopCounters_MM, KeyOffO2HeaterTest … | 1: IncrementLoopCounters_MM |
| `$0039` | `StartInjectionStep` | Шаг первых впрысков после синхронизации |  | 7: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue | 3: IncludeInjectorLatency, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue |
| `$003A` | `OutputDriverBits` | Биты выходов для микросхемы драйверов, 1 = выключено | флаги | 26: ATM_ACClutchRelay, ATM_AllSolenoidsRelays, ATM_FanRelayA_Only, ATM_FanRelaysAB … | 45: ATM_ACClutchRelay, ATM_AllSolenoidsRelays, ATM_AsdRelayOn, ATM_EgrSolenoid … |
| `$003B` | `OutputDriverSentLast` | Байт выходов, отправленный в прошлый раз | флаги | 2: SendOutputDriverByte | 1: SendOutputDriverByte |
| `$003C` | `OutputDriverErrorBits` | Выходы, у которых не совпала обратная связь | флаги | 1: CruiseSwitch_NoButton | 1: SendOutputDriverByte |
| `$003D` | `CruiseStatus_1` | Состояние круиз-контроля | флаги | 31: CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton | 19: CruiseScaleSaturate, CruiseSwitch_NoButton, StoreMAPVoltsAndCalcMAPValue |
| `$003E` | `CruiseStatus_2` | Биты 0-3 флаги круиза; биты 4-7 шаг 0-10 цикла расчёта 118 мс | флаги | 9: CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton | 16: CruiseErrorToDuty, CruiseSwitch_NoButton |
| `$003F` | `CruiseOffReason` | Номер проверки, которая последней выключила круиз, в обоих полубайтах |  | 1: CruiseSwitch_NoButton | 18: CruiseSwitch_NoButton, StoreMAPVoltsAndCalcMAPValue |
| `$0040` | `CruiseSwitchDebounce` | Антидребезг кнопок круиза, биты 6-7 |  | 2: ControlCruiseServo0_MM | 1: ControlCruiseServo0_MM |
| `$0041` | `CruiseSwitchFlags` | Кнопки круиза после антидребезга | флаги | 13: CCD_SwitchState, ControlCruiseServo0_MM, CruiseErrorToDuty, CruiseSwitch_Cancel … | 17: CruiseSwitch_Cancel, CruiseSwitch_NoButton, CruiseSwitch_Off, CruiseSwitch_OnOffButton … |
| `$0042` | `CruiseLearnTimer` | Время наблюдения для обучения после установки скорости |  | 2: CruiseSwitch_NoButton | 8: CruiseSwitch_NoButton |
| `$0043` | `Counter_TimerRegHalfOverflowBetweenSpeedoPulses` | Половинные переполнения таймера после последнего импульса скорости |  | 4: DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | 4: DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal, StoreMAPVoltsAndCalcMAPValue |
| `$0044` | `PreviousVehicleSpeed_HB` | Время предыдущего импульса скорости по таймеру |  | 3: DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | 1: Interrupt_SpeedometerSignal |
| `$0045` |  | Младший байт `PreviousVehicleSpeed_HB` |  | 3: DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | 1: Interrupt_SpeedometerSignal |
| `$0046` | `TimerOverflowsBetweenSpeedoPulses` | Число переполнений за период импульсов скорости |  | 4: CruiseSwitch_NoButton, DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal | 4: DetermineNumberOfOverflowsBetweenSpeedoPulses_MM, Interrupt_SpeedometerSignal, StoreMAPVoltsAndCalcMAPValue |
| `$0047` | `SpeedoSensorPulsewidth_HB` | Период импульсов скорости, такты таймера |  | 2: Interrupt_SpeedometerSignal | 1: Interrupt_SpeedometerSignal |
| `$0048` |  | Младший байт `SpeedoSensorPulsewidth_HB` |  | 2: Interrupt_SpeedometerSignal | 1: Interrupt_SpeedometerSignal |
| `$0049` | `VehicleSpeed_HB` | Скорость автомобиля, 16 бит | км/ч = код / 64 мили/ч | 62: AcSelectNextState, AcState10_14_SettleOn, AcState15_On_HighDemand, AcState6_CutoutTimeout … | 3: CruiseSwitch_NoButton, Interrupt_SpeedometerSignal, LinkSendInitFrame |
| `$004A` | `VehicleSpeed_LB` | Младший байт скорости |  | 45: AcSelectNextState, AcState10_14_SettleOn, AcState15_On_HighDemand, AcState6_CutoutTimeout … | 3: CruiseSwitch_NoButton, Interrupt_SpeedometerSignal, LinkSendInitFrame |
| `$004B` | `VehicleSpeedScaled` | Скорость автомобиля | км/ч = код x 0,5 мили/ч | 22: AisLoadStep_BySpeed, CalculateAisOpenThrottlePosition, CheckErrorMaskingAndSetCodes_MM, CheckThrottle_AtIdle … | 3: CruiseSwitch_NoButton, Interrupt_SpeedometerSignal, LinkSendInitFrame |
| `$004C` | `CruiseSetHoldTime` | Время удержания кнопки «set/накат», проходы |  | 3: CruiseSwitch_NoButton | 5: CruiseSwitch_NoButton |
| `$004D` | `CruiseResumeHoldTime` | Время удержания кнопки «resume/разгон», проходы |  | 5: CruiseErrorToDuty, CruiseSwitch_NoButton | 7: CruiseErrorToDuty, CruiseSwitch_NoButton |
| `$004E` | `CruiseSpeedSetpoint` | Заданная скорость круиза | км/ч = код x 0,5 мили/ч | 17: CCD_ThrottlePos, CruiseErrorToDuty, CruiseInitialDuty, CruiseScaleSaturate … | 8: CruiseSwitch_NoButton |
| `$004F` | `CruiseRampSpeed` | Плавно меняющаяся целевая скорость при разгоне и возобновлении | км/ч = код x 0,5 мили/ч | 3: CruiseScaleSaturate, CruiseSwitch_NoButton | 9: CruiseSwitch_NoButton |
| `$0050` | `CruiseAccelFiltered` | Сглаженное изменение скорости за 118 мс, со знаком |  | 2: CruiseScaleSaturate, CruiseSwitch_NoButton | 2: CruiseSwitch_NoButton |
| `$0051` | `CruiseCommandResidue` | Остаток команды сервоприводу, которого не хватило на импульс, со знаком |  | 1: CruiseScaleSaturate | 3: CruiseScaleSaturate, CruiseSwitch_NoButton |
| `$0052` | `CruiseServoPulse` | Импульс сервопривода: биты 0-6 оставшиеся проходы, бит 7 = сброс, 0 = вакуум |  | 8: CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton | 5: CruiseErrorToDuty, CruiseScaleSaturate, CruiseSwitch_NoButton |
| `$0053` | `CruiseSpeedErrorPeak` | Наибольшая ошибка скорости после установки, со знаком; для обучения |  | 3: CruiseSwitch_NoButton | 4: CruiseSwitch_NoButton |
| `$0054` | `FaultMaturingSlot0` | Смещение первой созревающей ошибки |  | 3: CheckErrorMaskingAndSetCodes_MM, OutputErrorBits, UpdateErrorTimersAndPossiblyClearErrors_MM | 1: UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0055` | `FaultMaturingSlot1` | Смещение второй созревающей ошибки |  | 3: CheckErrorMaskingAndSetCodes_MM, OutputErrorBits, UpdateErrorTimersAndPossiblyClearErrors_MM | 1: UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0056` | `FaultMaturingCount0` | Счётчик времени первой созревающей ошибки |  | 0 | 1: UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0057` | `FaultMaturingCount1` | Счётчик времени второй созревающей ошибки |  | 0 | 1: UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$0058` | `b58_IPL1` | Активные ошибки датчиков, группа 1 | флаги | 67: AisState15_MapLimpIn, CCD_ToggleFlags, CalculateAverageKnockVolts_SM, CalculateKnockRetard_MM … | 12: CheckErrorMaskingAndSetCodes_MM, CheckLinkReply_TccSolenoid, CheckThrottle_BadTpsSignal, EraseErrorCodes … |
| `$0059` | `b59_IPL2` | Активные ошибки выходов, группа 2 | флаги | 11: CalculateKnockRetard_MM, CheckCamCrankAlignment_SM, CheckErrorMaskingAndSetCodes_MM, CheckVehicleSpeedSensor_MM … | 10: CheckCamCrankAlignment_SM, CheckCompanionChip_Unused, CheckLinkReply_Purge, CheckOutputDriver_Egr … |
| `$005A` | `b5a_IPL3` | Активные ошибки, группа 3 | флаги | 14: CheckCamCrankAlignment_SM, CheckErrorMaskingAndSetCodes_MM, CheckParkNeutralSwitch_MM, CheckTcmMessages_MM … | 13: CcdRx4_TcmLoad, CheckCamCrankAlignment_SM, CheckLinkReply_Stepper, CheckOutputDriver_SecondaryAir … |
| `$005B` | `CrankFaultRequests` | Запросы ошибок из прерывания коленвала, их записывает главный цикл | флаги | 3: ProcessErrorBits_WorkWithData_MM | 4: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankMapRpmUpdate, ProcessErrorBits_WorkWithData_MM, ScheduleIgnitionCoils |
| `$005C` | `FaultClearTimer` | Время до сброса бита неактивной ошибки |  | 3: ResetErrorCodeIfTimerExpired, UpdateErrorTimersAndPossiblyClearErrors_MM | 3: ResetErrorCodeIfTimerExpired, SELECT_ERROR_BIT_POSITION_ROUT, UpdateErrorTimersAndPossiblyClearErrors_MM |
| `$005D` | `TimerOverflowsBetweenCrankEvents` | Переполнения таймера за последний период событий коленвала; не 0 = очень медленно |  | 28: CalculateSparkScatter, ClearErrorCodes, ControlAsdRelay_MM, ControlEngineCutout_MM … | 3: CrankInterrupt_FallingEdge, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM, StoreMAPVoltsAndCalcMAPValue |
| `$005E` | `CrankEventPeriod_HB` | Время между событиями коленвала (180 градусов), такты по 2 мкс |  | 26: CalculateAisPosition1, CalculateAisPosition2, CalculateDecelMapReference, CalculateSparkScatter … | 4: CrankInterrupt_FallingEdge, CrankMapRpmUpdate |
| `$005F` |  | Младший байт `CrankEventPeriod_HB` |  | 9: CheckCamCrankAlignment_SM, CrankMapRpmUpdate, CruiseSwitch_NoButton, Isr_TIC1_CrankEvent … | 4: CrankInterrupt_FallingEdge, CrankMapRpmUpdate |
| `$0060` | `Counter_TimerPastHalfwayBetweenCrankEvents` | Половинные переполнения после последнего события коленвала; по ним определяется остановка |  | 4: ControlAsdRelay_MM, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM | 3: CrankInterrupt_FallingEdge, DetermineNumberOfOverflowsBetweenCamSensorPulses_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0061` | `LastCrankEventTime_HB` | Время последнего события коленвала по таймеру |  | 6: CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankMapRpmUpdate … | 3: CrankInterrupt_FallingEdge, FlashFaultCodes_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0062` | `LastCrankEventTime_LB` | Младший байт `LastCrankEventTime_HB` |  | 6: ClearErrorCodes, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | 3: ClearErrorCodes, CrankInterrupt_FallingEdge |
| `$0063` | `LastPhaseAEventTime_HB` | Время предыдущего события, для начала накопления |  | 2: CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB | 1: CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$0064` |  | Младший байт `LastPhaseAEventTime_HB` |  | 2: CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB | 1: CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$0065` | `BitFlags65` | Состояние лямбда-регулирования и дросселя | флаги | 87: AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateIdleAdvance … | 14: CalculatePartThrottleEnrichmentAndLatency_MM, CheckThrottle_AtFullThrottle, CheckThrottle_ErrorAlreadyFlagged, CheckThrottle_VehicleSpeedStillAboveDecelIdle … |
| `$0066` | `BitFlags66` | Флаги впрыска и обратной связи | флаги | 34: AdaptiveMemory_UpdateCellIfRequired, CalculateIdleAdvance, CalculateSumOfAllFuelModifiers_MM, CalculateTargetIdleSpeed_MM … | 21: CalculatePartThrottleEnrichmentAndLatency_MM, ControlCruiseServo1_MM, DRB_ResetLearnedValues, ExhGasRecirc_MM … |
| `$0067` | `BitFlags67` | Флаги барометра, кондиционера и передачи | флаги | 18: AcSelectNextState, AcState15_On_HighDemand, AcState3_7_Off, CalculateAisOpenThrottlePosition … | 12: AisZeroPositionGuard, ControlAsdRelay_MM, DebounceAcAndPowerSteeringSwitches_SM, GearSwitch_UpdateHoldTimer … |
| `$0068` | `BitFlags68` | Флаги проверок датчиков | флаги | 15: AisOpenThrottle_ScaleAndStore, AisState13_ClosedThrottle, AisState14_SpeedControl, CalculateTargetIdleSpeed_MM … | 8: AisOpenThrottle_ScaleAndStore, CheckAndFilterCoolantTempSensor_SM, CheckThrottle_AtIdle, DebounceAcAndPowerSteeringSwitches_SM … |
| `$0069` | `BitFlags69` | Флаги отсечки топлива и блокировки | флаги | 17: AisDriveRoutine, CheckLinkReply_Stepper, CrankInterrupt_CalculateFuel, CrankInterrupt_HandleCamSensorRisingEdgeA … | 22: AisDriveRoutine, CheckLinkReply_Stepper, ControlEngineCutout_MM, CrankInterrupt_FallingEdge … |
| `$006A` | `BitFlags6a` | Флаги торможения двигателем и отсечки | флаги | 12: CalculateSparkScatter, CheckAndFilterChargeTempSensor_SM, ControlEngineCutout_MM, Cutout_CheckRevLimitingValues … | 12: AisPosition_ScaleAndStore, AisState12_ThrottleOpen, AisState14_SpeedControl, AisState4_ThrottleOpen … |
| `$006B` | `BitFlags6b` | Флаги заводского режима и датчика скорости | флаги | 13: AcSelectNextState, AcState15_On_HighDemand, CalculateSparkScatter, CalculateTargetIdleSpeed_MM … | 18: AcSelectNextState, AcState15_On_HighDemand, CheckThrottle_AtFullThrottle, ControlAsdRelay_MM … |
| `$006C` | `BitFlags6C` | Флаги проверок и тестов | флаги | 7: CCD_SwitchState | 6: CCD_SwitchState |
| `$006D` | `BitFlags6D` | Флаги РХХ, ламп и SPI | флаги | 9: AdjustAisToDecelMapReference, CheckIfCheckEngineLightShouldBeOn_B_MM, CheckOutputDriver_AcClutch, DebounceAcAndPowerSteeringSwitches_SM … | 7: AIS_Init00DF, AdjustAisToDecelMapReference, CheckIfCheckEngineLightShouldBeOn_B_MM, DebounceAcAndPowerSteeringSwitches_SM … |
| `$006E` | `BitFlags6E` | Флаги вторичного воздуха и заднего датчика O2 | флаги | 11: AcSelectNextState, AcState15_On_HighDemand, ControlAirConditioning_MM, MonitorEgrFlow … | 16: AcSelectNextState, AcState15_On_HighDemand, AcState6_CutoutTimeout, MonitorEgrFlow … |
| `$006F` | `IPL1` | Флаги детонации и мониторов | флаги | 17: BatteryVoltage_LowChargeTest, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CCD_ToggleFlags, CheckForErrorsAndSetCodes_MM … | 12: BatteryVoltage_LowChargeTest, CalculateAverageKnockVolts_SM, CheckForErrorsAndSetCodes_MM, CheckGeneratorFieldFeedback_SM … |
| `$0070` | `IPL2` | Флаги фазы уменьшения угла, обогащения и ошибок зарядки | флаги | 17: CalculatePartThrottleEnrichmentAndLatency_MM, CheckConditionsForDeltaRPMRetard, CheckFuelLevelVoltsHigh_SM, CheckFuelLevelVoltsLow_SM … | 22: BatteryVoltage_LowChargeTest, CalculatePartThrottleEnrichmentAndLatency_MM, CheckConditionsForDeltaRPMRetard, CheckForErrorsAndSetCodes_MM … |
| `$0071` | `BitFlags71` | Состояние двигателя: бит 7 не работает, бит 4 пусковое топливо, бит 1 потеря синхронизации | флаги | 77: AisState0_EngineStopped, AisState1_Cranking, CCD_HandleAlarm, CCD_SwitchState … | 15: ControlCruiseServo1_MM, CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB … |
| `$0072` | `BitFlags72` | Флаги записи EEPROM, генератора и сканера | флаги | 31: BatteryVoltage_LowChargeTest, CCD_HandleAlarm, CheckCamCrankAlignment_SM, CheckGeneratorFieldFeedback_SM … | 45: ATM_GeneratorField, BatteryVoltage_LowChargeTest, CCD_HandleAlarm, CheckCamCrankAlignment_SM … |
| `$0073` | `BitFlags73` | Флаги датчика скорости и CCD | флаги | 9: CruiseSwitch_NoButton, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, Interrupt_SpeedometerSignal, LinkSendInitFrame … | 16: CruiseSwitch_NoButton, Interrupt_SpeedometerSignal, OdometerInitAndEmrCheck_MM, SwitchOrStayOpenLoop … |
| `$0074` | `SyncFlags74` | Фаза цилиндров | флаги | 24: ControlAsdRelay_MM, CrankFuel_ToCommonEnd, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge … | 21: ControlAsdRelay_MM, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency … |
| `$0075` | `SyncFlags75` | Счётчик зубьев коленвала и синхронизация | флаги | 13: CoilDwellDecay_SM, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, Interrupt_DwellTimerA … | 20: CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB … |
| `$0076` | `BitFlags76` | Флаги регулятора оборотов холостого хода | флаги | 5: CrankMapRpmUpdate, UpdateIdleRpmDelta | 15: CheckThrottle_AtIdle, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge, CrankMapRpmUpdate … |
| `$0077` | `BitFlags77` | Флаги повышения холостых оборотов и прочие | флаги | 17: AcState3_7_Off, CalculateAisPosition1, CalculateAisPosition2, CalculateDecelMapReference … | 14: AcState9_13_ClutchOn, CalculateTargetIdleSpeed_MM, UpdateAcTimer_SM |
| `$0078` | `TargetIdleSpeedHB` | Целевые обороты холостого хода, 16 бит | об/мин = код / 8 | 18: AdaptiveMemory_DetermineWhichCellApplies_MM, CCD_EEPromData, CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM … | 2: CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM |
| `$0079` | `TargetIdleSpeedLB` | Младший байт `TargetIdleSpeedHB` |  | 16: CCD_EEPromData, CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM, Cutout_SpeedIsBelow128Mph … | 2: CalculateTargetIdleSpeed_MM, ControlCruiseServo1_MM |
| `$007A` | `EngineRpm_HB` | Обороты двигателя, 16 бит; один старший байт — 32 об/мин на единицу | об/мин = код / 8 | 147: AcSelectNextState, AcState10_14_SettleOn, AcState11_On_LowDemand, AcState15_On_HighDemand … | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$007B` | `EngineRpm_LB` | Младший байт `EngineRpm_HB` |  | 39: AcState10_14_SettleOn, AcState11_On_LowDemand, AcState3_7_Off, AdjustAisToDecelMapReference … | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$007C` | `SignedDeltaRPM` | Обороты x 2 минус сглаженное значение, со знаком, 16 об/мин на единицу |  | 9: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckConditionsForDeltaRPMRetard, CrankMapRpmUpdate | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007D` | `EngineRpmFilteredX2_HB` | Сглаженные обороты x 2; старший байт — 16 об/мин на единицу |  | 5: AdjustAisToDecelMapReference, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckCamCrankAlignment_SM, ClearKnockVoltsAvgCounter | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007E` | `EngineRpmFilteredX2_LB` | Младший байт `EngineRpmFilteredX2_HB` |  | 2: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$007F` | `DeltaRpmFiltered_HB` | Сглаженное изменение оборотов, со знаком |  | 3: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckConditionsForDeltaRPMRetard | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0080` |  | Младший байт `DeltaRpmFiltered_HB` |  | 2: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0081` | `Timer_BaroReadInterval` | Интервал между шагами барометра на работающем моторе |  | 4: HandleBaroReadRequirement_MM | 3: HandleBaroReadRequirement_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0082` | `MapVolts` | Напряжение датчика MAP | В = код x 5/255 В | 3: CrankMapRpmUpdate, HandleBaroReadRequirement_MM, ScheduleIgnitionCoils | 3: ResetInterrupt, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue |
| `$0083` | `MapPrevious` | Сглаженное MAP, опорное для переходного топлива, 16 бит | кПа = код x 0,410 | 7: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculatePartThrottleTransientFuel, CheckCamCrankAlignment_SM, TransFuel_CalculateDecreasingMAPTransientFuel | 5: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckThrottle_AtFullThrottle, ResetInterrupt, StoreMAPVoltsAndCalcMAPValue … |
| `$0084` |  | Младший байт `MapPrevious` |  | 4: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel | 2: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0085` | `Factor_LeanoutOrEnrichTime_MAP` | Коэффициент фильтра опорного MAP |  | 4: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_CalculateDecreasingMAPTransientFuel | 2: CalculatePartThrottleTransientFuel, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0086` | `TpsAverageValue_HB` | Сглаженное напряжение ДПДЗ, опорное для переходного топлива, 16 бит | В = код x 5/255 В | 6: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor | 4: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue, TransFuel_StoreLeanOutFactor |
| `$0087` |  | Младший байт `TpsAverageValue_HB` |  | 4: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor | 2: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor |
| `$0088` | `Factor_LeanoutOrEnrichTime_TPS` | Коэффициент фильтра опорного ДПДЗ |  | 4: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, TransFuel_StoreLeanOutFactor | 2: TransFuel_CalculateDecreasingTPSTransientFuel, TransFuel_IncludeTPSTransients |
| `$0089` | `Counter_MINTHR` | Счётчик измерений до повышения MINTHR |  | 1: CheckThrottle_AtFullThrottle | 2: CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$008A` | `TPSOverMINTHR` | Напряжение ДПДЗ сверх закрытого положения | В = код x 5/255 В | 34: AcSelectNextState, AcState10_14_SettleOn, AcState11_On_LowDemand, AcState15_On_HighDemand … | 1: CheckThrottle_ErrorAlreadyFlagged |
| `$008B` | `MapValue` | Давление во впуске | кПа = код x 0,410 | 106: AdaptiveMemory_DetermineWhichCellApplies_MM, AdjustAisToDecelMapReference, AisLoadStep_AcOff, CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT … | 3: CrankMapRpmUpdate, ResetInterrupt, StoreMAPVoltsAndCalcMAPValue |
| `$008C` | `BatteryVolts` | Напряжение батареи | В = код / 16, приближённо | 29: AisDriveRoutine, BatteryVoltage_LowChargeTest, CCD_BatVolts, CalculateTargetIdleSpeed_MM … | 3: A2DAndStoreBatteryVolts_MM, ControlAlternator, ResetInterrupt |
| `$008D` | `O2SensorVolts` | Напряжение переднего датчика O2 | В = код x 5/255 В | 14: DecrementDSO2SensorDiagnosticCounter_MM, HandleO2Processing_MM, MonitorO2Response, O2_UsingFeedback … | 2: A2DAndStoreBatteryVolts_MM, ResetInterrupt |
| `$008E` | `KnockVolts` | Напряжение датчика детонации в окне детонации | В = код x 5/255 В | 4: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, IncrementOrClearKnockDiagCounter_SM | 2: Isr_TOC4_KnockSample, ResetInterrupt |
| `$008F` | `TpsVolts` | Напряжение датчика положения дросселя | В = код x 5/255 В | 33: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, CalculateInjectorPulsewidthForStarting_MM, CalculateKnockRetard_MM … | 2: CheckThrottle_ErrorAlreadyFlagged, StoreMAPVoltsAndCalcMAPValue |
| `$0090` | `CoolantTemp` | Температура охлаждающей жидкости | °C = код - 128 | 109: AMTimer_EngineRunning, AcSelectNextState, AcState10_14_SettleOn, AcState15_On_HighDemand … | 3: StoreCoolantTempValue, StoreMAPVoltsAndCalcMAPValue, UseDefaultCoolantTempLimpIn_MM |
| `$0091` | `ChargeTemp` | Температура воздуха на впуске | °C = код - 128 | 11: CCD_Baro, CalculateAverageKnockVolts_SM, CalculateIdleAdvance, CalculateSparkAdvance_MM … | 3: StoreChargeTempValue, StoreMAPVoltsAndCalcMAPValue, UseDefaultChargeTempLimpIn_MM |
| `$0092` | `AmbientAirTemp` | Наружная температура; без своего датчика — по датчику батареи | °C = код - 128 | 9: CCD_CoolantTemp, CalculateTargetIdleSpeed_MM, StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM … | 2: StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM |
| `$0093` | `AfterStartEnrichmentTime` | Время после пуска для обогащения, останавливается на $FF |  | 2: CalculatePartThrottleEnrichmentAndLatency_MM, CalculateSumOfAllFuelModifiers_MM | 1: CalculatePartThrottleEnrichmentAndLatency_MM |
| `$0094` | `Timer_RichIdle` | Время фазы богатого холостого хода; обратная связь его ждёт |  | 3: CalculateSumOfAllFuelModifiers_MM, DealWithSpecialIdle_SetBasicTiming_MM, O2_UsingFeedback | 1: LOAD_FUELENRICHVAR |
| `$0095` | `InjectorLatencyPW` | Время срабатывания форсунки, 16 мкс на единицу |  | 3: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency | 1: PTELookupLatency |
| `$0096` | `MAPRescaledfor3D` | MAP как координата карты 0-255 |  | 3: CalculateIdleAdvance, CalculateInjectorPulsewidthForEngineRunning, LookupNormalAdvance | 1: CalculateInjectorPulsewidthForEngineRunning |
| `$0097` | `RPMRescaledfor3D` | Обороты как координата карты 0-255 |  | 6: CalculateIdleAdvance, CalculateInjectorPulsewidthForEngineRunning, CalculatePartThrottleEnrichmentAndLatency_MM, LookupNormalAdvance | 1: RescaleEngineRPM_MM |
| `$0098` | `SumOfFuelModifiers_HB` | Произведение топливных поправок по температуре, высоте и обратной связи |  | 1: CalculateInjectorPulsewidthForEngineRunning | 1: CalculateSumOfAllFuelModifiers_MM |
| `$0099` |  | Младший байт `SumOfFuelModifiers_HB` |  | 1: CalculateInjectorPulsewidthForEngineRunning | 1: CalculateSumOfAllFuelModifiers_MM |
| `$009A` | `InjectorPulsewidth_HB` | Длительность впрыска без времени срабатывания | мс = код x 4 мкс | 10: AdaptiveMemory_UpdateCellIfRequired, CrankInterrupt_HandleCamSensorRisingEdgeA, DRB_SendWordValue, HandleTransitionFromStartToRun … | 5: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, StoreMAPVoltsAndCalcMAPValue, ThrottleFlooredWhileStarting_UnloadFuel |
| `$009B` | `InjectorPulsewidth_LB` | Младший байт `InjectorPulsewidth_HB` |  | 10: AdaptiveMemory_UpdateCellIfRequired, CrankInterrupt_HandleCamSensorRisingEdgeA, DRB_SendWordValue, HandleTransitionFromStartToRun … | 5: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, StoreMAPVoltsAndCalcMAPValue, ThrottleFlooredWhileStarting_UnloadFuel |
| `$009C` | `BaseFuelModifier` | Базовый топливный множитель из карты наполнения |  | 1: CalculateInjectorPulsewidthForEngineRunning | 1: CalculateSumOfAllFuelModifiers_MM |
| `$009D` |  | Младший байт `BaseFuelModifier` |  | 1: CalculateInjectorPulsewidthForEngineRunning | 1: CalculateSumOfAllFuelModifiers_MM |
| `$009E` | `ThrottleEnrichmentFactor` | Действующее обогащение по дросселю |  | 2: CalculateInjectorPulsewidthForEngineRunning | 1: PTEStoreThorttleFactor |
| `$009F` | `BaroCompFactorFuel` | Поправка топлива по высоте |  | 1: CalculateSumOfAllFuelModifiers_MM | 1: CalculateSumOfAllFuelModifiers_MM |
| `$00A0` | `ChargeTempCompFactorFuel` | Поправка топлива по температуре воздуха |  | 0 | 1: CalculateSumOfAllFuelModifiers_MM |
| `$00A1` | `BaseInjectorPulsewidthX` | Базовая длительность до обогащений |  | 2: CalculateInjectorPulsewidthForEngineRunning, CalculatePurgeFlowFactors | 1: CalculateInjectorPulsewidthForEngineRunning |
| `$00A2` |  | Младший байт `BaseInjectorPulsewidthX` |  | 2: CalculateInjectorPulsewidthForEngineRunning, CalculatePurgeFlowFactors | 1: CalculateInjectorPulsewidthForEngineRunning |
| `$00A3` | `Factor_StartFuelDecayIntoRunFuel` | Шаг уменьшения пусковой длительности за событие |  | 1: HandleTransitionFromStartToRun | 1: ThrottleFlooredWhileStarting_UnloadFuel |
| `$00A4` | `TransientLeanoutFactor` | Действующий множитель обеднения при сбросе газа, 0 = нет |  | 4: CalculateSumOfAllFuelModifiers_MM, HandleO2Processing_MM, O2_UsingFeedback, SecAirTest_CheckFuelSteady | 2: TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor |
| `$00A5` | `Unused_00A5` | Не используется |  | 0 | 0 |
| `$00A6` | `ThrottleEnrichmentRamp` | Нарастание обогащения по дросселю, 0 = выключено |  | 9: CalculateInjectorPulsewidthForEngineRunning, CalculatePartThrottleEnrichmentAndLatency_MM, CalculateSumOfAllFuelModifiers_MM, HandleO2Processing_MM … | 1: CalculatePartThrottleEnrichmentAndLatency_MM |
| `$00A7` | `Timer_O2InhibitSwitchingRichIdleToClosedLoop` | Время запрета обратной связи после богатого холостого хода или обеднения |  | 2: CalculatePartThrottleTransientFuel, HandleO2Processing_MM | 3: CalculatePartThrottleTransientFuel, DealWithSpecialIdle_SetBasicTiming_MM, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$00A8` | `Pulsewidth_PartThrottleEnrichment_HB` | Добавка топлива при росте MAP или дросселя | мс = код x 4 мкс | 4: AcState2_MinimumOffTime, AcState3_7_Off, AdaptiveMemory_UpdateCellIfRequired, CalculateInjectorPulsewidthForEngineRunning | 2: CalculateInjectorPulsewidthForStarting_MM, TransFuel_StoreLeanOutFactor |
| `$00A9` |  | Младший байт `Pulsewidth_PartThrottleEnrichment_HB` |  | 4: AcState2_MinimumOffTime, AcState3_7_Off, AdaptiveMemory_UpdateCellIfRequired, CalculateInjectorPulsewidthForEngineRunning | 2: CalculateInjectorPulsewidthForStarting_MM, TransFuel_StoreLeanOutFactor |
| `$00AA` | `Pulsewidth_AISEnrichment_HB` | Добавка топлива при открытии РХХ | мс = код x 4 мкс | 2: CalculateInjectorPulsewidthForEngineRunning, IncludeInjectorLatency | 2: IncludeInjectorLatency, TransFuel_StoreLeanOutFactor |
| `$00AB` |  | Младший байт `Pulsewidth_AISEnrichment_HB` |  | 2: CalculateInjectorPulsewidthForEngineRunning, IncludeInjectorLatency | 2: IncludeInjectorLatency, TransFuel_StoreLeanOutFactor |
| `$00AC` | `Counter_FallingEdgeEPP_MaxFF` | События коленвала для нарастания обогащения |  | 2: CalculatePartThrottleEnrichmentAndLatency_MM, CrankInterrupt_CalculateFuel | 3: CalculatePartThrottleEnrichmentAndLatency_MM, CrankInterrupt_CalculateFuel |
| `$00AD` | `Counter_EPP_MaxFF` | События коленвала после пуска, останавливается на $FF |  | 3: CalculateInjectorPulsewidthForStarting_MM, CrankInterrupt_CalculateFuel | 1: CrankInterrupt_CalculateFuel |
| `$00AE` | `TargetBatteryVolts` | Целевое напряжение зарядки | В = код / 16, приближённо | 5: BatteryVoltage_LowChargeTest, CCD_BatVolts, CalculateTargetIdleSpeed_MM, CheckForErrorsAndSetCodes_MM … | 1: DetermineTargetBatteryVoltage_MM |
| `$00AF` | `Counter_O2SensorFeedbackCount_Signed` | Кратковременная коррекция топлива, со знаком, от -25 до +24,8 % | % = код со знаком / 512 | 23: AdaptiveMemory_UpdateCellIfRequired, CalculateIdleAdvance, CalculateSumOfAllFuelModifiers_MM, CaptureFreezeFrame … | 12: AdaptiveMemory_UpdateCellIfRequired, CalculatePartThrottleEnrichmentAndLatency_MM, ClearO2SensorFeedbackCounterSigned_MM, Cutout_CheckMPHLimitingValues … |
| `$00B0` | `Timer_CountdownFromStartRunForAisFeedback` | Время после пуска до включения регулирования оборотов |  | 9: AdjustAisToDecelMapReference, CheckThrottle_AtFullThrottle, CheckThrottle_VehicleSpeedStillAboveDecelIdle, ControlCruiseServo1_MM … | 3: CheckThrottle_VehicleSpeedStillAboveDecelIdle, ControlCruiseServo1_MM, CrankFuel_ToCommonEnd |
| `$00B1` | `KeyOnOrEngineRunningTime` | Время работы или после включения зажигания; $B1 = 2,75 с на единицу, $B2 = счётчик главного цикла |  | 35: ActuatorTestMode_MM, CCD_SwitchState, CalculateAisOpenThrottlePosition, CalculateAisPosition2 … | 3: CrankFuel_ToCommonEnd, IncrementLoopCounters_MM, SetupATM |
| `$00B2` | `Counter_MainLoop` | Проходы главного цикла, 10,75 мс на единицу |  | 109: AMTimer_EngineRunning, ATM_ACClutchRelay, ATM_AISMotorOpenClose, ATM_ASDRelay … | 2: CrankFuel_ToCommonEnd, IncrementLoopCounters_MM |
| `$00B3` | `EngineRunningTimeBeforeStall` | Время работы до последней остановки, для поправки на прогрев | с = код x 2,75 с | 1: AllowForHeatSoakAfterStall | 1: IncrementLoopCounters_MM |
| `$00B4` | `Timer_AlternatorDutyCycle` | Счётчик тактов цикла возбуждения генератора |  | 5: ControlAlternator, LinkSendInitFrame, TurnAlternatorOff | 1: Isr_TOC1_Periodic |
| `$00B5` | `CountdownTimerFromKeyOn` | Время после включения зажигания, в течение которого выходы и РХХ ждут |  | 13: AisDriveRoutine, CheckLinkReply_HighByte, CheckLinkReply_LowByte, CrankMapRpmUpdate … | 4: EepromWriteStep_MM, GetControlFeedback_DetermineIfShutdownRequired_MM |
| `$00B6` | `Timer_CLTIME_ClosedLoopTimer` | Время до разрешения обратной связи; также время молчания датчика O2 |  | 4: HandleO2Processing_MM, O2_InvalidSignal_InMiddleRange, O2_UsingFeedback | 7: HandleAmTimer_MM, HandleO2Processing_MM, O2_InvalidSignal_InMiddleRange, O2_UsingFeedback … |
| `$00B7` | `Timer_O2CNTR_CountdownFromAbove196FtoEnableClosedLoop` | Время, которое ОЖ должна быть тёплой до обратной связи |  | 5: AMTimer_EngineRunning, CalculateIdleAdvance, O2_UsingFeedback, ObdSaveConditions … | 3: AMTimer_EngineRunning, HandleAmTimer_MM |
| `$00B8` | `AdaptiveCellEventCounter` | События коленвала после последнего обновления ячейки адаптации |  | 2: AdaptiveMemory_UpdateCellIfRequired | 5: AdaptiveCell_SelectNotIdle, AdaptiveMemory_UpdateCellIfRequired, CrankMapRpmUpdate, O2_UsingFeedback |
| `$00B9` | `PointerIntoAdaptiveMemory` | Номер действующей ячейки адаптации, 0-12 |  | 13: AdaptiveCell_SelectNotIdle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CalculateSumOfAllFuelModifiers_MM … | 1: AdaptiveCell_SelectNotIdle |
| `$00BA` | `ValueFromAdaptiveMemory` | Действующая долговременная коррекция, со знаком, от -25 до +24,8 % | % = код со знаком / 512 | 5: CalculateSumOfAllFuelModifiers_MM, CaptureFreezeFrame, MonitorFuelSystemLean, MonitorFuelSystemRich … | 4: AdaptiveMemory_UpdateCellIfRequired, DRB_ResetLearnedValues |
| `$00BB` | `O2RampCounter` | Счётчик нарастания обратной связи после последнего переключения O2 |  | 4: O2HasNotToggled, SwitchOrStayOpenLoop, WorkWithPrimaryRamp | 5: HandleO2Processing_MM, O2_StopUsingFeedback, SwitchOrStayOpenLoop, WorkWithPrimaryRamp |
| `$00BC` | `Timer_O2ToggleDuration` | Время между переключениями O2 |  | 1: WorkWithSecondaryRamp | 4: CrankMapRpmUpdate, ModifyO2FeedbackCountVarToMaintainStoich_MM, O2_SensorStuckOnOneSideTooLong, SwitchOrStayOpenLoop |
| `$00BD` | `DesiredNewAisPosition` | Требуемое положение РХХ | шагов = шаги РХХ | 22: AdjustAISPosition_A, AdjustAISPosition_B, AdjustAisToDecelMapReference, AisDriveRoutine … | 18: ATM_AISMotorOpenClose, ATM_AllSolenoidsRelays, AdjustAISPosition_A, AdjustAISPosition_B … |
| `$00BE` | `Counter_AISACCompensation` | Время действия нагрузки кондиционера, 32 прохода на единицу |  | 2: IdleAirLearning_ClosedThrottle, IncDecAISACCompensationCounter | 1: IncDecAISACCompensationCounter |
| `$00BF` | `Counter_IdleControl` | Время успокоения регулятора после переключения передачи |  | 3: AisState13_ClosedThrottle, CalculateIdleAdvance, UpdateGearSwitch_MM | 4: AisState13_ClosedThrottle, GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM |
| `$00C0` | `BaroAISComp` | Поправка положения РХХ по высоте |  | 9: AisLoadStep_AcOff, AisLoadStep_AcOn, AisLoadStep_GearOff, AisLoadStep_GearOn … | 1: ControlAIS_MM |
| `$00C1` | `Timer_AisChanges` | Время после последнего изменения положения РХХ |  | 3: AdjustAisToDecelMapReference, IncrementLoopCounters_MM | 2: AdjustAisToDecelMapReference, IncrementLoopCounters_MM |
| `$00C2` | `AISACCompensation` | Выученный шаг РХХ на кондиционер |  | 6: AisLoadStep_AcOff, AisLoadStep_AcOn, CalculateAisOpenThrottlePosition, CalculateDecelMapReference … | 2: IdleAirLearning_ClosedThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$00C3` | `AcSwitchDebounce` | Антидребезг запроса кондиционера |  | 4: DebounceAcAndPowerSteeringSwitches_SM | 3: DebounceAcAndPowerSteeringSwitches_SM |
| `$00C4` | `TimedCoilDelayCount` | События коленвала до перехода катушек на расчёт по таймеру после пуска |  | 1: ScheduleIgnitionCoils | 3: ScheduleIgnitionCoils |
| `$00C5` | `Timer_FuelCutMapDelay` | Время, которое MAP может быть выше предела отсечки |  | 2: Cutout_BeginOverboostTimerCountdown, Cutout_BeginOverboostTimerCountdownAgain | 4: Cutout_BeginOverboostTimerCountdown, Cutout_BeginOverboostTimerCountdownAgain |
| `$00C6` | `DeltaRpmSparkChange` | Изменение угла от уменьшения при рывке трансмиссии | ° = код со знаком / 2 | 2: CalculateAverageKnockVolts_SM, CrankMapRpmUpdate | 1: StoreKnockVoltsAvgCounter |
| `$00C7` | `AdaptiveRetardCounter` | Счётчик, повышающий адаптивное уменьшение угла при детонации |  | 2: CalculateKnockRetard_MM | 1: CalculateKnockRetard_MM |
| `$00C8` | `CalculatedSparkAdvance` | Угол опережения, который исполняется | ° = код со знаком / 2 | 3: CalculateSparkScatter, CrankInterrupt_FallingEdge | 1: CheckAndSetMinSparkAdvance |
| `$00C9` | `KnockRetardSum_AllCyls` | Уменьшение угла по детонации, общее на все цилиндры | ° = код со знаком / 2 | 8: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CalculateKnockRetard_MM, CrankInterrupt_FallingEdge | 2: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateKnockRetard_MM |
| `$00CA` | `KnockRetardLimit` | Наибольшее допустимое уменьшение угла | ° = код со знаком / 2 | 1: CrankInterrupt_FallingEdge | 1: CalculateKnockRetard_MM |
| `$00CB` | `KnockSensorThreshold` | Действующий порог детонации | В = код x 5/255 В | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | 1: CalculateKnockRetard_MM |
| `$00CC` | `Timer_O2MiddleDiagnostics` | Время O2 в средней зоне, для проверки неисправности |  | 2: VerifyOperationOfASDRelayAndO2Sensor_MM | 4: VerifyOperationOfASDRelayAndO2Sensor_MM |
| `$00CD` | `InjMaskCD` | Маска форсунок следующего события | флаги | 6: CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency | 4: CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency |
| `$00CE` | `InjMaskCE` | Маска форсунок без отключённых цилиндров | флаги | 6: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency | 10: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, PTELookupLatency |
| `$00CF` | `DRBOffsetStored_HB` | Запрос записи EEPROM: смещение от $B600 |  | 8: EepromWriteStep_MM, FactoryBreakInMode_MM, OdometerInitAndEmrCheck_MM | 12: CCD_HandleAlarm, CheckCamCrankAlignment_SM, DRB_ResetEMR, DRB_ResetLearnedValues … |
| `$00D0` | `DRBOffsetStored_LB` | Запрос записи EEPROM: значение |  | 3: EepromWriteStep_MM | 11: CCD_HandleAlarm, CheckCamCrankAlignment_SM, DRB_ResetEMR, DRB_ResetLearnedValues … |
| `$00D1` | `ATMOffset` | Номер теста исполнительного механизма, 0 = нет |  | 7: ActuatorTestMode_MM, ControlAIS_MM, ControlAirConditioning_MM, ControlAlternator … | 6: ATM_SerialOut, ActuatorTestMode_MM, ControlAsdRelay_MM, Isr_PAI_CamPhase … |
| `$00D2` | `DRBPointer1` | Сканер: выполняемая команда |  | 9: ATM_AllSolenoidsRelays, AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, CheckIfCheckEngineLightShouldBeOn_MM … | 32: AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, ClearErrorCodes, ControlAsdRelay_MM … |
| `$00D3` | `DRBPointer2` | Сканер: первый параметр |  | 23: AltSerialComsRoutine, CalculateTargetIdleSpeed_MM, ControlAsdRelay_MM, DRB_OverrideOutput … | 12: AltSerialComsRoutine, ControlAsdRelay_MM, DRBIISerialCommunications_MM, FlashFaultCodes_MM … |
| `$00D4` | `DRBPointer3` | Сканер: второй параметр или место в ответе |  | 11: DRB_OverrideOutput, DRB_ResetEMR, DRB_RunProgramBuffer, DRB_SendWordValue … | 5: DRBIISerialCommunications_MM, DRB_RunProgramBuffer, DRB_SendWordValue, SendConstValues |
| `$00D5` | `DRBSerialMode` | Режим последовательной линии и скорость | флаги | 13: AltSerialComsRoutine, ByteModeDownload_SM, CalculateTargetIdleSpeed_MM, ControlAsdRelay_MM … | 14: AltSerialComsRoutine, DRBIISerialCommunications_MM, DebugMode_EnterFastSerial, DownloadHandler_Start … |
| `$00D6` | `CCDFlags4` | Флаги сигнализации и CCD | флаги | 3: CCD_ToggleFlags | 5: CCD_HandleAlarm, CCD_ToggleFlags, CcdRx1_TheftAlarm |
| `$00D7` | `CCDFlags5` | Состояние сигнализации | флаги | 11: AisDriveRoutine, CCD_HandleAlarm, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency … | 10: AisDriveRoutine, CCD_HandleAlarm, CcdRx1_TheftAlarm, PrepareCCDDataForXmit_MM_2 |
| `$00D8` | `CCDFlags6` | Флаги приёма CCD | флаги | 5: CCD_HandleAlarm, CcdRx1_TheftAlarm | 3: CCD_HandleAlarm |
| `$00D9` | `PurgePhaseTimer` | Время текущей фазы: продувка или обучение по цилиндрам |  | 5: AdaptiveMemory_UpdateCellIfRequired, ControlPurgeSolenoid_MM, MonitorO2Response, O2_UsingFeedback | 6: AdaptiveCell_SelectNotIdle, ControlPurgeSolenoid_MM, DRB_ResetLearnedValues |
| `$00DA` | `CylTrim_Flags_1` | Коррекции цилиндров, выученные в текущей фазе | флаги | 11: AdaptiveCell_SelectNotIdle, ControlPurgeSolenoid_MM, DetermineIndividualInjectorTrims_MM, MonitorEvapPurgeFlow | 11: AdaptiveCell_SelectNotIdle, ControlPurgeSolenoid_MM, DRB_ResetLearnedValues, IncludeCylTrimWithAdaptiveCells |
| `$00DB` | `CylTrim_Flags_2` | Флаги коррекций по цилиндрам | флаги | 1: AdaptiveMemory_UpdateCellIfRequired | 2: AdaptiveMemory_UpdateCellIfRequired |
| `$00DC` | `CylinderCutCounters` | Рисунок отсечки: биты 0-3 пропускаемые события, биты 4-7 события с впрыском |  | 8: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency | 14: ControlEngineCutout_MM, CrankInterrupt_HandleCamSensorRisingEdgeA, Cutout_CheckRevLimitingValues, IncludeInjectorLatency |
| `$00DD` | `EGRVar2` | Флаги EGR | флаги | 1: MonitorEgrFlow | 2: EGR_CheckHiLoLimits, ExhGasRecirc_MM |
| `$00DE` | `MAPReferenceValueAIS` | MAP, которое РХХ удерживает при торможении двигателем | кПа = код x 0,410 | 4: AdjustAisToDecelMapReference, AisLoadStep_AcOff, IdleAirLearning_ClosedThrottle | 2: CalculateAisPosition1, CalculateDecelMapReference |
| `$00DF` | `AisMapFollowDelay` | Задержка до слежения РХХ за этим MAP |  | 1: AdjustAisToDecelMapReference | 2: AIS_Init00DF, AdjustAisToDecelMapReference |
| `$00E0` | `AisLoadFlagsRequested` | Запрошенные нагрузки холостого хода, см. engine_control.md | флаги | 60: AcRequest_BackToLowDemand, AcRequest_Off, AcRequest_Off4_Unused, AcRequest_OnHighDemand … | 16: AdjustAISPosition_A, AdjustAISPosition_B, AisPosition_ScaleAndStore, AisState12_ThrottleOpen … |
| `$00E1` | `AisLoadFlagsApplied` | Нагрузки, на которые РХХ уже сделал шаг | флаги | 51: AcRequest_BackToLowDemand, AcRequest_Off, AcRequest_Off4_Unused, AcRequest_OnHighDemand … | 21: AisPosition_ScaleAndStore, AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl … |
| `$00E2` | `TempA` | Рабочий байт |  | 4: CalculatePartThrottleEnrichmentAndLatency_MM | 2: CalculatePartThrottleEnrichmentAndLatency_MM |
| `$00E3` | `BitFlagsE3` | Флаги продувки | флаги | 8: CalculateSumOfAllFuelModifiers_MM, ControlPurgeSolenoid_MM | 14: ControlPurgeSolenoid_MM, IncludeCylTrimWithAdaptiveCells |
| `$00E4` | `PurgeDuty` | Действующая скважность продувки |  | 2: ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow | 1: ControlPurgeSolenoid_MM |
| `$00E5` | `BitFlagsE5` | Флаги монитора пропусков | флаги | 9: CrankMapRpmUpdate, MonitorMisfire, ResetAverageValues_MM | 13: CheckThrottle_VehicleSpeedStillAboveDecelIdle, CrankMapRpmUpdate, MonitorMisfire, ResetAverageValues_MM … |
| `$00E6` | `MisfireCylBits` | Цилиндры с пропусками в этом блоке | флаги | 3: CrankMapRpmUpdate, MonitorMisfire | 5: CrankMapRpmUpdate, MonitorMisfire |
| `$00E7` | `MisfireCylConfirmed` | Цилиндры с подтверждёнными пропусками | флаги | 6: MonitorMisfire, ObdMisfireSelectCode, ObdProcessMonitorResult | 4: MonitorMisfire, ObdMisfireSelectCode, ObdProcessMonitorResult |
| `$00E8` | `BatteryTemp` | Температура батареи | °C = код - 128 | 4: DetermineTargetBatteryVoltage_MM, UpdateBatteryAndAmbientTemp_SM | 2: StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM |
| `$00E9` | `AcMinOffTimer` | Наименьшее время, пока муфта кондиционера выключена |  | 2: AcState2_MinimumOffTime | 2: AcState1_ClutchOff, AcState2_MinimumOffTime |
| `$00EA` | `LinkRequestFlags` | Запросы обмена со вспомогательной микросхемой | флаги | 16: AisDriveRoutine, CCDBusComs, Isr_TOC1_Periodic, LinkRegisterUpdate … | 9: AisDriveRoutine, CCDBusComs, LinkRegisterUpdate, LinkSendFrameC … |
| `$00EB` | `LinkStatusFlags` | Состояние обмена со вспомогательной микросхемой | флаги | 9: AisDriveRoutine, CCDBusComs, CheckCompanionChip_Unused, Isr_TOC1_Periodic … | 8: AisDriveRoutine, CCDBusComs, CheckCompanionChip_Unused, LinkRegisterUpdate … |
| `$00EC` | `LinkReg48Data` | Байт данных, отправляемый с регистром $48 | флаги | 1: LinkRegisterUpdate | 2: CheckIfCheckEngineLightShouldBeOn_B_MM |
| `$00ED` | `SwitchInputs` | Входы выключателей из вспомогательной микросхемы | флаги | 15: CCD_SwitchState, CalculateTargetIdleSpeed_MM, CheckThrottle_VehicleSpeedStillAboveDecelIdle, CruiseSwitch_NoButton … | 3: LinkRegisterUpdate, StoreMAPVoltsAndCalcMAPValue |
| `$00EE` | `OutputBits2` | Байт выходов 1 для вспомогательной микросхемы | флаги | 11: ActuatorTestMode_MM, CCD_SwitchState, CheckErrorMaskingAndSetCodes_MM, ControlPurgeSolenoid_MM … | 30: ATM_AllSolenoidsRelays, ATM_TccSolenoid, CheckBatVoltsFlag, CheckIfCheckEngineLightShouldBeOn_B_MM … |
| `$00EF` | `OutputBits2Lo` | Байт выходов 2 для вспомогательной микросхемы | флаги | 4: ATM_FanRelaysAB, CruiseSwitch_NoButton, LinkRegisterUpdate | 6: ATM_FanRelaysAB, CruiseErrorToDuty, FanRelays_A, FanRelays_AB |
| `$00F0` | `LinkInputWordHi` | Обратная связь выходов из вспомогательной микросхемы, старший байт | флаги | 4: CheckLinkReply_HighByte, KeyOffO2HeaterTest, O2LoadTestSample | 1: LinkRegisterUpdate |
| `$00F1` | `LinkInputWordLo` | То же, младший байт | флаги | 1: CheckLinkReply_LowByte | 1: LinkRegisterUpdate |
| `$00F2` | `LinkInitStep` | Шаг запуска вспомогательной микросхемы |  | 2: Isr_TOC1_Periodic, LinkSendInitFrame | 3: Isr_TOC1_Periodic, LinkError, LinkSendInitFrame |
| `$00F3` | `CamCrankBalance` | Счётчик верных и неверных фаз распредвала, флаги в старших битах |  | 8: CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent … | 12: CheckCamCrankAlignment_SM, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent, StoreMAPVoltsAndCalcMAPValue |
| `$00F4` | `Temp0` | Рабочий байт главного цикла |  | 122: AdaptiveCell_SelectNotIdle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CCD_EEPromData … | 128: AdaptiveCell_SelectNotIdle, AdaptiveMemory_DetermineWhichCellApplies_MM, AdaptiveMemory_UpdateCellIfRequired, CCD_EEPromData … |
| `$00F5` | `Temp1` | Рабочий байт |  | 67: CaculateChecksum, CalculateDecelMapReference, CalculateInjectorPulsewidthForStarting_MM, CalculatePartThrottleEnrichmentAndLatency_MM … | 69: CaculateChecksum, CalculateDecelMapReference, CalculateInjectorPulsewidthForStarting_MM, CalculatePartThrottleEnrichmentAndLatency_MM … |
| `$00F6` | `Temp2` | Рабочий байт |  | 26: CheckConditionsForDeltaRPMRetard, ControlPurgeSolenoid_MM, CruiseErrorToDuty, CruiseScaleSaturate … | 22: CalculatePartThrottleTransientFuel, CalculatePurgeFlowFactors, CheckConditionsForDeltaRPMRetard, CruiseErrorToDuty … |
| `$00F7` | `Temp3` | Рабочий байт |  | 19: CheckConditionsForDeltaRPMRetard, CruiseErrorToDuty, CruiseScaleSaturate, KeyOffO2HeaterTest … | 17: CalculatePartThrottleTransientFuel, CheckConditionsForDeltaRPMRetard, CruiseScaleSaturate, O2LoadTestSample … |
| `$00F8` | `Temp4` | Рабочий байт |  | 26: AisLoadStep_AcOff, AisLoadStep_AcOn, AisLoadStep_GearOff, AisLoadStep_GearOn … | 22: AisLoadStep_AcOff, AisLoadStep_AcOn, AisLoadStep_GearOff, AisLoadStep_GearOn … |
| `$00F9` | `Temp5` | Рабочий байт |  | 39: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge … | 24: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CalculateSparkScatter, CrankFuel_ToCommonEnd … |
| `$00FA` | `Temp6` | Рабочий байт |  | 33: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge … | 17: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateInjectorPulsewidthForEngineRunning, CrankFuel_ToCommonEnd, CrankInterrupt_FallingEdge … |
| `$00FB` | `CrankEdgeTime_HB` | Время обрабатываемого фронта коленвала; также рабочее слово прерываний |  | 38: CrankFuel_ToCommonEnd, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | 17: CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, DetermineNumberOfOverflowsBetweenSpeedoPulses_MM … |
| `$00FC` |  | Младший байт `CrankEdgeTime_HB` |  | 32: CrankFuel_ToCommonEnd, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA … | 12: CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, IncludeInjectorLatency … |
| `$00FD` | `InjCylinderMask` | Цилиндры для впрыска в этом событии | флаги | 21: CCDBusComs, CrankInterrupt_FallingEdge, IncludeInjectorLatency, LinkSendFrameC … | 19: CCDBusComs, CrankInterrupt_FallingEdge, IncludeInjectorLatency, LinkSendFrameC … |
| `$00FE` | `IsrTemp_LB` | Рабочий байт прерываний |  | 1: LinkSendInitFrame | 2: LinkSendInitFrame |
| `$00FF` | `BitFlagsFF` | Флаги монитора отклика O2 и SPI | флаги | 8: MonitorO2Response | 11: MonitorO2Response, StoreMAPVoltsAndCalcMAPValue |

## Внутреннее ОЗУ выше прямой страницы ($0100-$03FF)

| Адрес | Имя | Смысл | Шкала | Читают | Пишут |
|---|---|---|---|---|---|
| `$0100` | `ObdMonitorsComplete` | Незавершённые мониторы OBD-II, порядок PID $01 | флаги | 1: ObdPid01_MonitorStatus | 2: EraseErrorCodes, ResetInterrupt |
| `$0101` | `CamAlignConfirmCount` | Верные измерения угла распредвала до запоминания |  | 2: CheckCamCrankAlignment_SM, StoreMAPVoltsAndCalcMAPValue | 5: CheckCamCrankAlignment_SM, ResetInterrupt, StoreMAPVoltsAndCalcMAPValue |
| `$0102` | `HeaterStartVolts_Up` | Передний O2: напряжение в начале проверки подогрева | В = код x 5/255 В | 2: KeyOffO2HeaterTest | 2: KeyOffO2HeaterTest |
| `$0103` | `HeaterStartVolts_Down` | Задний O2: то же | В = код x 5/255 В | 2: KeyOffO2HeaterTest | 2: KeyOffO2HeaterTest |
| `$0104` | `HeaterFallCount_Up` | Передний подогрев: измерения с ожидаемым падением |  | 2: KeyOffO2HeaterTest | 2: KeyOffO2HeaterTest |
| `$0105` | `HeaterFallCount_Down` | Задний подогрев: то же |  | 2: KeyOffO2HeaterTest | 2: KeyOffO2HeaterTest |
| `$0106` | `HeaterPrevVolts_Up` | Передний O2: предыдущее измерение | В = код x 5/255 В | 1: KeyOffO2HeaterTest | 2: KeyOffO2HeaterTest |
| `$0107` | `HeaterPrevVolts_Down` | Задний O2: предыдущее измерение | В = код x 5/255 В | 1: KeyOffO2HeaterTest | 2: KeyOffO2HeaterTest |
| `$0108` | `HeaterMeasureCount` | Число измерений в проверке подогрева |  | 2: KeyOffO2HeaterTest | 2: KeyOffO2HeaterTest |
| `$0109` | `HeaterTestState` | Состояние проверки подогрева O2 после выключения | флаги | 9: KeyOffO2HeaterTest | 8: KeyOffO2HeaterTest |
| `$010A` | `HeaterTestTimer_HB` | Время проверки подогрева O2 |  | 1: KeyOffO2HeaterTest | 1: KeyOffO2HeaterTest |
| `$010B` |  | Младший байт `HeaterTestTimer_HB` |  | 1: KeyOffO2HeaterTest | 1: KeyOffO2HeaterTest |
| `$010C` | `HeaterTestBatteryVolts` | Напряжение батареи во время проверки подогрева O2 | В = код / 16, приближённо | 1: KeyOffO2HeaterTest | 1: O2LoadTestSample |
| `$010D` | `ObdDtcCount` | Число сохранённых ошибок по выбросам |  | 4: IsoFinishResponse, IsoValidateRequest, ObdPid01_MonitorStatus, ThrowNonCriticalError | 2: EraseErrorCodes, ThrowNonCriticalError |
| `$010E` | `ObdMonStatus_O2Response` | Запись монитора: отклик датчика O2 | флаги | 2: ControlPurgeSolenoid_MM, EraseErrorCodes | 1: EraseErrorCodes |
| `$010F` | `CatFailCounts` | Катализатор: неудачные проверки |  | 7: MonitorCatalyst | 6: EraseErrorCodes, MonitorCatalyst |
| `$0110` | `CatPassTrips` | Катализатор: удачные поездки |  | 3: MonitorCatalyst | 5: EraseErrorCodes, MonitorCatalyst |
| `$0111` | `ObdMonStatus_Catalyst` | Запись монитора: катализатор | флаги | 1: EraseErrorCodes | 1: EraseErrorCodes |
| `$0112` | `ObdMonStatus_SecondaryAir` | Запись монитора: вторичный воздух | флаги | 13: AdaptiveMemory_UpdateCellIfRequired, ControlPurgeSolenoid_MM, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, EraseErrorCodes … | 5: EraseErrorCodes, MonitorSecondaryAir, SecAirTest14_Pass, SecAirTest8_SetTrim … |
| `$0113` | `ObdMonStatus_O2HeaterUp` | Запись монитора: подогрев переднего O2 | флаги | 2: EraseErrorCodes, LinkRegisterUpdate | 1: EraseErrorCodes |
| `$0114` | `ObdMonStatus_O2HeaterDown` | Запись монитора: подогрев заднего O2 | флаги | 2: EraseErrorCodes, LinkRegisterUpdate | 1: EraseErrorCodes |
| `$0115` | `ObdMonStatus_Egr` | Запись монитора: EGR | флаги | 9: EGR_CheckHiLoLimits, EGR_ResetEGRVars, EgrMon_Accumulate, EgrMon_FailedPass … | 5: EGR_CheckHiLoLimits, EGR_ResetEGRVars, EgrMon_Accumulate, EgrMon_FailedPass … |
| `$0116` | `ObdMonStatus_EvapPurge` | Запись монитора: продувка | флаги | 7: CalculateAisOpenThrottlePosition, EraseErrorCodes, EvapMon_Abort, IdleAirLearning_ClosedThrottle … | 3: EraseErrorCodes, EvapMon_Abort, MonitorEvapPurgeFlow |
| `$0117` | `ObdMonStatus_FuelRich` | Запись монитора: топливная система, богато | флаги | 13: ControlPurgeSolenoid_MM, EraseErrorCodes, MonitorFuelSystemRich, O2_UsingFeedback | 8: EraseErrorCodes, MonitorFuelSystemRich |
| `$0118` | `ObdMonStatus_FuelLean` | Запись монитора: топливная система, бедно | флаги | 7: EraseErrorCodes, FuelSysLean_FailedPass, MonitorFuelSystemLean | 5: EraseErrorCodes, FuelSysLean_FailedPass, MonitorFuelSystemLean |
| `$0119` | `ObdMonStatus_Misfire` | Запись монитора: пропуски зажигания | флаги | 6: EraseErrorCodes, MonitorMisfire, StoreMAPVoltsAndCalcMAPValue | 4: EraseErrorCodes, MonitorMisfire |
| `$011A` | `ObdStatusFlags` | Состояние OBD-II: бит 7 лампа горит, бит 3 лампа мигает, бит 0 монитор работает | флаги | 12: EgrMon_FailedPass, FuelSysLean_FailedPass, MonitorEgrFlow, MonitorEvapPurgeFlow … | 2: EraseErrorCodes, MonitorMisfire |
| `$011B` | `ObdGoodTripCount` | Удачные поездки после последней ошибки |  | 4: ObdCountGoodTrip, ObdMisfireMilLogic, ObdProcessMonitorResult, ObdTripEndLogic | 3: EraseErrorCodes, ObdClearGoodTrips, ObdCountGoodTrip |
| `$011C` | `LastEmissionFault` | Последняя ошибка по выбросам |  | 3: ObdCountGoodTrip, ObdTripEndLogic | 3: EraseErrorCodes, ObdProcessMonitorResult, ThrowNonCriticalError |
| `$011D` | `FreezeFrame_Priority` | Приоритет сохранённого стоп-кадра |  | 3: CaptureFreezeFrame, ObdFfPid02_StoredCode, ObdTripEndLogic | 3: CaptureFreezeFrame, EraseErorrCodes, EraseErrorCodes |
| `$011E` | `FreezeFrame_Fault` | Стоп-кадр: ошибка |  | 0 | 0 |
| `$011F` | `FreezeFrame_FuelStatus` | Стоп-кадр: состояние топливной системы |  | 1: ObdFfPid03_FuelSystem | 0 |
| `$0120` | `FreezeFrame_Load` | Стоп-кадр: нагрузка | % = код / 256 | 1: ObdFfPid04_Load | 0 |
| `$0121` | `FreezeFrame_Coolant` | Стоп-кадр: температура ОЖ | °C = код - 128 | 1: ObdFfPid05_Coolant | 0 |
| `$0122` | `FreezeFrame_ShortTrim` | Стоп-кадр: кратковременная коррекция | % = код со знаком / 512 | 1: ObdFfPid06_ShortTermTrim | 0 |
| `$0123` | `FreezeFrame_LongTrim` | Стоп-кадр: долговременная коррекция | % = код со знаком / 512 | 1: ObdFfPid07_LongTermTrim | 0 |
| `$0124` | `FreezeFrame_Map` | Стоп-кадр: MAP | кПа = код x 0,410 | 1: ObdFfPid0B_Map | 0 |
| `$0125` | `FreezeFrame_Rpm` | Стоп-кадр: обороты | об/мин = код x 32 | 1: ObdFfPid0C_Rpm | 0 |
| `$0126` | `FreezeFrame_Speed` | Стоп-кадр: скорость | км/ч = код x 4 мили/ч | 1: ObdFfPid0D_Speed | 0 |
| `$0127` | `ObdO2Test2Result` | Результат второй проверки отклика O2, режим OBD-II $05 |  | 5: IsoFinishResponse, MonitorO2Response, StoreMAPVoltsAndCalcMAPValue | 7: EraseErrorCodes, MonitorO2Response, StoreMAPVoltsAndCalcMAPValue |
| `$0128` | `ObdO2Test1Result` | Результат проверки отклика O2, режим OBD-II $05 |  | 5: IsoFinishResponse, MonitorO2Response, StoreMAPVoltsAndCalcMAPValue | 7: EraseErrorCodes, MonitorO2Response, StoreMAPVoltsAndCalcMAPValue |
| `$0129` | `MisfireCondRpm` | Пропуски: обороты при появлении ошибки | об/мин = код x 32 | 0 | 0 |
| `$012A` | `MisfireCondMap` | Пропуски: MAP при появлении ошибки | кПа = код x 0,410 | 0 | 0 |
| `$012B` | `MisfireCondFlags` | Пропуски: состояние сохранённых условий | флаги | 8: CrankMapRpmUpdate, MonitorMisfire, ObdMisfireMilLogic | 2: MonitorMisfire |
| `$012C` | `MisfireCondCount` | Пропуски: осталось поездок до снятия |  | 3: MonitorMisfire | 4: MonitorMisfire |
| `$012D` | `FuelSysCondRpm` | Топливная система: обороты при появлении ошибки | об/мин = код x 32 | 0 | 0 |
| `$012E` | `FuelSysCondMap` | Топливная система: MAP при появлении ошибки | кПа = код x 0,410 | 0 | 0 |
| `$012F` | `FuelSysCondFlags` | Топливная система: состояние сохранённых условий | флаги | 1: ObdMisfireMilLogic | 0 |
| `$0130` | `FuelSysCondCount` | Топливная система: осталось поездок до снятия |  | 0 | 4: FuelSysLean_FailedPass, MonitorFuelSystemRich |
| `$0131` | `RpmScaleA` | Выученная поправка полуоборота A для оборотов (монитор пропусков) |  | 7: CrankMapRpmUpdate, ResetAverageValues_MM, ResetInterrupt | 5: ResetAverageValues_MM, ResetInterrupt |
| `$0132` | `RpmScaleA_LB` | Младший байт `RpmScaleA` |  | 5: CrankMapRpmUpdate, ResetAverageValues_MM | 5: ResetAverageValues_MM, ResetInterrupt |
| `$0133` | `RpmScaleB` | Выученная поправка полуоборота B |  | 3: CrankMapRpmUpdate, ResetAverageValues_MM | 3: ResetAverageValues_MM, ResetInterrupt |
| `$0134` | `RpmScaleB_LB` | Младший байт `RpmScaleB` |  | 3: CrankMapRpmUpdate, ResetAverageValues_MM | 3: ResetAverageValues_MM, ResetInterrupt |
| `$0135` | `FaultBitmap` | По биту на каждую сохранённую ошибку, 20 байт | флаги | 0 | 0 |
| `$0149` | `SecAirFaultPasses` | Вторичный воздух: неудачные проверки |  | 1: SecAirTest14_Pass | 4: EraseErrorCodes, SecAirTest14_Pass |
| `$014A` | `CoolantTempCopy1` | Температура ОЖ в конце работы, для следующего пуска | °C = код - 128 | 2: StoreMAPVoltsAndCalcMAPValue | 1: CalculateInjectorPulsewidthForStarting_MM |
| `$014B` | `RoughRoadRpmFiltered_HB` | Сглаженная неравномерность оборотов (плохая дорога) |  | 5: CrankMapRpmUpdate, ResetAverageValues_MM | 1: ResetAverageValues_MM |
| `$014C` | `RoughRoadRpmFiltered_LB` | Младший байт `RoughRoadRpmFiltered_HB` |  | 4: CrankMapRpmUpdate, ResetAverageValues_MM | 1: ResetAverageValues_MM |
| `$014D` | `LowFuelState` | Бит 2: бак был почти пуст; биты 0-1: путь после заправки, единица 65536 импульсов скорости | флаги | 1: Interrupt_SpeedometerSignal | 1: Interrupt_SpeedometerSignal |
| `$014E` | `CrankActivityTimer` | Обратный отсчёт после события коленвала; при 0 реле ASD выключается |  | 2: ControlAsdRelay_MM, IncrementLoopCounters_MM | 3: IncrementLoopCounters_MM, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent |
| `$014F` | `MinimumTimerCountBeforeMainloopCanContinue` | Время таймера, когда начнётся следующий проход главного цикла |  | 2: MainProgramLoop | 1: SetupMainLoopCounter |
| `$0150` | `SubLoopRequests` | Запрошенные подциклы, бит 0 = A ... бит 7 = H | флаги | 3: IncrementLoopCounters_MM, MainProgramLoop | 2: IncrementLoopCounters_MM, MainProgramLoop |
| `$0151` | `CcdTxHeader` | Передача CCD: заголовок для вспомогательной микросхемы |  | 1: CCDBusComs | 13: CCD_Baro, CCD_BatVolts, CCD_Blank, CCD_ConfigConst1 … |
| `$0152` | `CcdTxId` | Передача CCD: ID сообщения |  | 1: CCDBusComs | 13: CCD_Baro, CCD_BatVolts, CCD_Blank, CCD_ConfigConst1 … |
| `$0153` | `CcdTxData1` | Передача CCD: байт данных 1 |  | 1: CCDBusComs | 3: LinkSendInitFrame, PrepareCCDDataForXmit_MM_1 |
| `$0154` | `CcdTxData2` | Передача CCD: байт данных 2 |  | 1: CCDBusComs | 3: LinkSendInitFrame, PrepareCCDDataForXmit_MM_1 |
| `$0156` | `CcdRxId` | Приём CCD: ID сообщения |  | 2: CCDBusComs, PrepareCCDDataForXmit_MM_2 | 1: CCDBusComs |
| `$0157` | `CcdRxData1` | Приём CCD: байт данных 1 |  | 3: CCDBusComs, CcdRx4_TcmLoad, CcdRx8_TcmGear | 1: CCDBusComs |
| `$0158` | `CcdRxData2` | Приём CCD: байт данных 2 |  | 2: CCDBusComs, CcdRx4_TcmLoad | 1: CCDBusComs |
| `$0159` | `LinkRegAddress` | Кадр регистра для вспомогательной микросхемы: адрес |  | 2: LinkRegisterUpdate, LinkSendRegisterFrame | 3: LinkRegisterUpdate |
| `$015A` | `LinkRegDataOutHi` | То же: байт данных 1 |  | 1: LinkSendRegisterFrame | 1: LinkRegisterUpdate |
| `$015B` | `LinkRegDataOutLo` | То же: байт данных 2 |  | 1: LinkSendRegisterFrame | 1: LinkRegisterUpdate |
| `$015C` | `LinkRegLastAddress` | Адрес прошлого кадра, к нему относится ответ |  | 1: LinkRegisterUpdate | 1: LinkRegisterUpdate |
| `$015D` | `LinkRegDataInHi` | Ответ: байт данных 1 |  | 3: LinkRegisterUpdate, LinkSendRegisterFrame | 1: LinkSendRegisterFrame |
| `$015E` | `LinkRegDataInLo` | Ответ: байт данных 2 |  | 2: LinkRegisterUpdate, LinkSendRegisterFrame | 1: LinkSendRegisterFrame |
| `$015F` | `LinkFrameCHeader` | Третий вид кадра: заголовок |  | 2: Isr_TOC1_Periodic, LinkSendFrameC | 2: LinkError, LinkSendInitFrame |
| `$0160` | `LinkFrameCData1` | Третий вид кадра: байт данных 1 |  | 1: LinkSendFrameC | 1: LinkSendInitFrame |
| `$0161` | `LinkFrameCData2` | Третий вид кадра: байт данных 2 |  | 1: LinkSendFrameC | 1: LinkSendInitFrame |
| `$0162` | `LinkInitReplyStep` | Шаг ответов при запуске вспомогательной микросхемы |  | 1: Isr_TOC1_Periodic | 1: LinkSendInitFrame |
| `$0163` | `LinkFrameCReply1` | Третий вид кадра: байт ответа 1 |  | 1: LinkSendFrameC | 1: LinkSendFrameC |
| `$0164` | `LinkFrameCReply2` | Третий вид кадра: байт ответа 2 |  | 1: LinkSendFrameC | 1: LinkSendFrameC |
| `$0165` | `LinkCommandByte` | Байт команды для вспомогательной микросхемы |  | 5: AisDriveRoutine, CCDBusComs, LinkSendFrameC, LinkSendRegisterFrame | 1: AisDriveRoutine |
| `$0166` | `LinkReplyHeader` | Первый байт её ответа |  | 8: AisDriveRoutine, CCDBusComs, LinkSendFrameC, LinkSendRegisterFrame | 4: AisDriveRoutine, CCDBusComs, LinkSendFrameC, LinkSendRegisterFrame |
| `$0167` | `LinkRetryCount` | Осталось попыток до сброса обмена |  | 1: LinkError | 2: LinkError, Load05Into0167_SM |
| `$0168` | `DownloadCount_HB` | Загрузка программы: осталось байт |  | 1: ExternalFlashWriteByte | 2: ExternalFlashWriteByte |
| `$0169` | `DownloadCount_LB` | Младший байт `DownloadCount_HB` |  | 1: ExternalFlashWriteByte | 2: ExternalFlashWriteByte |
| `$016A` | `DownloadAddress_HB` | Загрузка программы: адрес |  | 5: DownloadHandler_Start, Download_CheckAddress, ExternalFlashWriteByte | 3: DownloadHandler_Start, ExternalFlashWriteByte |
| `$016B` | `DownloadAddress_LB` | Младший байт `DownloadAddress_HB` |  | 5: DownloadHandler_Start, Download_CheckAddress, ExternalFlashWriteByte | 3: DownloadHandler_Start, ExternalFlashWriteByte |
| `$016C` | `LastCoolantTempVolts` | Напряжение датчика температуры ОЖ | В = код x 5/255 В | 3: CheckAndFilterCoolantTempSensor_SM, UseDefaultCoolantTempLimpIn_MM | 2: A2DAndStoreCoolantAndChargeTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$016D` | `LastChargeTempVolts` | Напряжение датчика температуры воздуха | В = код x 5/255 В | 4: CheckAndFilterChargeTempSensor_SM, StoreMAPVoltsAndCalcMAPValue, UseDefaultChargeTempLimpIn_MM | 2: A2DAndStoreCoolantAndChargeTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$016E` | `AnalogMux01_AN4` | Вход AN4 при выборе 01, не используется | В = код x 5/255 В | 0 | 2: A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$016F` | `DownstreamO2Volts` | Напряжение заднего датчика O2 | В = код x 5/255 В | 12: ObdPid15_O2Sensor2, SCI_DSO2SensorVolts, SecAirTest10_WaitRich, SecAirTest12_HoldRich … | 2: A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0170` | `FuelLevelVolts` | Напряжение датчика уровня топлива: высокое = бак пуст, в 5013113 наоборот | В = код x 5/255 В | 6: CheckFuelLevelVoltsHigh_SM, CheckFuelLevelVoltsLow_SM, FilterFuelLevel_SM | 2: A2DAndStoreAmbientTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0171` | `AmbientAirTempVolts` | Напряжение датчика наружной температуры | В = код x 5/255 В | 5: StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM | 2: A2DAndStoreAmbientTempVolts_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0172` | `AnalogMux11_AN4` | Вход AN4 при выборе 11 | В = код x 5/255 В | 0 | 1: CheckAndFilterAmbientTempSensor_SM |
| `$0173` | `BatteryTempVolts` | Напряжение датчика температуры батареи | В = код x 5/255 В | 3: StoreMAPVoltsAndCalcMAPValue, UpdateBatteryAndAmbientTemp_SM | 1: CheckAndFilterAmbientTempSensor_SM |
| `$0174` | `LastTpsVolts` | Последнее измерение ДПДЗ | В = код x 5/255 В | 4: CheckThrottleRoutine_MM, FurtherMAPAndBaroDiagnostics2_SM, ObdPid11_Throttle | 2: A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0175` | `CruiseControlSwitchStateAnalog` | Напряжение линии кнопок круиза | В = код x 5/255 В | 2: CCD_SwitchState, ControlCruiseServo0_MM | 2: A2DAndStoreTPS_and_CruiseVolts_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0176` | `LinkReg58Data` | Клапан продувки: время «выключено», регистр $58 |  | 1: LinkRegisterUpdate | 4: ControlPurgeSolenoid_MM |
| `$0177` | `LinkReg58DataLo` | Клапан продувки: время «включено», регистр $58 |  | 1: LinkRegisterUpdate | 4: ControlPurgeSolenoid_MM |
| `$0178` | `EgrMonSampleCount` | Монитор EGR: число измерений |  | 3: EgrMon_Accumulate, MonitorEgrFlow | 4: EGR_CheckHiLoLimits, EgrMon_Accumulate, EgrMon_FailedPass, MonitorEgrFlow |
| `$0179` | `EgrMonSampleCount_LB` | Младший байт `EgrMonSampleCount` |  | 3: EgrMon_Accumulate, MonitorEgrFlow | 4: EGR_CheckHiLoLimits, EgrMon_Accumulate, EgrMon_FailedPass, MonitorEgrFlow |
| `$017A` | `EGR_Temp_1` | Монитор EGR: средняя коррекция при обычной работе EGR |  | 4: EGR_ResetEGRVars, EgrMon_Accumulate, MonitorEgrFlow | 2: EGR_CheckHiLoLimits, MonitorEgrFlow |
| `$017B` | `EGR_Temp_2` | Монитор EGR: средняя коррекция при переключённой EGR |  | 2: EgrMon_Accumulate | 2: EGR_ResetEGRVars, EgrMon_Accumulate |
| `$017C` | `CcdTxSlot` | Место в расписании передачи CCD, 0-127 |  | 1: PrepareCCDDataForXmit_MM_1 | 1: PrepareCCDDataForXmit_MM_1 |
| `$017D` | `BaroReadMapValue` | MAP при измерении барометра после включения | кПа = код x 0,410 | 0 | 1: HandleBaroReadRequirement_MM |
| `$017E` | `MapNoChangeCount` | События коленвала без изменения MAP |  | 3: ScheduleIgnitionCoils | 2: ScheduleIgnitionCoils |
| `$017F` | `TpsRiseNow` | Рост напряжения ДПДЗ над сглаженным значением | В = код x 5/255 В | 1: ClearO2SensorFeedbackCounterSigned_MM | 1: TransFuel_IncludeTPSTransients |
| `$0180` | `BatVoltsDiagCounter` | Время пониженного напряжения батареи, для ошибки |  | 1: BatteryVoltage_LowChargeTest | 2: BatteryVoltage_LowChargeTest |
| `$0181` | `AlternatorPrevBatteryReading` | Измерение батареи на прошлом шаге управления возбуждением | В = код / 16, приближённо | 1: ControlAlternator | 2: ControlAlternator |
| `$0182` | `AlternatorOnCount` | Такты с включённым возбуждением, из 128 |  | 1: TurnAlternatorOff | 2: TurnAlternatorOff, TurnAlternatorOn |
| `$0183` | `AlternatorDutyFiltered` | Скважность возбуждения генератора |  | 7: CalculateTargetIdleSpeed_MM, MonitorEvapPurgeFlow, StoreVariableRevLimit, TurnAlternatorOff | 1: TurnAlternatorOff |
| `$0185` | `TransientLeanoutFactor_Map` | Множитель обеднения по падению MAP |  | 5: CrankMapRpmUpdate, SecAirTest_CheckFuelSteady, TransFuel_CalculateDecreasingMAPTransientFuel, TransFuel_StoreLeanOutFactor | 2: CalculatePartThrottleTransientFuel, TransFuel_CalculateDecreasingMAPTransientFuel |
| `$0186` | `TransientLeanoutFactor_Tps` | Множитель обеднения по закрытию дросселя |  | 3: CrankMapRpmUpdate, SecAirTest_CheckFuelSteady, TransFuel_CalculateDecreasingTPSTransientFuel | 2: TransFuel_IncludeTPSTransients, TransFuel_StoreLeanOutFactor |
| `$0187` | `FuelSysMonFlags` | Флаги монитора топливной системы | флаги | 8: FuelSysLean_FailedPass, MonitorFuelSystemLean, MonitorFuelSystemRich | 6: FuelSysLean_FailedPass, MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$0188` | `FuelSysTrimSum` | Монитор топливной системы: сумма коррекций |  | 3: MonitorFuelSystemLean, MonitorFuelSystemRich | 3: MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$0189` | `FuelSysTrimSum_LB` | Младший байт `FuelSysTrimSum` |  | 3: MonitorFuelSystemLean, MonitorFuelSystemRich | 3: MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$018A` | `FuelSysLeanCount` | Монитор топливной системы: результаты «бедно» |  | 1: MonitorFuelSystemLean | 2: FuelSysLean_FailedPass, MonitorFuelSystemLean |
| `$018B` | `FuelSysRichCount` | Монитор топливной системы: результаты «богато» |  | 3: MonitorFuelSystemRich | 4: MonitorFuelSystemRich |
| `$018C` | `SparkScatter` | Изменение угла, чередующееся между событиями (разброс) | ° = код со знаком / 2 | 0 | 2: CalculateSparkScatter |
| `$018D` | `O2SwitchAdvance` | Изменение угла холостого хода по обратной связи O2 | ° = код со знаком / 2 | 0 | 2: CalculateIdleAdvance, SparkAdvance_BadO2 |
| `$018E` | `AdvanceTemporary` | Угол опережения до уменьшения по детонации | ° = код со знаком / 2 | 7: CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, Interrupt_DwellTimerA, Interrupt_DwellTimerB … | 1: ScheduleIgnitionCoils |
| `$018F` | `CoilDwellTime_A` | Время накопления катушки A |  | 5: CrankInterrupt_HandleCamSensorRisingEdgeA, CrankInterrupt_HandleCamSensorRisingEdgeB, Interrupt_DwellTimerB, ScheduleIgnitionCoils | 1: StoreMAPVoltsAndCalcMAPValue |
| `$0190` | `CoilDwellTime_B` | Время накопления катушки B |  | 5: CrankFuel_ToCommonEnd, CrankInterrupt_HandleCamSensorRisingEdgeA, Interrupt_DwellTimerA, ScheduleIgnitionCoils | 1: StoreMAPVoltsAndCalcMAPValue |
| `$0191` | `TpsFilteredForRetard1_HB` | Сглаженное напряжение ДПДЗ, медленное, для уменьшения угла при рывке |  | 5: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, CheckForOtherRetardFactors | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0192` | `TpsFilteredForRetard1_LB` | Младший байт `TpsFilteredForRetard1_HB` |  | 2: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0193` | `TpsFilteredForRetard2_HB` | Сглаженное напряжение ДПДЗ, второй фильтр |  | 5: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CalculateAverageKnockVolts_SM, CheckForTPSRetard_NoAR | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0194` |  | Младший байт `TpsFilteredForRetard2_HB` |  | 2: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT | 1: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT |
| `$0195` | `MaxAdvanceLookup` | Наибольший угол опережения при полной нагрузке | ° = код со знаком / 2 | 1: LookupNormalAdvance | 2: LookupNormalAdvance |
| `$0196` | `AdaptiveRetardValue_A` | Действующее адаптивное уменьшение угла | ° = код со знаком / 2 | 1: CalculateInjectorPulsewidthForEngineRunning | 1: LookupNormalAdvance |
| `$0197` | `Counter_DeltaEngineRPM_1` | Проходы с закрытым дросселем до уменьшения угла при рывке |  | 2: IncrementDeltaRPMCounter_SM, SparkAdvance_BadO2 | 2: CheckConditionsForDeltaRPMRetard, IncrementDeltaRPMCounter_SM |
| `$0198` | `DeltaRpmRetardHeld` | Удерживаемое уменьшение угла при рывке трансмиссии | ° = код со знаком / 2 | 2: CheckConditionsForDeltaRPMRetard | 3: CheckConditionsForDeltaRPMRetard, SparkAdvance_BadO2 |
| `$0199` | `DeltaRpmRetardTime` | Время текущей фазы уменьшения угла при рывке |  | 2: CheckConditionsForDeltaRPMRetard | 4: CheckConditionsForDeltaRPMRetard |
| `$019A` | `O2DiagCounter` | Время высокого или низкого сигнала O2, для проверки |  | 2: VerifyOperationOfASDRelayAndO2Sensor_MM | 5: VerifyOperationOfASDRelayAndO2Sensor_MM |
| `$019B` | `PtuPreviousMap` | MAP на прошлом шаге таймера блокировки | кПа = код x 0,410 | 1: PTU_Main | 1: PTU_Main |
| `$019C` | `PtuHoldCounter` | Задержка до блокировки |  | 2: PTU_SetPTUBits | 1: PTU_SetPTUBits |
| `$019D` | `MisfireEventCount` | Пропуски в текущем блоке из 100 событий |  | 2: CrankMapRpmUpdate, MonitorMisfire | 2: CrankMapRpmUpdate, MonitorMisfire |
| `$019E` | `MisfireCount100` | События в текущем блоке |  | 7: CrankMapRpmUpdate, MonitorMisfire | 6: CrankMapRpmUpdate, MonitorMisfire |
| `$019F` | `MisfireBlockCount` | Блоки в группе из пяти |  | 1: MonitorMisfire | 2: MonitorMisfire |
| `$01A0` | `MisfireSum500` | Пропуски за 500 событий |  | 4: CrankMapRpmUpdate, MonitorMisfire | 4: CrankMapRpmUpdate, MonitorMisfire |
| `$01A1` | `MisfireHealEvents` | События, засчитанные для снятия ошибки |  | 4: CrankMapRpmUpdate, MonitorMisfire | 10: CrankMapRpmUpdate, MonitorMisfire |
| `$01A2` | `MisfireHealCount` | Пропуски в блоке снятия ошибки |  | 5: CrankMapRpmUpdate, MonitorMisfire | 8: CrankMapRpmUpdate, MonitorMisfire |
| `$01A3` | `MisfireHealBlocks` | Блоки снятия ошибки |  | 3: CrankMapRpmUpdate, MonitorMisfire | 6: CrankMapRpmUpdate, MonitorMisfire |
| `$01A4` | `MisfireHealSum` | Сумма блоков снятия ошибки |  | 4: CrankMapRpmUpdate, MonitorMisfire | 6: CrankMapRpmUpdate, MonitorMisfire |
| `$01A5` | `MisfireInhibitEvents` | События, на которые проверка пропусков запрещена |  | 5: CrankMapRpmUpdate | 5: CrankMapRpmUpdate |
| `$01A6` | `MisfireRecoveryEvents` | События, за которые обороты должны восстановиться |  | 2: CrankMapRpmUpdate | 2: CrankMapRpmUpdate |
| `$01A7` | `MisfireRoadFilterDelay` | Задержка до включения фильтра дороги |  | 3: CrankMapRpmUpdate, ResetAverageValues_MM | 2: ResetAverageValues_MM, StoreMAPVoltsAndCalcMAPValue |
| `$01A8` | `MisfireRpmDrop_HB` | Падение оборотов за последнее событие |  | 0 | 1: CrankMapRpmUpdate |
| `$01A9` | `MisfireRpmDrop_LB` | Младший байт `MisfireRpmDrop_HB` |  | 0 | 1: CrankMapRpmUpdate |
| `$01AA` | `StartCoolantTemp` | Температура ОЖ при пуске | °C = код - 128 | 3: ExhGasRecirc_MM, MonitorMisfire, ObdWarmupCycleCheck | 1: StoreMAPVoltsAndCalcMAPValue |
| `$01AB` | `MapBeforeUpdate` | MAP до последнего обновления | кПа = код x 0,410 | 1: CrankMapRpmUpdate | 1: CrankInterrupt_CalculateFuel |
| `$01AC` | `CrankPeriodPrev` | Предыдущий период событий коленвала |  | 1: UpdateIdleRpmDelta | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AD` |  | Младший байт `CrankPeriodPrev` |  | 1: UpdateIdleRpmDelta | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AE` | `RpmHistory0` | Обороты событие назад | об/мин = код / 8 | 6: CrankMapRpmUpdate, ResetAverageValues_MM, UpdateIdleRpmDelta | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01AF` |  | Младший байт `RpmHistory0` |  | 6: CrankMapRpmUpdate, ResetAverageValues_MM, UpdateIdleRpmDelta | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B0` | `RpmHistory1` | Обороты два события назад | об/мин = код / 8 | 3: CrankMapRpmUpdate, ResetAverageValues_MM | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B1` |  | Младший байт `RpmHistory1` |  | 3: CrankMapRpmUpdate, ResetAverageValues_MM | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B2` | `RpmHistory2` | Обороты три события назад | об/мин = код / 8 | 1: CrankMapRpmUpdate | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B3` |  | Младший байт `RpmHistory2` |  | 1: CrankMapRpmUpdate | 2: CrankMapRpmUpdate, ResetAverageValues_MM |
| `$01B8` | `RoughRoadRpmChange_HB` | Изменение оборотов за два события, для фильтра плохой дороги |  | 1: ResetAverageValues_MM | 1: CrankMapRpmUpdate |
| `$01B9` | `RoughRoadRpmChange_LB` | Младший байт `RoughRoadRpmChange_HB` |  | 1: ResetAverageValues_MM | 1: CrankMapRpmUpdate |
| `$01BA` | `IdleRpmChangeFiltered_HB` | Сглаженное изменение холостых оборотов |  | 1: UpdateIdleRpmDelta | 1: UpdateIdleRpmDelta |
| `$01BB` |  | Младший байт `IdleRpmChangeFiltered_HB` |  | 1: UpdateIdleRpmDelta | 1: UpdateIdleRpmDelta |
| `$01BC` | `IdleRpmChangeScaled_HB` | Изменение холостых оборотов с учётом периода |  | 1: UpdateIdleRpmDelta | 1: UpdateIdleRpmDelta |
| `$01BD` |  | Младший байт `IdleRpmChangeScaled_HB` |  | 1: UpdateIdleRpmDelta | 1: UpdateIdleRpmDelta |
| `$01BE` | `IdleRpmDelta_HB` | Изменение холостых оборотов за событие |  | 0 | 1: UpdateIdleRpmDelta |
| `$01BF` |  | Младший байт `IdleRpmDelta_HB` |  | 0 | 1: UpdateIdleRpmDelta |
| `$01C0` | `ModifiedDeltaRPMFractionReducing` | Регулятор ХХ: составляющая от изменения оборотов, $80 = 0 |  | 2: CalculateIdleAdvance, UpdateIdleRpmDelta | 1: UpdateIdleRpmDelta |
| `$01C1` | `IdleRpmErrorIndex` | Регулятор ХХ: ошибка оборотов, $80 = 0 |  | 2: UpdateIdleRpmDelta | 1: UpdateIdleRpmDelta |
| `$01C2` | `IdleRpmErrorTerm` | Регулятор ХХ: составляющая от ошибки оборотов |  | 2: UpdateIdleRpmDelta | 1: UpdateIdleRpmDelta |
| `$01C3` | `EngineIdleIncrDecrBit7` | Регулятор ХХ: сумма составляющих, $80 = 0 |  | 2: CalculateSparkScatter, UpdateIdleRpmDelta | 1: UpdateIdleRpmDelta |
| `$01C4` | `IdleRpmIntegral` | Регулятор ХХ: интеграл, $80 = 0 |  | 2: UpdateIdleRpmDelta | 2: UpdateIdleRpmDelta |
| `$01C5` | `AisStepDelay` | Задержка между шагами мотора РХХ |  | 1: AisDriveRoutine | 2: AisDriveRoutine |
| `$01C6` | `LinkLastStatus` | Биты состояния последнего обмена со вспомогательной микросхемой |  | 1: AisDriveRoutine | 1: AisDriveRoutine |
| `$01C7` | `GearChangeHoldTimer` | Время после переключения с особым углом холостого хода |  | 6: AisState5_ClosedThrottle, AisState6_SpeedControl, CalculateIdleAdvance, CalculateSparkAdvance_MM … | 3: CalculateIdleAdvance, CalculateSparkAdvance_MM, GearSwitch_UpdateHoldTimer |
| `$01C8` | `AisLoadDelay_FanAc` | Задержка до включения вентилятора или муфты |  | 3: AisState4_ThrottleOpen, AisState5_ClosedThrottle, AisState6_SpeedControl | 9: AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, AisState4_ThrottleOpen … |
| `$01C9` | `AisLoadDelay_PowerSteering` | Задержка для шагов ГУР и передачи |  | 2: AisState5_ClosedThrottle, AisState6_SpeedControl | 9: AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, AisState4_ThrottleOpen … |
| `$01CA` | `TimeSinceAcOff` | Время после выключения кондиционера |  | 2: CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM | 2: CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM |
| `$01CB` | `TimeSincePowerSteeringLoad` | Время после последней нагрузки ГУР |  | 2: CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM | 2: CalculateTargetIdleSpeed_MM, CountIdleLoadTimes_MM |
| `$01CC` | `Counter_IdleControl2` | Время ожидания сообщения о переключении |  | 2: GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM | 4: GearSwitch_UpdateHoldTimer, UpdateGearSwitch_MM |
| `$01CD` | `DecelMapLimit` | Наименьшее допустимое MAP при торможении двигателем | кПа = код x 0,410 | 1: CrankMapRpmUpdate | 1: CalculateAisPosition2 |
| `$01CE` | `VssCamPulses_Previous` | События коленвала между последними импульсами скорости |  | 2: Interrupt_SpeedometerSignal | 2: Interrupt_SpeedometerSignal |
| `$01CF` | `VssCamPulses` | События коленвала после последнего импульса скорости |  | 3: CrankInterrupt_CalculateFuel, Interrupt_SpeedometerSignal | 3: CrankInterrupt_CalculateFuel, Interrupt_SpeedometerSignal |
| `$01D0` | `SpeedToRpmRatio` | Отношение скорости к оборотам, показывает передачу |  | 8: CheckConditionsForDeltaRPMRetard, CheckErrorMaskingAndSetCodes_MM, CruiseSwitch_NoButton | 1: CruiseSwitch_NoButton |
| `$01D1` | `OutputDriverStatus` | Ответ микросхемы драйверов | флаги | 2: CruiseSwitch_NoButton | 1: SendOutputDriverByte |
| `$01D2` | `TccRatioFiltered_HB` | Проверка блокировки: сглаженное отношение скоростей |  | 8: CheckErrorMaskingAndSetCodes_MM | 2: CheckErrorMaskingAndSetCodes_MM |
| `$01D3` | `TccRatioFiltered_LB` | Младший байт `TccRatioFiltered_HB` |  | 6: CheckErrorMaskingAndSetCodes_MM | 2: CheckErrorMaskingAndSetCodes_MM |
| `$01D4` | `TccSlipPasses` | Проверка блокировки: проходы с проскальзыванием |  | 2: CheckErrorMaskingAndSetCodes_MM | 4: CheckErrorMaskingAndSetCodes_MM |
| `$01D5` | `TccReference_HB` | Проверка блокировки: опорное отношение, старший байт |  | 2: CheckErrorMaskingAndSetCodes_MM | 3: CheckErrorMaskingAndSetCodes_MM |
| `$01D6` | `TccTpsFiltered_HB` | Проверка блокировки: сглаженный дроссель |  | 3: CheckErrorMaskingAndSetCodes_MM | 1: CheckErrorMaskingAndSetCodes_MM |
| `$01D7` | `TccTpsFiltered_LB` | Младший байт `TccTpsFiltered_HB` |  | 3: CheckErrorMaskingAndSetCodes_MM | 1: CheckErrorMaskingAndSetCodes_MM |
| `$01D8` | `TccReference_LB` | Проверка блокировки: опорное отношение, младший байт |  | 2: CheckErrorMaskingAndSetCodes_MM | 2: CheckErrorMaskingAndSetCodes_MM |
| `$01D9` | `TccSteadyPasses` | Проверка блокировки: установившиеся проходы |  | 2: CheckErrorMaskingAndSetCodes_MM | 4: CheckErrorMaskingAndSetCodes_MM |
| `$01DA` | `TccSlipEvents` | Проверка блокировки: случаи проскальзывания |  | 1: CheckErrorMaskingAndSetCodes_MM | 3: CheckErrorMaskingAndSetCodes_MM |
| `$01DB` | `BreakInAcRunCounter` | Проходы кондиционера в заводском режиме |  | 2: AcSelectNextState, AcState15_On_HighDemand | 3: AcSelectNextState, AcState15_On_HighDemand, FactoryBreakInMode_MM |
| `$01DC` | `AcPressureVolts_NeverWritten` | Напряжение датчика давления кондиционера; читается, но код его не записывает | В = код x 5/255 В | 2: DebounceAcAndPowerSteeringSwitches_SM, UpdateAcPressureBand_SM | 0 |
| `$01DF` | `IdleUpBatteryTimer` | Время низкого напряжения до повышения холостых оборотов |  | 1: CalculateTargetIdleSpeed_MM | 2: CalculateTargetIdleSpeed_MM |
| `$01E1` | `TcmLoadByte` | Байт нагрузки от контроллера коробки |  | 4: CalculateAisPosition2, CalculateDecelMapReference, CalculateTargetIdleSpeed_MM | 2: CcdRx4_TcmLoad, CheckTcmMessages_MM |
| `$01E2` | `TcmGearByte` | Байт передачи от контроллера коробки |  | 3: CalculateTargetIdleSpeed_MM, UpdateGearSwitch_MM | 1: CcdRx8_TcmGear |
| `$01E3` | `AsyncFuelPulse_HB` | Дополнительный впрыск при быстром открытии дросселя |  | 5: PTELookupLatency, SecAirTest_CheckFuelSteady | 2: PTELookupLatency |
| `$01E4` |  | Младший байт `AsyncFuelPulse_HB` |  | 4: PTELookupLatency | 2: PTELookupLatency |
| `$01E5` | `AsyncFuel_PreviousTps` | Напряжение ДПДЗ проход назад | В = код x 5/255 В | 1: PTELookupLatency | 1: PTELookupLatency |
| `$01E6` | `AsyncFuel_TpsRise` | Рост напряжения ДПДЗ за проход | В = код x 5/255 В | 1: CheckCamCrankAlignment_SM | 1: PTELookupLatency |
| `$01E7` | `SecAirRunTimer` | Оставшееся время работы насоса вторичного воздуха |  | 4: ControlSecondaryAir_MM, SecAirTest1_WaitPumpOn, SecAirTest3_WaitPumpOff | 4: ControlSecondaryAir_MM |
| `$01E8` | `SecAirWindowFlags` | Вторичный воздух: выполненные условия | флаги | 3: ControlSecondaryAir_MM | 5: ControlSecondaryAir_MM |
| `$01E9` | `SecAirRestartFlag` | Вторичный воздух: насос можно включить снова |  | 2: ControlSecondaryAir_MM | 3: ControlSecondaryAir_MM |
| `$01EA` | `PurgeLearnFactor` | Выученный множитель продувки |  | 4: ControlPurgeSolenoid_MM | 3: ControlPurgeSolenoid_MM |
| `$01EB` | `CylTrimSettleTime` | Время установления перед обучением коррекций или продувки |  | 4: ControlPurgeSolenoid_MM | 5: ControlPurgeSolenoid_MM, IncludeCylTrimWithAdaptiveCells |
| `$01EC` | `PurgeO2SwitchCount` | Переключения O2 в фазе продувки |  | 1: ControlPurgeSolenoid_MM | 4: ControlPurgeSolenoid_MM |
| `$01ED` | `PurgeAirFlow` | Показатель расхода воздуха для продувки |  | 0 | 1: CalculatePurgeFlowFactors |
| `$01EE` | `Unused_01EE` | Не используется |  | 0 | 0 |
| `$01EF` | `TcmGearMessageTimer` | Время после последнего сообщения о передаче |  | 3: CheckTcmMessages_MM, UpdateGearSwitch_MM | 5: CcdRx4_TcmLoad, CheckTcmMessages_MM, GearSwitch_UpdateHoldTimer, StoreMAPVoltsAndCalcMAPValue … |
| `$01F0` | `O2RespSpeedTimer` | Отклик O2: время в окне скорости |  | 2: MonitorO2Response | 5: MonitorO2Response |
| `$01F1` | `O2RespSampleCount` | Отклик O2: измерения в блоке |  | 1: MonitorO2Response | 2: MonitorO2Response |
| `$01F2` | `O2RespElapsed` | Отклик O2: время проверки |  | 6: MonitorO2Response | 2: MonitorO2Response |
| `$01F3` | `O2SwitchSeen` | Отклик O2: было переключение |  | 1: MonitorO2Response | 3: MonitorO2Response, SwitchOrStayOpenLoop |
| `$01F4` | `O2RespSwitches` | Отклик O2: переключения в блоке |  | 2: MonitorO2Response | 2: MonitorO2Response |
| `$01F5` | `O2RespSteps` | Отклик O2: крупные шаги в блоке |  | 2: MonitorO2Response | 2: MonitorO2Response |
| `$01F6` |  | Младший байт `O2RespSteps` |  | 2: MonitorO2Response | 2: MonitorO2Response |
| `$01F7` | `O2RespStepsTotal` | Отклик O2: крупные шаги всего |  | 2: MonitorO2Response | 3: MonitorO2Response |
| `$01F8` | `O2RespStepsTotal_LB` | Младший байт `O2RespStepsTotal` |  | 2: MonitorO2Response | 3: MonitorO2Response |
| `$01F9` | `O2RespSwitchesTotal` | Отклик O2: переключения всего |  | 2: MonitorO2Response | 3: MonitorO2Response |
| `$01FA` | `O2RespLastVolts` | Отклик O2: последнее напряжение | В = код x 5/255 В | 1: MonitorO2Response | 2: MonitorO2Response |
| `$01FB` | `FanState` | Состояние вентилятора, 0-31; бит 4 = двигатель работает |  | 8: AisState12_ThrottleOpen, AisState13_ClosedThrottle, AisState14_SpeedControl, ControlFan_MM … | 28: ControlFan_MM, FanGoTo0_Stopped, FanGoTo12_Stopped, FanGoTo16_Running … |
| `$01FC` | `AcState` | Состояние муфты кондиционера, 0-15, флаги в битах 4-7 |  | 44: AcRequest_BackToLowDemand, AcRequest_Off, AcRequest_Off4_Unused, AcRequest_OnHighDemand … | 27: AcRequest_BackToLowDemand, AcRequest_Off, AcRequest_Off4_Unused, AcRequest_OnHighDemand … |
| `$01FD` | `CoolingDemandFlags` | Зоны температуры, скорости и давления для вентилятора и кондиционера | флаги | 25: AcSelectNextState, AcState15_On_HighDemand, AcState3_7_Off, FanSelectByDemandFlags … | 4: UpdateAcCoolantBand_SM, UpdateAcPressureBand_SM, UpdateFanCoolantBand_SM, UpdateFanSpeedBand_SM |
| `$01FE` | `FanStateTimer` | Наименьшее время состояния вентилятора |  | 2: FanState10_26_Settle, FanState_Settle | 6: FanState10_26_Settle, FanState13_29_RelayB, FanState1_17_Off, FanState5_21_RelayA … |
| `$01FF` | `AcTimer` | Время отключения кондиционера |  | 5: AcState10_14_SettleOn, AcState2_MinimumOffTime, AcState6_CutoutTimeout | 10: AcState10_14_SettleOn, AcState2_MinimumOffTime, AcState3_7_Off, AcState5_ThrottleCutout … |
| `$0200` | `Timer_RadSteamingCountdown` | Время работы вентилятора после очень горячей остановки |  | 1: ControlFan_MM | 2: ControlFan_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0201` | `EvapFilterWeight` | Монитор продувки: коэффициент фильтра |  | 4: MonitorEvapPurgeFlow | 1: StoreMAPVoltsAndCalcMAPValue |
| `$0202` | `EvapStartDelay` | Монитор продувки: задержка начала |  | 1: MonitorEvapPurgeFlow | 2: MonitorEvapPurgeFlow |
| `$0203` | `EvapBaselineTime` | Монитор продувки: время опорного измерения |  | 2: MonitorEvapPurgeFlow | 2: MonitorEvapPurgeFlow |
| `$0204` | `EvapBaseAisPos` | Монитор продувки: опорное положение РХХ | шагов = шаги РХХ | 1: MonitorEvapPurgeFlow | 1: MonitorEvapPurgeFlow |
| `$0205` | `EvapBaseO2Trim` | Монитор продувки: опорная коррекция, $80 = 0 |  | 3: MonitorEvapPurgeFlow | 2: MonitorEvapPurgeFlow |
| `$0206` | `EvapBaseRpm` | Монитор продувки: опорные обороты | об/мин = код / 8 | 3: MonitorEvapPurgeFlow | 2: MonitorEvapPurgeFlow |
| `$0207` |  | Младший байт `EvapBaseRpm` |  | 2: MonitorEvapPurgeFlow | 2: MonitorEvapPurgeFlow |
| `$0208` | `EvapTestO2Trim` | Монитор продувки: коррекция с продувкой |  | 2: MonitorEvapPurgeFlow | 2: MonitorEvapPurgeFlow |
| `$0209` | `EvapTestRpm` | Монитор продувки: обороты с продувкой | об/мин = код / 8 | 2: MonitorEvapPurgeFlow | 2: MonitorEvapPurgeFlow |
| `$020A` |  | Младший байт `EvapTestRpm` |  | 1: MonitorEvapPurgeFlow | 2: MonitorEvapPurgeFlow |
| `$020B` | `EvapPurgeDuty` | Скважность продувки для монитора |  | 5: ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow | 3: ControlPurgeSolenoid_MM, MonitorEvapPurgeFlow |
| `$020C` | `EvapO2TrimNow` | Монитор продувки: текущая коррекция, $80 = 0 |  | 3: MonitorEvapPurgeFlow | 1: MonitorEvapPurgeFlow |
| `$020D` | `IdleStepResidue` | Остаток шага РХХ, выполняемый углом опережения |  | 3: StoreKnockVoltsAvgCounter, UpdateIdleRpmDelta | 5: CheckAndSetMinSparkAdvance, UpdateIdleRpmDelta |
| `$020E` | `Timer_DelayBeforeUpdating_MINTHR` | Время ниже MINTHR до его уменьшения |  | 1: CheckThrottle_AtFullThrottle | 3: CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$020F` | `MinthrStartDelay` | Задержка после включения до обучения MINTHR |  | 1: CheckThrottle_AtFullThrottle | 2: CheckThrottle_AtFullThrottle, StoreMAPVoltsAndCalcMAPValue |
| `$0210` | `FuelSysMonHoldTimer` | Монитор топливной системы: время запрета |  | 1: MonitorFuelSystemRich | 2: MonitorFuelSystemRich |
| `$0211` | `HotHighRpmTime_HB` | Время горячей работы на высоких оборотах, для обогащения |  | 3: CalculatePartThrottleEnrichmentAndLatency_MM, HotHighRpmTimer_Update | 2: HotHighRpmTimer_Update |
| `$0212` |  | Младший байт `HotHighRpmTime_HB` |  | 3: CalculatePartThrottleEnrichmentAndLatency_MM, HotHighRpmTimer_Update | 2: HotHighRpmTimer_Update |
| `$0213` | `HotHighRpmHoldTime_HB` | Время удержания до обратного отсчёта |  | 1: HotHighRpmTimer_Update | 4: HotHighRpmTimer_Update, StoreMAPVoltsAndCalcMAPValue |
| `$0214` |  | Младший байт `HotHighRpmHoldTime_HB` |  | 1: HotHighRpmTimer_Update | 4: HotHighRpmTimer_Update, StoreMAPVoltsAndCalcMAPValue |
| `$0215` | `Counter_BatteryVoltsOK` | Проверка зарядки: время вне пределов |  | 2: IncrementBatteryVoltsOKCounter_MM | 2: IncrementBatteryVoltsOKCounter_MM |
| `$0216` | `TcmMessageTimeout` | Время после последнего сообщения контроллера коробки |  | 1: CheckTcmMessages_MM | 2: CcdRx4_TcmLoad, CheckTcmMessages_MM |
| `$0217` | `PowerSteeringSwitchDebounce` | Антидребезг выключателя ГУР |  | 2: DebounceAcAndPowerSteeringSwitches_SM | 2: DebounceAcAndPowerSteeringSwitches_SM |
| `$0218` | `FuelLevelCheckDelay` | Задержка до оценки уровня топлива |  | 3: CheckFuelLevelNoChange_SM, FilterFuelLevel_SM, TrackLowFuelLevel_SM | 2: FilterFuelLevel_SM, StoreMAPVoltsAndCalcMAPValue |
| `$0219` | `ObdMapValue` | MAP для сканера, берётся раз за событие | кПа = код x 0,410 | 2: CaptureFreezeFrame, ObdPid0B_Map | 1: TurnAlternatorOff |
| `$021A` | `CoolantTempUnfiltered` | Температура ОЖ до фильтра | °C = код - 128 | 2: CaptureFreezeFrame, ObdPid05_Coolant | 2: CheckAndFilterCoolantTempSensor_SM, StoreMAPVoltsAndCalcMAPValue |
| `$021B` | `ChargeTempUnfiltered` | Температура воздуха до фильтра | °C = код - 128 | 1: ObdPid0F_IntakeAirTemp | 2: CheckAndFilterChargeTempSensor_SM, StoreMAPVoltsAndCalcMAPValue |
| `$021C` | `DrbRamBuffer` | Сканер: буфер программы в ОЗУ, до $0437 |  | 0 | 1: DRB_WriteProgramBuffer |
| `$021E` | `DrbRamProgramEntry` | Адрес запуска программы в ОЗУ |  | 1: DRB_RunProgramBuffer | 0 |

## Регистры внешнего устройства ввода-вывода ($0400-$0437)

| Адрес | Имя | Смысл | Шкала | Читают | Пишут |
|---|---|---|---|---|---|
| `$0400` | `SwitchPortAccessReg1` | Устройство ввода-вывода: выходы 1; чтение: бит 3 занят обмен, бит 4 есть напряжение ASD, бит 6 ключ выключен, см. io_map.md | флаги | 12: CheckGeneratorFieldFeedback_SM, CrankInterrupt_HandleCamSensorRisingEdgeA, DebounceAcAndPowerSteeringSwitches_SM, GetControlFeedback_DetermineIfShutdownRequired_MM … | 0 |
| `$0401` | `SwitchPortAccessReg2` | Устройство ввода-вывода: выходы 2; чтение: биты 4-7, форсунки включены | флаги | 6: ATM_Tachometer, PTELookupLatency, VerifyOperationOfFuelInjectorDrivers_MM | 0 |
| `$0403` | `IODev_TachOut` | Устройство ввода-вывода: выбор микросхем и тахометр | флаги | 0 | 1: ATM_Tachometer |
| `$0409` | `IODev_SwitchesAndWatchdog` | Устройство ввода-вывода: «пульс», сброс вспомогательной микросхемы, входы | флаги | 4: ControlCruiseServo0_MM, IncrementOrClearDiagFaultCounter_SM, MainSubLoop, ResetCOPTimer | 3: MainSubLoop, ResetCOPTimer |
| `$0410` | `IODev_InjectorCommand` | Устройство ввода-вывода: события, сброс записью 1. Бит 1: ток катушки зажигания достигнут, бит 2: видно выключение форсунки | флаги | 1: VerifyOperationOfFuelInjectorDrivers_MM | 4: CALC_SPARK_RETARD_BASED_ON_KNOCK_VOLT, CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, VerifyOperationOfFuelInjectorDrivers_MM |
| `$0418` | `IODev_TachPulse` | Устройство ввода-вывода: длина импульса тахометра |  | 0 | 1: CrankMapRpmUpdate |
| `$0419` |  | Младший байт `IODev_TachPulse` |  | 0 | 1: CrankMapRpmUpdate |
| `$0424` | `InjectorPulsewidth_HB_Cyl1` | Устройство ввода-вывода: длительность цилиндра 1; запись начинает впрыск | мс = код x 4 мкс | 1: PTELookupLatency | 2: IncludeInjectorLatency, PTELookupLatency |
| `$0425` |  | Младший байт `InjectorPulsewidth_HB_Cyl1` |  | 1: PTELookupLatency | 2: IncludeInjectorLatency, PTELookupLatency |
| `$0428` | `InjectorPulsewidth_HB_Cyl2` | Устройство ввода-вывода: длительность цилиндра 2; запись начинает впрыск | мс = код x 4 мкс | 1: PTELookupLatency | 2: IncludeInjectorLatency, PTELookupLatency |
| `$0429` |  | Младший байт `InjectorPulsewidth_HB_Cyl2` |  | 1: PTELookupLatency | 2: IncludeInjectorLatency, PTELookupLatency |
| `$042C` | `InjectorPulsewidth_HB_Cyl3` | Устройство ввода-вывода: длительность цилиндра 3; запись начинает впрыск | мс = код x 4 мкс | 1: PTELookupLatency | 2: IncludeInjectorLatency, PTELookupLatency |
| `$042D` |  | Младший байт `InjectorPulsewidth_HB_Cyl3` |  | 1: PTELookupLatency | 2: IncludeInjectorLatency, PTELookupLatency |
| `$0430` | `InjectorPulsewidth_HB_Cyl4` | Устройство ввода-вывода: длительность цилиндра 4; запись начинает впрыск | мс = код x 4 мкс | 1: PTELookupLatency | 2: IncludeInjectorLatency, PTELookupLatency |
| `$0431` |  | Младший байт `InjectorPulsewidth_HB_Cyl4` |  | 1: PTELookupLatency | 2: IncludeInjectorLatency, PTELookupLatency |

## Внешнее ОЗУ (от $0438)

| Адрес | Имя | Смысл | Шкала | Читают | Пишут |
|---|---|---|---|---|---|
| `$0438` | `MisfireMilFlasher` | Лампа пропусков: рисунок мигания |  | 3: ObdMisfireMilLogic | 2: ObdMisfireMilLogic |
| `$0439` | `MisfireMilHoldCount` | Лампа пропусков: время удержания |  | 3: ObdMisfireMilLogic | 3: ObdMisfireMilLogic |
| `$043B` | `FuelSystemStatus` | Состояние топливной системы для OBD-II: 1 разомкнутый контур, 2 замкнутый, 4 разомкнут по нагрузке, 8 неисправность |  | 2: CaptureFreezeFrame, ObdPid03_FuelSystem | 5: HandleAmTimer_MM, HandleO2Processing_MM, O2_UsingFeedback, SwitchOrStayOpenLoop |
| `$043C` | `MaxRPMxMaxMAPFraction` | Нагрузка двигателя для OBD-II | % = код / 256 | 2: CaptureFreezeFrame, ObdPid04_Load | 1: CalculateMaxRPMxMaxMAPFraction_MM |
| `$043E` | `CatTestTimer` | Катализатор: время проверки |  | 1: MonitorCatalyst | 2: MonitorCatalyst |
| `$043F` |  | Младший байт `CatTestTimer` |  | 1: MonitorCatalyst | 2: MonitorCatalyst |
| `$0440` | `CatSettleTimer` | Катализатор: время установления |  | 1: MonitorCatalyst | 3: MonitorCatalyst |
| `$0441` |  | Младший байт `CatSettleTimer` |  | 1: MonitorCatalyst | 3: MonitorCatalyst |
| `$0442` | `CatWarmupEstimate` | Катализатор: оценка прогрева |  | 2: MonitorCatalyst | 2: MonitorCatalyst |
| `$0443` | `CatUpstreamSwitches_HB` | Катализатор: переключения переднего датчика |  | 1: SwitchOrStayOpenLoop | 2: MonitorCatalyst, SwitchOrStayOpenLoop |
| `$0444` | `CatUpstreamSwitches_LB` | Младший байт `CatUpstreamSwitches_HB` |  | 1: SwitchOrStayOpenLoop | 2: MonitorCatalyst, SwitchOrStayOpenLoop |
| `$0445` | `CatDownstreamSwitches_HB` | Катализатор: переключения заднего датчика |  | 2: MonitorCatalyst, SwitchOrStayOpenLoop | 2: MonitorCatalyst, SwitchOrStayOpenLoop |
| `$0446` | `CatDownstreamSwitches_LB` | Младший байт `CatDownstreamSwitches_HB` |  | 2: MonitorCatalyst, SwitchOrStayOpenLoop | 2: MonitorCatalyst, SwitchOrStayOpenLoop |
| `$0447` | `InjTimingCode` | Действующий код фазы впрыска |  | 7: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency | 2: IncludeInjectorLatency, StoreMAPVoltsAndCalcMAPValue |
| `$0448` | `InjTimingCode_Next` | Код фазы впрыска для следующей смены |  | 1: IncludeInjectorLatency | 1: PTELookupLatency |
| `$0449` | `CrankEventCounter` | Событие коленвала в цикле 720 градусов |  | 3: CrankInterrupt_HandleCamSensorRisingEdgeA, IncludeInjectorLatency, Isr_PAI_CamPhase | 5: CrankInterrupt_FallingEdge, Isr_PAI_CamPhase, Isr_TIC1_CrankEvent |
| `$044A` | `InjTimingRpmBand` | Зона оборотов для фазы впрыска |  | 1: PTELookupLatency | 1: PTELookupLatency |
| `$044B` | `InjTimingMapBand` | Зона MAP для фазы впрыска |  | 1: PTELookupLatency | 1: PTELookupLatency |
| `$044C` | `InjTimingMapLast` | MAP при последней смене кода фазы | кПа = код x 0,410 | 2: PTELookupLatency | 2: PTELookupLatency, StoreMAPVoltsAndCalcMAPValue |
| `$044D` | `InjTimingRpmLast` | Обороты при последней смене кода фазы | об/мин = код x 32 | 2: PTELookupLatency | 1: PTELookupLatency |
| `$044E` | `InjectorFaultIndex` | Форсунка, чей драйвер проверяется |  | 1: VerifyOperationOfFuelInjectorDrivers_MM | 1: CrankInterrupt_HandleCamSensorRisingEdgeA |
| `$044F` | `AisEnrichmentDecayStep` | Спад добавки топлива на РХХ за событие зажигания, 4 мкс на единицу |  | 1: IncludeInjectorLatency | 2: TransFuel_StoreLeanOutFactor |
| `$0450` | `FuelReturnEvents` | События после возврата топлива |  | 3: CrankInterrupt_CalculateFuel, CrankInterrupt_HandleCamSensorRisingEdgeA, CylinderCutPattern | 5: ControlEngineCutout_MM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, Cutout_CheckRevLimitingValues … |
| `$0451` | `DeltaToDesiredAISPos` | Наибольший требуемый шаг открытия РХХ | шагов = шаги РХХ | 2: TransFuel_StoreLeanOutFactor | 2: TransFuel_StoreLeanOutFactor |
| `$0452` | `FuelPressureFactor` | Топливный множитель по перепаду давления на форсунке |  | 2: IncludeInjectorLatency, PTELookupLatency | 1: CalculateSumOfAllFuelModifiers_MM |
| `$0453` | `SpeedDecayDivider` | Делитель для спада скорости без импульсов |  | 2: LinkSendInitFrame | 1: LinkSendInitFrame |
| `$0454` | `LoopTimeWorst` | Самый долгий проход главного цикла |  | 1: MainProgramLoop | 1: MainProgramLoop |
| `$0455` | `LoopTimeLast` | Длительность последнего прохода главного цикла |  | 0 | 1: MainProgramLoop |
| `$0456` | `MisfireLampHoldEvents` | Пропуски: события удержания лампы |  | 2: CrankMapRpmUpdate, HandleO2Processing_MM | 2: CrankMapRpmUpdate |
| `$0457` | `RpmRiseEvents` | Пропуски: события с ростом оборотов |  | 1: CrankMapRpmUpdate | 2: CrankMapRpmUpdate |
| `$0458` | `MisfireEventsElapsed` | Пропуски: события после последнего шага |  | 4: CrankMapRpmUpdate | 2: CrankMapRpmUpdate |
| `$0459` | `O2RespAcDelay` | Отклик O2: задержка после переключения кондиционера |  | 1: MonitorO2Response | 2: MonitorO2Response |
| `$045A` | `ObdTrimSettleTimer` | Время установления коррекции между мониторами |  | 2: CrankInterrupt_CalculateFuel, MonitorFuelSystemRich | 3: CrankInterrupt_CalculateFuel, EgrMon_Accumulate, EgrMon_FailedPass |
| `$045B` | `DsO2FaultTimer` | Задний O2: время в зоне неисправности |  | 2: VerifyOperationOfDownstreamO2Sensor_MM | 6: VerifyOperationOfDownstreamO2Sensor_MM |
| `$045C` | `DsO2FaultCount` | Задний O2: число периодов в зоне неисправности |  | 3: IsoFinishResponse, VerifyOperationOfDownstreamO2Sensor_MM | 2: VerifyOperationOfDownstreamO2Sensor_MM |
| `$045D` | `MAPTemp_A` | Измерение барометра: наибольшее напряжение MAP | В = код x 5/255 В | 3: HandleBaroReadRequirement_MM, ScheduleIgnitionCoils, TurnAlternatorOff | 5: ResetInterrupt, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue, TurnAlternatorOff |
| `$045E` | `MAPTemp_B` | Измерение барометра: наименьшее напряжение MAP | В = код x 5/255 В | 3: HandleBaroReadRequirement_MM, ScheduleIgnitionCoils, TurnAlternatorOff | 4: ResetInterrupt, ScheduleIgnitionCoils, StoreMAPVoltsAndCalcMAPValue, TurnAlternatorOff |
| `$045F` | `EgrCamEvents` | События коленвала после переключения EGR |  | 3: ExhGasRecirc_MM, ScheduleIgnitionCoils | 3: ExhGasRecirc_MM, ScheduleIgnitionCoils |
| `$0460` | `EgrStartDelay` | Задержка после пуска до разрешения EGR |  | 1: ExhGasRecirc_MM | 2: ExhGasRecirc_MM, StoreMAPVoltsAndCalcMAPValue |
| `$0461` | `BadMapReadingCount` | Неверные измерения MAP |  | 2: CheckForBadMAP, IncrementBadMAPCounter_MM | 1: IncrementBadMAPCounter_MM |
| `$0462` | `FuelSysHighTrimCount` | Монитор топливной системы: очень большие коррекции |  | 1: MonitorFuelSystemRich | 2: MonitorFuelSystemRich |
| `$0463` | `EvapTestFlags` | Флаги монитора продувки | флаги | 3: MonitorEvapPurgeFlow | 3: MonitorEvapPurgeFlow |
| `$0468` | `EvapStartBattVolts` | Монитор продувки: напряжение батареи в начале | В = код / 16, приближённо | 1: MonitorEvapPurgeFlow | 1: MonitorEvapPurgeFlow |
| `$0469` | `EvapStartAlternatorDuty` | Монитор продувки: скважность генератора в начале |  | 1: MonitorEvapPurgeFlow | 1: MonitorEvapPurgeFlow |
| `$046C` | `EvapFailCount` | Монитор продувки: неудачные проходы |  | 1: EvapMon_FailedPass | 1: EvapMon_FailedPass |
| `$046D` | `CruiseHoldTimer` | Круиз: время без опроса кнопок после изменения |  | 2: CruiseSwitch_NoButton | 3: CruiseSwitch_NoButton |
| `$046E` | `AisAlternatorLoadSteps` | Шаги РХХ на нагрузку генератора | шагов = шаги РХХ | 5: CalculateAisOpenThrottlePosition, CalculateAisPosition1, CalculateDecelMapReference, IdleAirLearning_ClosedThrottle | 1: ControlAIS_MM |
| `$046F` | `AlternatorLoadFiltered` | Сглаженная скважность возбуждения генератора |  | 3: ControlAIS_MM, Cutout_UseHysteresisToDetermineWhenToTurnFuelBackOn, TurnAlternatorOff | 1: TurnAlternatorOff |
| `$0470` | `CylTrimRampTimer` | Коррекции цилиндров: время шага нарастания |  | 1: CalculateSumOfAllFuelModifiers_MM | 3: CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0471` | `CylTrimRampA` | Коррекции цилиндров: нарастание долговременной коррекции |  | 2: CalculateSumOfAllFuelModifiers_MM | 2: CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0472` | `CylTrimRampB` | Коррекции цилиндров: второе нарастание |  | 2: CalculateSumOfAllFuelModifiers_MM | 2: CalculateSumOfAllFuelModifiers_MM, IncludeCylTrimWithAdaptiveCells |
| `$0473` | `FanDelayTimer` | Вентилятор: время в текущем состоянии |  | 1: FanState19_OffRunning | 5: FanState19_OffRunning, FanState23_RelayA_Running, FanState27_RelayAB_Running |
| `$0474` | `FuelTrimSum` | Сумма кратковременной и долговременной коррекций, со знаком | % = код со знаком / 512 | 2: CalculateSumOfAllFuelModifiers_MM | 1: CalculateSumOfAllFuelModifiers_MM |
| `$0475` | `MisfireRecheckEvents` | Пропуски: события до следующей проверки |  | 1: CrankMapRpmUpdate | 2: CrankMapRpmUpdate |
| `$0476` | `MisfireRpmDropLimit` | Пропуски: предел падения оборотов |  | 3: CrankMapRpmUpdate | 1: LookupValueFor0476_SM |
| `$0477` | `CamCrankAngle` | Угол фронта распредвала после события коленвала |  | 5: CheckCamCrankAlignment_SM | 1: CheckCamCrankAlignment_SM |
| `$0478` | `CrankTimerOverflows` | Переполнения таймера при измерении длинного периода |  | 4: CrankInterrupt_FallingEdge, CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | 9: CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent, Isr_TIC3, Isr_TOF |
| `$0479` | `CrankEdgePeriod_HB` | Время от фронта прорези до события коленвала |  | 2: CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | 2: CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent |
| `$047A` |  | Младший байт `CrankEdgePeriod_HB` |  | 2: CrankInterrupt_HandleCamSensorRisingEdgeA, Isr_TIC1_CrankEvent | 2: CrankInterrupt_FallingEdge, Isr_TIC1_CrankEvent |
| `$047B` | `CamGateCount_HB` | Время сигнала распредвала по стробу |  | 4: CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge | 6: CheckCamCrankAlignment_SM, CrankInterrupt_CalculateFuel, CrankInterrupt_FallingEdge, Isr_PAOV |
| `$047C` | `CamGateCount_LB` | Младший байт `CamGateCount_HB` |  | 1: CheckCamCrankAlignment_SM | 1: CrankInterrupt_FallingEdge |
| `$047D` | `EventsOutOfGear` | События коленвала в P/N на месте, для проверки пуска |  | 1: CheckParkNeutralSwitch_MM | 1: CrankInterrupt_CalculateFuel |
| `$047E` | `CounterOperatingNormal` | Время нормальной работы |  | 1: IncrementOrClearNormalOpCounter_SM | 2: IncrementOrClearNormalOpCounter_SM |
| `$0480` | `DownloadState` | Быстрый режим линии: состояние загрузки |  | 1: ExternalFlashWriteByte | 2: DebugMode_EnterFastSerial, ExternalFlashWriteByte |
| `$0481` | `DrbOverrideTarget` | Подмена со сканера: какой выход |  | 4: ControlPurgeSolenoid_MM, ControlSecondaryAir_MM, ExhGasRecirc_MM, MonitorEgrFlow | 4: DRB_OverrideOutput, DrbOverrideTimeout_MM |
| `$0482` | `DrbOverrideState` | Подмена со сканера: 1 включено, 2 выключено |  | 4: ControlPurgeSolenoid_MM, ControlSecondaryAir_MM, ExhGasRecirc_MM, MonitorEgrFlow | 4: DRB_OverrideOutput, DrbOverrideTimeout_MM |
| `$0483` | `DrbOverrideTimer` | Подмена со сканера: время |  | 1: DrbOverrideTimeout_MM | 2: DRB_OverrideOutput, DrbOverrideTimeout_MM |
| `$0484` | `O2LoopFlagsCopy` | Флаги обратной связи для сканера | флаги | 0 | 1: O2_UsingFeedback |
| `$0485` | `IsoStep` | ISO 9141: шаг внутри состояния |  | 1: IsoState16_ReceiveRequest | 32: IsoState00_WaitBreak, IsoState01, IsoState02, IsoState03 … |
| `$0486` | `ISODiagTestOffset` | ISO 9141: состояние |  | 1: HanldeISODiagnosticComs | 29: IsoState00_WaitBreak, IsoState01, IsoState02, IsoState03 … |
| `$0487` | `IsoRxEndPtr` | ISO 9141: конец принятых байтов |  | 8: IsoState16_ReceiveRequest, IsoValidateRequest | 2: IsoState15_FirstByte, IsoState16_ReceiveRequest |
| `$0488` |  | Младший байт `IsoRxEndPtr` |  | 8: IsoState16_ReceiveRequest, IsoValidateRequest | 2: IsoState15_FirstByte, IsoState16_ReceiveRequest |
| `$0489` | `IsoTxPtr_HB` | ISO 9141: следующий байт для передачи |  | 1: IsoState17_SendResponse | 2: IsoFinishResponse, IsoState17_SendResponse |
| `$048A` |  | Младший байт `IsoTxPtr_HB` |  | 1: IsoState17_SendResponse | 2: IsoFinishResponse, IsoState17_SendResponse |
| `$048B` | `IsoTxEndPtr_HB` | ISO 9141: конец ответа |  | 3: IsoFinishResponse, IsoState17_SendResponse | 1: IsoFinishResponse |
| `$048C` |  | Младший байт `IsoTxEndPtr_HB` |  | 3: IsoFinishResponse, IsoState17_SendResponse | 1: IsoFinishResponse |
| `$048D` | `IsoTimer` | ISO 9141: тайм-аут |  | 3: IsoState00_WaitBreak, IsoState15_FirstByte, UpdateIsoSessionTimer_SM | 4: IsoState14_Listen, IsoState16_ReceiveRequest, IsoState17_SendResponse, UpdateIsoSessionTimer_SM |
| `$048E` | `IsoReqHeader1` | Запрос: байт заголовка 1 |  | 3: IsoState01, IsoValidateRequest | 5: IsoBuildResponse, IsoState00_WaitBreak, IsoState01, IsoState02 |
| `$048F` | `IsoReqHeader2` | Запрос: байт заголовка 2 |  | 4: IsoState02, IsoState03, IsoValidateRequest | 6: IsoBuildResponse, IsoState01, IsoState02, IsoState03 |
| `$0490` | `IsoReqSource` | Запрос: адрес сканера |  | 2: IsoState03, IsoValidateRequest | 3: IsoBuildResponse, IsoState02, IsoState03 |
| `$0491` | `IsoReqService` | Запрос: режим |  | 4: IsoBuildResponse, IsoState03, IsoState16_ReceiveRequest, IsoValidateRequest | 9: IsoFinishResponse, IsoState02, IsoState03, IsoState17_SendResponse |
| `$0492` | `IsoReqPid` | Запрос: PID |  | 6: IsoFinishResponse, IsoState03, IsoValidateRequest | 11: IsoFinishResponse, IsoState02, IsoState03 |
| `$0493` | `IsoRespData1` | Ответ: байт данных 1 |  | 8: IsoFinishResponse, IsoValidateRequest | 28: IsoFinishResponse, ObdPid00_Supported, ObdPid01_MonitorStatus, ObdPid03_FuelSystem … |
| `$0494` | `IsoRespData2` | Ответ: байт данных 2 |  | 0 | 26: IsoFinishResponse, ObdFfPid00_Supported, ObdFfPid02_StoredCode, ObdFfPid03_FuelSystem … |
| `$0495` | `IsoRespData3` | Ответ: байт данных 3 |  | 0 | 16: IsoFinishResponse, ObdFfPid00_Supported, ObdFfPid02_StoredCode, ObdFfPid03_FuelSystem … |
| `$0496` | `IsoRespData4` | Ответ: байт данных 4 |  | 0 | 12: IsoFinishResponse, ObdFfPid00_Supported, ObdPid00_Supported, ObdPid01_MonitorStatus |
| `$0497` | `IsoRespData5` | Ответ: байт данных 5 |  | 0 | 6: IsoFinishResponse, ObdFfPid00_Supported |
| `$0498` | `IsoDtcTemp_HB` | Преобразуемый код ошибки, старший байт |  | 1: ObdFfPid02_StoredCode | 1: ObdFfPid02_StoredCode |
| `$0499` | `IsoDtcCursor` | Место в списке ошибок |  | 9: IsoFinishResponse, ObdFfPid02_StoredCode | 6: IsoFinishResponse, ObdFfPid02_StoredCode |
| `$049A` | `IsoDtcRemaining` | Осталось передать кодов ошибок |  | 2: IsoFinishResponse, IsoState17_SendResponse | 5: IsoFinishResponse, IsoState02 |
| `$049B` | `DrbFastEcho` | Быстрое чтение ОЗУ: ожидаемое эхо |  | 1: XmitRequestedRamLocation_DRBIII | 3: XmitRequestedRamLocation_DRBIII |
| `$049C` | `DrbFastAddress` | Быстрое чтение ОЗУ: адрес |  | 1: XmitRequestedRamLocation_DRBIII | 2: XmitRequestedRamLocation_DRBIII |
| `$049D` | `DrbFastData` | Быстрое чтение ОЗУ: значение |  | 1: XmitRequestedRamLocation_DRBIII | 1: XmitRequestedRamLocation_DRBIII |
| `$049E` | `BitFlags049E` | Флаги заднего O2, барометра и коррекций | флаги | 26: AdaptiveMemory_UpdateCellIfRequired, CheckPowerSteeringSwitch_SM, CheckThrottleRoutine_MM, DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1 … | 14: CheckPowerSteeringSwitch_SM, FurtherMAPAndBaroDiagnostics2_SM, IsoState00_WaitBreak, MonitorSecondaryAir … |
| `$049F` | `DiagCounter_FaultCondition` | Проверка MAP: время в зоне неисправности |  | 1: IncrementOrClearDiagFaultCounter_SM | 2: IncrementOrClearDiagFaultCounter_SM |
| `$04A0` | `BaroFaultHealTimer` | Проверка MAP: время до снятия ошибки |  | 0 | 2: FurtherMAPAndBaroDiagnostics2_SM |
| `$04A1` | `SecAirTestTries` | Вторичный воздух: попытки |  | 1: SecAirTest11_NextStep | 3: SecAirTest11_NextStep, SecAirTest8_SetTrim |
| `$04A2` | `SecAirTestStep` | Вторичный воздух: шаг коррекции |  | 1: SecAirTest11_NextStep | 3: SecAirTest11_NextStep, SecAirTest8_SetTrim |
| `$04A3` | `SecAirTestDelay_HB` | Вторичный воздух: задержка |  | 4: SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean, SecAirTest7_Delay, SecAirTest9_Delay | 9: SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean … |
| `$04A4` | `SecAirTestDelay_LB` | Младший байт `SecAirTestDelay_HB` |  | 4: SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean, SecAirTest7_Delay, SecAirTest9_Delay | 9: SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean … |
| `$04A5` | `SecAirTestState` | Вторичный воздух: состояние проверки, 0-14 |  | 2: MonitorSecondaryAir | 24: MonitorSecondaryAir, SecAirTest0_Start, SecAirTest10_WaitRich, SecAirTest11_NextStep … |
| `$04A6` | `SecAirTestTime_HB` | Вторичный воздух: время в состоянии |  | 4: SecAirTest10_WaitRich, SecAirTest12_HoldRich, SecAirTest2_WaitLeanA, SecAirTest4_WaitLeanB | 10: SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich, SecAirTest13_PumpOnWaitLean … |
| `$04A7` | `SecAirTestTime_LB` | Младший байт `SecAirTestTime_HB` |  | 4: SecAirTest10_WaitRich, SecAirTest12_HoldRich, SecAirTest2_WaitLeanA, SecAirTest4_WaitLeanB | 7: SecAirTest10_WaitRich, SecAirTest11_NextStep, SecAirTest12_HoldRich, SecAirTest1_WaitPumpOn … |
| `$04A8` | `SecAirTestStepSaved` | Вторичный воздух: шаг прошлой попытки |  | 1: SecAirTest8_SetTrim | 4: SecAirTest11_NextStep, SecAirTest14_Pass, SecAirTest6_Begin |
| `$04A9` | `SecAirPulsewidthRef_HB` | Вторичный воздух: длительность впрыска в начале проверки |  | 1: SecAirTest_CheckFuelSteady | 1: SecAirTest1_WaitPumpOn |
| `$04AA` |  | Младший байт `SecAirPulsewidthRef_HB` |  | 1: SecAirTest_CheckFuelSteady | 1: SecAirTest1_WaitPumpOn |
| `$04AB` | `SecAirTestRetries` | Вторичный воздух: повторы |  | 2: SecAirTest14_Pass, SecAirTest_CheckFuelSteady | 3: SecAirTest14_Pass, SecAirTest5_Retry |
| `$04AD` | `AirPumpDelayEvents` | Вторичный воздух: события до начала проверки |  | 2: CrankInterrupt_CalculateFuel, MonitorSecondaryAir | 2: CrankInterrupt_CalculateFuel, MonitorSecondaryAir |
| `$04AE` | `AcClutchOnDelay` | Задержка муфты кондиционера при торможении двигателем |  | 2: AcState9_13_ClutchOn, UpdateAcClutchOnDelay_SM | 2: DecideToUseDecelFuelCut, UpdateAcClutchOnDelay_SM |
| `$04AF` | `EgrMonFailCount` | Монитор EGR: неудачные проходы |  | 1: EgrMon_FailedPass | 1: EgrMon_FailedPass |
| `$04B0` | `FuelSysHealCounter` | Монитор топливной системы: счётчик снятия ошибки |  | 2: MonitorFuelSystemLean, MonitorFuelSystemRich | 9: FuelSysLean_FailedPass, MonitorFuelSystemLean, MonitorFuelSystemRich |
| `$04B1` | `PteRampHighMap` | Нарастание обогащения при высоком MAP |  | 4: CalculatePartThrottleEnrichmentAndLatency_MM | 2: CalculatePartThrottleEnrichmentAndLatency_MM |
| `$04B2` | `SecAirTrimStep_NeverWritten` | Сравнивается, но не записывается, всегда 0 |  | 2: DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1 | 0 |
| `$04B3` | `DiagCounter_DSO2SensorSigned` | Коррекция от заднего датчика O2, со знаком | % = код со знаком / 512 | 4: DIDNT_2SCOMPLEMENT_OVERFLOW_UNDERFLOW1, DecrementDSO2SensorDiagnosticCounter_MM, SecAirTest10_WaitRich, SecAirTest12_HoldRich | 2: DecrementDSO2SensorDiagnosticCounter_MM, SecAirTest8_SetTrim |
| `$04B4` | `DiagCounter_DSO2SensorDiagnostics` | Время между шагами этой коррекции |  | 1: DecrementDSO2SensorDiagnosticCounter_MM | 3: DecrementDSO2SensorDiagnosticCounter_MM, SecAirTest6_Begin |
| `$04B5` | `DiagCounter_KnockSensorActive` | Проверка датчика детонации: время вне пределов |  | 1: IncrementOrClearKnockDiagCounter_SM | 2: IncrementOrClearKnockDiagCounter_SM |
| `$04B6` | `SystemStatusFlags` | Флаги состояния системы, см. биты | флаги | 27: CalculateTargetIdleSpeed_MM, CalculateVariableRevLimit_MM, CheckFuelLevelNoChange_SM, CheckFuelLevelVoltsHigh_SM … | 15: CalculateTargetIdleSpeed_MM, CheckFuelLevelNoChange_SM, CheckFuelLevelVoltsHigh_SM, CheckFuelLevelVoltsLow_SM … |
| `$04B7` | `VarRevLimitCounterA` | Переменный ограничитель: задержка включения |  | 1: StoreVariableRevLimit | 3: StoreVariableRevLimit, TurnOffVariableRevLimit |
| `$04B8` | `VarRevLimitCounterB` | Переменный ограничитель: задержка выключения |  | 1: StoreVariableRevLimit | 2: StoreVariableRevLimit, TurnOffVariableRevLimit |
| `$04B9` | `VariableRevLimit` | Переменный ограничитель оборотов; в B4CC $FF | об/мин = код x 32 | 2: Cutout_DetermineLimpModeCutoutRPM, Cutout_SetOBCodeAndShutdown | 9: CalculateVariableRevLimit_MM, StoreMAPVoltsAndCalcMAPValue, StoreVariableRevLimit, TurnOffVariableRevLimit … |
| `$04BA` | `VarRevLimitMAPRef` | Переменный ограничитель: порог MAP по барометру | кПа = код x 0,410 | 3: StoreVariableRevLimit, TPSandMAP_OK, TurnOnVariableRevLimitNow | 1: CalculateVariableRevLimit_MM |
| `$04BB` | `FuelLevelCorrected` | Уровень топлива, исправленный по напряжению батареи |  | 4: CheckFuelLevelNoChange_SM, FilterFuelLevel_SM | 3: FilterFuelLevel_SM |
| `$04BC` | `FuelLevelPrevious` | То же, шаг назад |  | 1: CheckFuelLevelNoChange_SM | 2: FilterFuelLevel_SM |
| `$04BD` | `FuelLevelAtStart` | То же, в начале |  | 1: CheckFuelLevelNoChange_SM | 1: FilterFuelLevel_SM |
| `$04BE` | `Timer_ThermostatDiagnostics` | Проверка термостата: время |  | 1: VerifyOperationOfThermostat_MM | 3: StoreMAPVoltsAndCalcMAPValue, UseDefaultCoolantTempLimpIn_MM, VerifyOperationOfThermostat_MM |
| `$04BF` | `DebugRAM` | Режим разработки: флаги | флаги | 2: DebugMode_InjectorOverride, DebugMode_SparkOverride | 0 |
| `$04C0` | `DebugTemp0` | Режим разработки: угол опережения |  | 1: DebugMode_SparkOverride | 0 |
| `$04C1` | `DebugTemp1` | Режим разработки: длительность впрыска |  | 2: DebugMode_InjectorOverride | 0 |
| `$04C2` | `DebugTemp2` | Режим разработки: младший байт длительности |  | 1: DebugMode_InjectorOverride | 0 |
| `$04C3` | `DebugTemp3` | Быстрый режим линии: биты запроса |  | 1: DebugMode_EnterFastSerial | 2: AltSerialComsRoutine, DebugMode_EnterFastSerial |
| `$04C4` | `DebugTemp4Counter` | В этом коде не используется |  | 0 | 0 |
| `$083E` | `Unref_083E` | Названо в исходном дизассемблере, обращений в коде нет |  | 0 | 0 |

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
| 6 | флаг неисправности: низкое напряжение датчика уровня топлива |
| 5 | флаг неисправности: высокое напряжение датчика уровня топлива |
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
| 3 | скачок скорости на 23 % и больше после включения круиза |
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
| 2 | ячейка цилиндра 2: фаза без продувки закончена |
| 1 | ячейка цилиндра 1: фаза без продувки закончена |
| 0 | ячейка цилиндра 3: фаза без продувки закончена |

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

### `$010E` `ObdMonStatus_O2Response`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0111` `ObdMonStatus_Catalyst`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0112` `ObdMonStatus_SecondaryAir`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0113` `ObdMonStatus_O2HeaterUp`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0114` `ObdMonStatus_O2HeaterDown`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0115` `ObdMonStatus_Egr`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0116` `ObdMonStatus_EvapPurge`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0117` `ObdMonStatus_FuelRich`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0118` `ObdMonStatus_FuelLean`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$0119` `ObdMonStatus_Misfire`

| Бит | Значение |
|---|---|
| 7 | разрешён |
| 6 | завершена в этой поездке |
| 5 | ошибка подтверждена |
| 3 | не пройдена |
| 2 | проверка идёт |
| 0 | есть ошибка для выдачи |

### `$011A` `ObdStatusFlags`

| Бит | Значение |
|---|---|
| 7 | лампа Check Engine включена |
| 6 | конец поездки обработан |
| 5 | цикл прогрева засчитан |
| 4 | частота пропусков опасна для катализатора |
| 3 | лампа мигает (пропуски опасны для катализатора) |
| 2 | удачная поездка засчитана |
| 1 | ждёт монитор с более высоким приоритетом |
| 0 | активен мешающий монитор или ошибка |

### `$012B` `MisfireCondFlags`

| Бит | Значение |
|---|---|
| 7 | условия сохранены |
| 6 | условия совпали, снятие возможно |
| 1 | созревает ошибка пропусков |

### `$014D` `LowFuelState`

| Бит | Значение |
|---|---|
| 2 | бак был почти пуст |

### `$0187` `FuelSysMonFlags`

| Бит | Значение |
|---|---|
| 6 | идёт время запрета |
| 3 | результат «богато» засчитан |
| 1 | результат «бедно» засчитан |

### `$01E8` `SecAirWindowFlags`

| Бит | Значение |
|---|---|
| 7 | время насоса израсходовано |
| 6 | обороты выше верхнего предела |
| 5 | обороты ниже нижнего предела |
| 4 | MAP выше верхнего предела |
| 3 | MAP ниже нижнего предела |
| 2 | ОЖ выше верхнего предела |
| 1 | ОЖ ниже нижнего предела |
| 0 | холодный пуск: длинная работа насоса |

### `$01FD` `CoolingDemandFlags`

| Бит | Значение |
|---|---|
| 7 | зона температуры для компрессора, старший бит |
| 6 | зона температуры для компрессора, младший бит |
| 5 | зона давления кондиционера, старший бит |
| 4 | зона давления кондиционера, младший бит |
| 3 | зона температуры для вентилятора, старший бит |
| 2 | зона температуры для вентилятора, младший бит |
| 1 | зона скорости, старший бит |
| 0 | зона скорости, младший бит |

### `$0463` `EvapTestFlags`

| Бит | Значение |
|---|---|
| 7 | монитор управляет клапаном продувки |
| 6 | монитор завершён, продувка возвращается |
| 4 | опорные значения сохранены |
| 1 | условия холостого хода потеряны |

### `$049E` `BitFlags049E`

| Бит | Значение |
|---|---|
| 6 | проверка температуры для обратной связи выполнена |
| 5 | ошибка MAP и барометра, ожидание снятия |
| 4 | действует коррекция от заднего O2 |
| 3 | нет датчика наружного воздуха, взят датчик батареи |
| 2 | обучение запрещено выше предела оборотов |
| 1 | выключатель ГУР проверен |
| 0 | ISO 9141: виден стартовый шаблон |

### `$04B6` `SystemStatusFlags`

| Бит | Значение |
|---|---|
| 7 | целевые холостые обороты заданы сканером |
| 6 | отсечка топлива переменным ограничителем |
| 5 | бак почти пуст, мониторы OBD-II остановлены |
| 4 | холодный старт ОЗУ, первое чтение уровня топлива задаёт фильтр |
| 3 | уровень топлива не учитывается из-за неисправности |
| 2 | соленоид блокировки включался (проверка проскальзывания) |
| 1 | опорная точка дросселя сброшена холодным стартом ОЗУ |
| 0 | запрошена лампа зарядки |
