# Справочник калибровочных таблиц

Сгенерировано `tools/gen_cal_docs.py` из описаний таблиц (взятых из файлов определений MP Tune). Адреса одинаковы для всех калибровок на коде B4CC. Описания оставлены в оригинале на английском (многие из них пока заглушки), кроме мест, где адрес или полное имя из MP Tune не совпадает с кодом: там описание говорит, что делает код, и приводит адрес или имя из MP Tune.

Коды типов: 0 = 2D-кривая «точка-наклон», 2 = 2D-кривая (другой формат), 3 = байтовая константа, 4 = 16-битная константа, 5 = битовые флаги, 7 = 3D-карта (строки x столбцы), 9 = список адресов, 11 = таблица шагов лямбда-регулятора, 17 = 3D-карта со своей осью.

## 0 - Setup / Cal Configuration

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$B806` | `PARTREV` | Revision Level | 3 |  |
| `$B807` | `RFINO3` | RFINO3 | 3 |  |
| `$B808` | `RFINO2` | RFINO2 | 3 |  |
| `$B809` | `RFINO1` | RFINO1 | 3 |  |
| `$B80A` | `RFINO0` | RFINO0 | 3 |  |
| `$B80B` | `RFIREV` | RFIRevision | 3 |  |
| `$B80C` | `BITSUM` | ChecksumValue | 3 |  |
| `$B80D` | `CODE13` | CODE13 | 3 |  |
| `$B80E` | `CODE12` | CODE12 | 3 |  |
| `$B80F` | `CODE11_` | CODE11  | 3 |  |
| `$B810` | `CODE10_` | CODE10  | 3 |  |
| `$B811` | `CONFIG` | ConfigurationFlags | 5 | These are the factory configuration options. |
| `$B812` | `CONFIG2` | ConfigurationFlags2 | 5 | These are the factory configuration options. |
| `$B813` | `CCDCFG` | CCDConfigConstant | 5 | CCD Bus configuration constant. Not sure of usage. |
| `$B814` | `CCDCF2` | CCDConfigConstant2 | 5 | CCD Bus configuration constant. Not sure of usage. |
| `$B815` | `CCDCF3` | CCDConfigConstant3 | 5 | CCD Bus configuration constant. Not sure of usage. |
| `$B816` | `CCDCF4` | CCDConfigConstant4 | 5 | CCD Bus configuration constant. Not sure of usage. |
| `$B817` | `IPLMSK1` | PowerLossLightMask | 5 | Illuminate PowerLoss Light Mask1. These errors alert the driver. |
| `$B818` | `IPLMSK2` | PowerLossLightMask2 | 5 | Illuminate PowerLoss Light Mask2. These errors alert the driver. |

## 0 - Setup / Cal ID

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$B800` | `IDCODE_1` | IDCODE 1 | 3 |  |
| `$B801` | `IDCODE_2` | IDENT2 | 3 |  |
| `$B802` | `PARTNO3` | PARTNO3 | 3 | Part Number prefix. The 1st 4 digits of the Mopar PN for this ECU. |
| `$B803` | `PARTNO2` | PARTNO2 | 3 | Part Number prefix. The 1st 4 digits of the Mopar PN for this ECU. |
| `$B804` | `PARTNO1` | PARTNO1 | 3 | Part Number prefix. The 1st 4 digits of the Mopar PN for this ECU. |
| `$B805` | `PARTNO0` | PARTNO0 | 3 | Part Number prefix. The 1st 4 digits of the Mopar PN for this ECU. |

## 0 - Setup / Transfer Functions

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CEE6` | `O2MIDX` | HighLimitForInMiddleDeterminationX | 3 |  |
| `$CEEB` | `MAPHI` | HiMAP3DInputModifierFromMAP | 0 |  |
| `$CEFE` | `MAPWOT` | ModifiedMAPforWOTEnrichment | 0 | Output is used as the input to the WOT Enrich 3D table |
| `$CF11` | `MAPPTE` | ModifiedMAPforPTEEnrich Others | 0 | Output is used as the input to the PTE Enrich 3D table |
| `$CF24` | `MAPHIP` | HiMAP3DInputModifierFromMAPPart | 0 | HiMAP3DInputModifierFromMAPPart |
| `$CF37` | `MAPHII` | HiMAP3DInputModifierFromMAPIdle | 0 | HiMAP3DInputModifierFromMAPIdle |
| `$CF4A` | `MAPMOD` | ModifiedMAPFor3DTable nonfuelspark | 0 |  |
| `$CF5D` | `RPMSCL` | RPM3DInputModifierFromRPM | 0 | Output is used as the input to the 3D tables |
| `$D423` | `FASTDA` | FastDataOutputAddressTable | 9 |  |
| `$E026` | `FASTDAX` | FastDataOutputAddressTableX | 9 |  |
| `$E1E4` | `TMPAMB` | TempForScaleAmbientA2D | 0 |  |
| `$E1FF` | `TMPTL1` | TempForColdScaleFromA2D | 0 |  |

## 0 - Setup / Transfer Functions / RPMAverage

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BC36` | `MNCNRP` | Minimum CounterForDeltaRPMRetard | 3 |  |
| `$BC37` | `RPMFC1` | RPMAveragingFactor1 | 3 |  |

## 1 - Fuel / Decel Fuel Shutoff

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C574` | `RVLSPD` | CarSpeedForRevLimitWithTBOff | 3 |  |
| `$C575` | `DCLMER` | MinTimeEngineRunningForDecelFuelShutoff | 3 |  |
| `$C576` | `DCLMCT` | MinCoolantTempForDecelFuelShutoff | 3 |  |

## 1 - Fuel / Individual Cylinder Trim

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C898` | `FANTMP6` | FanTurnOffTempXXSpeed | 3 | Detailed Description3 |
| `$C98F` | `CL2PTR` | Cyl2AdaptiveMemoryPointer | 3 |  |
| `$C990` | `CL1PTR` | Cyl1AdaptiveMemoryPointer | 3 |  |
| `$C991` | `CL3PTR` | Cyl3AdaptiveMemoryPointer | 3 |  |
| `$C992` | `CL2LMT` | Cyl2TrimLimit | 3 |  |
| `$C993` | `CL1LMT` | Cyl1TrimLimit | 3 |  |
| `$C994` | `CL3LMT` | Cyl3TrimLimit | 3 |  |
| `$C995` | `CL2INC` | Cyl2TrimIncrement | 3 |  |
| `$C996` | `CL1INC` | Cyl1TrimIncrement | 3 |  |
| `$C997` | `CL3INC` | Cyl3TrimIncrement | 3 |  |
| `$C998` | `CLTRMN` | MinimumCylinderTrim | 3 |  |
| `$C999` | `CLTRP2` | Cyl2TrimValueForPurgeVolume | 3 |  |
| `$C99A` | `CLTRP1` | Cyl1TrimValueForPurgeVolume | 3 |  |
| `$C99B` | `CLTRP3` | Cyl3TrimValueForPurgeVolume | 3 |  |

## 1 - Fuel / Modifiers

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BE63` | `STFBAR` | FuelStartReductionFromBaro | 0 | Start fuel uSec = [ STRTFL * STRTFL * (1 - STFBAR - STFTMP) * EPPMUL + (BATOFF * 4) ] * 4. This decreases fuel slightly at higher altitudes to account for thinner air. |
| `$BE8A` | `RUNTMP` | ModifierOf ENGTMP FromStalltime | 0 | Delta modifier added to engine temp after a stall before key on. This is to approximate heat soak |
| `$C0CA` | `WOTENR` | WOTEnrichmentFromRPMAndMAP | 7 |  |
| `$C166` | `CURV3D` | CurveABC 3DTable | 17 | Fuel Modifier from coolant temp and time. |
| `$C1C3` | `CLDLDP` | ColdLoad3DTableOffIdle | 17 | Base Fuel Modifier for Off-Idle |
| `$C220` | `CLDLDI` | ColdLoad3DTableIdle | 17 | Base Fuel Modifier for Idle |
| `$C27D` | `WOTMUL` | MultiplierForWOTENR | 3 | Subtracts round(ThrottleEnrichmentFactor x WOTMUL / 256) from BaseFuelModifier before the enrichment multiplication; zero removes this subtractive term. |
| `$C4F5` | `AMLIML` | MinMultiplierCannotBeBelow80 | 3 | AutoCal Range Of Authority where MinMultiplier=.5+AMLIML/512 (cannot be below $80) |
| `$C4F9` | `PEFMUL` | PumpingEfficiencyMAPMultiplier | 0 | Pumping Efficiency multiplier from MAP |
| `$C510` | `PEFTBL` | PumpingEfficiency FromRpm | 0 | Pumping Efficiency |
| `$C51F` | `KNNRCH` | EnrichmentFromTotalKnock | 3 | Multiplied by total knock to calculate knock enrich factor. |
| `$C52E` | `DFSMPL` | MAPDecelFuelShutoffTimeLimitON | 3 |  |
| `$C52F` | `DFRPM1` | DecelFuelShutoffTurnonLimitFromCoolantTemp | 0 | DecelFuelShutoffTurnonLimitFromCoolantTemp |

## 1 - Fuel / Modifiers / Baro Enrichment

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C27E` | `BAROCP` | BaroCompensationOfWarmupFactor FromBaro | 0 | Baro compensation of Warmup Factor |
| `$C28D` | `BARENR` | FuelEnrichmentFromBaro | 0 | Baro enrichment factor |
| `$C29C` | `BARMAP` | MAPMultiplierForBARENR | 0 | Baro enrichment factor multiplier from MAP |

## 1 - Fuel / Modifiers / ChargeTemp Enrichment

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C2AB` | `BARRPM` | RPMMultiplierForBARENR | 0 | Baro enrichment factor multiplier from RPM |
| `$C2CA` | `AIRTMP` | FuelEnrichmentFromChargeTemp | 0 | Charge Temp Factor. Note that this is an unfiltered charge temp voltage, so higher numbers are lower temps |
| `$C2DD` | `AIRMAP` | MAPMultiplierForAIRTMP | 0 | Charge temp enrichment factor multiplier from MAP |

## 1 - Fuel / O2 Feedback Control / Adaptive Memory Timer

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C455` | `O2TIME` | DelayTimeToClosedLoop | 3 | DelayTimeWhenGoingClosedLoop. o2 voltage must trigger timer, ie must gt O2TLMH or lt O2TLML.Each 1 is 2.8 sec, cannot exceed $7f |
| `$C457` | `CLTEMP` | TempToStartCLTIMETimer | 3 | Temperature to start CLTIME Timer - $94 = 70degreesF |
| `$C4A3` | `SECRMP` | SecondaryRamp | 11 | Lower RPM Boundary - RPM/32 |
| `$C4CF` | `AMTEMP` | StartTempToSelectHotOrColdAMTimer | 3 | Starting Temp to select hot or cold AM timer |

## 1 - Fuel / O2 Feedback Control / Adaptive memory

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C4D0` | `AMTPSW` | TempPointToEnableSelectedAMTimer | 0 | AM temp inhibit time from coolant temp |
| `$C4DF` | `MP1` | AutoCalMapCellBoundary1 | 3 | AutoCalMapCellBoundary1 |
| `$C4E0` | `MP2` | AutoCalMapCellBoundary2 | 3 | AutoCalMapCellBoundary1 |
| `$C4E1` | `MP3` | AutoCalMapCellBoundary3 | 3 | AutoCalMapCellBoundary1 |
| `$C4E2` | `MP4` | AutoCalMapCellBoundary4 | 3 | AutoCalMapCellBoundary1 |
| `$C4E3` | `MP5` | AutoCalMapCellBoundary5 | 3 | AutoCalMapCellBoundary1 |
| `$C4E4` | `DLTMAP` | MapHysteresisAtMapCellBoundaries | 3 | Map Hysteresis At Map Cell Boundaries |
| `$C4E5` | `R1` | RPMCellBoundaryInRPMover32 | 3 | RPM Cell Boundary |
| `$C4E6` | `DLTRPM` | DeltaRPMAtRPMBoundariesInRPMOver32 | 3 | Delta RPM at RPM Boundaries |
| `$C4E7` | `IDLOFS` | DeltaForIdleRPMForClosedThrottleCell | 3 | RPM Delta for Idle RPM For Closed Throttle Cell |
| `$C4E8` | `HYTRPM` | HysteresisFor IDLOFS | 3 | Hysteresis for IDLOFS |
| `$C4E9` | `CELCHG` | BitsChangePerUpdateWithinACell | 3 | Number of Bits Change Per Update Within A Cell |
| `$C4EA` | `AMUPDT` | EPPsBetweenCalChangeUpdateOpenThrottle | 3 | EPPs Between Cal Change Update (Open Throttle) |
| `$C4EB` | `AMUPDI` | EPPsBetweenCalChangeUpdateClosedThrottle | 3 | EPPs Between Cal Change Update (Closed Throttle) |
| `$C4EC` | `CALTHP` | O2ControllerDeadbandLimitForUpdatingCellsPos | 3 | O2 Controller Deadband Limit For Updating Cells |
| `$C4ED` | `CALTHN` | O2ControllerDeadbandLimitForUpdatingCellsNeg | 3 | O2 Controller Deadband Limit For Updating Cells |
| `$C4EE` | `MAPLIM` | NoCellUpdateAboveThisMAP | 3 | No Cell Update Above This MAP |
| `$C4EF` | `MAPDEC` | NoCellUpdateAndO2CNTRHeldBelowThisMap | 3 | No Cell Update And O2CNTR Held Below This Map. Set to 0xff to disable O2 feedback. |
| `$C4F0` | `RPMLM2` | NoCellUpdateAboveThisRPMInRPMOver32 2 | 3 | No Cell Update Above This RPM - in rpms/32 |
| `$C4F1` | `RPMLIM` | NoCellUpdateAboveThisRPMInRPMOver32 | 3 | No Cell Update Above This RPM - in rpms/32 |
| `$C4F2` | `PWMIN` | NoCellUpdateBelow PWMIN Pulsewidth | 4 | No Cell Update below PWMIN - this value times 4 uSec |
| `$C4F4` | `AMLIMH` | MaxMultiplierCannotBeAbove7F | 3 | AutoCal Range Of Authority where MaxMultiplier=1+AMLIMH/512 (cannot exceed $7f) |

## 1 - Fuel / O2 Feedback Control / O2 Controller

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C44C` | `RIDLST` | OpenLoopEnrichFactorWhenSettingMinThrottleOpening | 3 | Open loop enrich factor when setting min throttle blade opening (actuator test #70) |
| `$C44F` | `O2TLMH` | HighLimitForDelayedSwitchToClosedLoop | 3 | HighLimitForDelayedSwitchToClosedLoop |
| `$C450` | `O2TLML` | LowLimitForDelayedSwitchToClosedLoop | 3 | LowLimitForDelayedSwitchToClosedLoop |
| `$C451` | `O2HIGH` | HighLimitForImmediateSwitchToClosedLoop | 3 | HighLimitForImmediateSwitchToClosedLoop $26 = 0.73v |
| `$C452` | `O2LOW` | LowLimitForImmediateSwitchToClosedLoop | 3 | LowLimitForImmediateSwitchToClosedLoop |
| `$C453` | `O2MIDH` | HighLimitForInMiddleDetermination | 3 | HighLimitForInMiddleDetermination |
| `$C454` | `O2MIDL` | LowLimitForInMiddleDetermination | 3 | LowLimitForInMiddleDetermination. Used for Reverting to openLoop, Setting fault21, outputting O2 level to miller tool |
| `$C458` | `CLTIME` | ClosedLoopTimeFromEngTempAtStartup FromTemp | 0 | Leave at one - 2.8 sec |
| `$C46B` | `O2LIMH` | O2RangeLimitHigh | 3 | O2 Range Of Authority MaxMultiplier=1+O2LIMH/512 (cannot be above $7f) |
| `$C46C` | `O2LIML` | O2RangeLimitLow | 3 | O2 Range Of Authority MinMultiplier=.5+O2LIML/512 (cannot be below $80) |

## 1 - Fuel / O2 Feedback Control / O2 Controller Ramps

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C46D` | `BOOSTP` | AdjustO2ResponseForPTEWhenMapAboveThis | 3 | Zero percent limit on lean O2CNTR if MAP gt BOOSTP and no PTE |
| `$C477` | `PRIRMP` | PrimaryRamp | 11 | Lower RPM Boundary - RPM/32 |

## 1 - Fuel / Running

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BE96` | `SFDCAY` | FuelStartDecayIntoRun | 0 | Start fuel uSec = [ STRTFL * STRTFL * (1 - STFBAR - STFTMP) * EPPMUL + (BATOFF * 4) ] * 4. This allows fuel to decay gradually after the start-run transition. |
| `$BEA5` | `BATOFF` | FuelBatteryOffset | 0 | Compensates for slower opening times of injectors with lower voltage. |
| `$BEB8` | `DFPART` | DensityFactorPartThrottle | 3 | DensityFactor for part throttle. Multiplied by MAP and the 3D table value. |
| `$BEB9` | `MAPMIN` | MinimumMAPForFuelCalculation | 3 |  |
| `$BEBA` | `MAPFAC` | FuelPressureFactor | 0 | Unsigned Q8 injector pressure factor from max(BARO minus MAP, 0); applied to pulse width before latency. Cannot exceed 255/256. |
| `$BEC9` | `PRTTBL` | FuelFromRPMAndMAP | 7 |  |
| `$C0B4` | `UNLOAD` | DeltaThrottleFrom MINTHR ToUnloadCrankingFuel | 3 |  |

## 1 - Fuel / Starting

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BD6A` | `RETSPD` | RetardFromSpeed | 2 | Retard from Speed. |
| `$BDAD` | `PRSHOT` | KeyOnPrimePW | 0 | Prime Fuel Shot before cranking |
| `$BDBC` | `STRTFL` | StartFuel FromTemp | 0 | Start fuel uSec = [ STRTFL * STRTFL * (1 - STFBAR - STFTMP) * EPPMUL + (BATOFF * 4) ] * 4 |
| `$BDE3` | `STRLMT` | ColdestTempAllowedAtClosedThrottle | 3 | Coldest temperature accepted as input to STRTFL table - anything below this value will be replaced with this value |
| `$BDE4` | `STFLOI` | StartFuelOffIdleFactor fromRPM | 0 |  |
| `$BE0B` | `STFLID` | StartFuelIdleFactor fromRPM | 0 |  |
| `$BE32` | `STFTMP` | FuelStartFuelFromCoolant | 0 | Start fuel uSec = [ STRTFL * STRTFL * (1 - STFBAR - STFTMP) * EPPMUL + (BATOFF * 4) ] * 4 |
| `$BE41` | `EPPMUL` | FuelStartFuelPerEPP | 0 | Start fuel uSec = [ STRTFL * STRTFL * (1 - STFBAR - STFTMP) * EPPMUL + (BATOFF * 4) ] * 4. This table decreases fuel for each engine rotation while starting |
| `$BE5C` | `STFTM2` | FuelStartFuelFromCoolant2 | 0 | Start fuel uSec = [ STRTFL * STRTFL * (1 - STFBAR - STFTMP) * EPPMUL + (BATOFF * 4) ] * 4 |
| `$BE95` | `RUNLMT` | MaxAllowableTempFor RUNTMP | 3 | Max allowable temp for RUNTMP (heat soak approximation) |

## 1 - Fuel / Transient Enrichment

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BFED` | `PTEADJ` | EnrichAdjust FromMap | 7 |  |
| `$C089` | `PTENRP` | EppPerAmountForIncreasingMultiplier | 4 | EPP per amount for increasing multiplier |
| `$C08B` | `PTENRN` | EppPerAmountForDecreasingMultiplier | 3 | EPP per amount for decreasing multiplier |
| `$C08C` | `PTENRD` | AmountForDecreasingMultiplier Negative | 3 | Amount for decreasing multiplier (neg number) |

## 1 - Fuel / Transient Enrichment / Decel LO / Decreasing MAP LO

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C328` | `DECEL` | DecelLeanoutFactorMAP FromTemp | 0 |  |
| `$C337` | `DECTRG` | DeltaMapTriggerForNoIncrementalLeanout | 3 | delta map trigger level for no incremental leanout |
| `$C338` | `DTRG2` | DeltaMapTriggerForMaxLeanout | 3 | delta map trigger level for max leanout on decel |
| `$C339` | `DECHYS` | DeltaMapHysteresisonTriggerLevels | 3 | delta map hysteresis on trigger levels |
| `$C33B` | `LOTRPM` | MinRpmForMapLeanout | 3 | No map leanout if below this RPM |
| `$C33C` | `DCELTM` | O2CNTRInhibitAfterLeanoutDone | 3 | O2CNTR inhibit after MAP/THR leanout is done (times 11 ms) |

## 1 - Fuel / Transient Enrichment / Decel LO / Decreasing TPS LO

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C307` | `AESLOP` | DeltaMAPEnrichment FromTemp | 0 | Transient Enrichment PW Addition |
| `$C316` | `LOTTHR` | DecelLeanoutFactor FromTemp | 0 | Decel leanout factor - THR based. When Y is zero, factor is 1.00 |
| `$C325` | `LOTTRG` | DeltaTriggerForDecelLeanout | 3 | Main trigger (Delta trigger level for THR leanout) - Delta THR. MP Tune definition lists it at $186B; the code reads it at $C325. |
| `$C326` | `LOTRG2` | SecondDecelLeanoutTrigger | 3 | Second trigger - leanout inc toward 1 when between triggers |
| `$C353` | `LMAPTC` | TimeConstant | 0 | lean out time constant based on MAP |

## 1 - Fuel / Transient Enrichment / Decel Lean-out / Decreasing MAP LO

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C327` | `LOTHYS` | LeanoutDeltaThrottleHysteresis | 3 | hysteresis about delta THR trigger levels |

## 1 - Fuel / Transient Enrichment / Part Throttle Enrichment

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C08D` | `PTENUM` | NumberToReturnToHOTMAP | 3 | No of PTENRD below PTELMT that PT enrich must be to return to HOTMAP spark advance after maxed out |

## 1 - Fuel / Transient Enrichment / PumpShot Calculation / AIS PumpShot

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C35A` | `LOTIME` | DecelLeanoutTimeConstant FromTemp | 0 | Leanout Time Constant based on Delta THR - uses average throttle |

## 1 - Fuel / Transient Enrichment / PumpShot Calculation / MAP PumpShot

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C2F5` | `POSSLP` | DeltaTPSEnrichmentFactor | 0 | Throttle Transient Enrich PW Addition |
| `$C304` | `MAPTRG` | DeltaMapTriggerLevel | 3 | MAP Delta required to trigger transient enrichment |
| `$C306` | `OCTAE` | FakeDeltaMapIncrease | 3 | Fake Delta Map Increase. AVMAP is set to (MAP-OCTAE) any time throttle is just opened. |

## 1 - Fuel / Transient Enrichment / PumpShot Calculation / TPS PumpShot

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C2E8` | `AIRRPM` | RPMMultiplierForAIRTMP | 0 | Charge temp enrichment factor multiplier from RPM |
| `$C2F3` | `POSTRG` | PositiveTransientTriggerLevel | 3 | Positive Transient Enrich Trigger Level in volts times 0.02 |
| `$C2F4` | `THRMAX` | MaxDeltaTHR | 3 | Max Delta THR (THR-AVTHR-POSTRG) - value of $26 is .51 volts |

## 2 - Spark / Knock Retard / Adaptive Retard

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BB86` | `KNKMAP` | MinimumMAPforKnockRetard | 3 |  |
| `$BBC9` | `RETMAX` | MaxKnockRetardFromMap | 0 | Maximum Knock Retard from Map |
| `$BBD4` | `ARMAP` | AdaptiveRetardFromMAP | 0 | This table is reduced by the value in #002b (0, 1/4, 1/2, 3/4, or 1) depending on the boost control routine. And the result is subtracted from the advance calculated by 8010 or 805b |
| `$BBEF` | `ARRPM` | AdaptiveRetardFromRPM | 0 | The result of this table is multiplied by #002b (0, 1/4, 1/2, 3/4, or 1) and subtracted from the table at #8098 |
| `$BC0A` | `ARMPIC` | AdaptiveRetard MinMAPForAdjustment | 3 | ff disables the Adaptive Knock Retard |
| `$BC0B` | `ARINDX` | AdaptiveRetardIndexBase 80 | 3 |  |
| `$BC0C` | `ARSUB2` | AdaptiveRetardFactorSubtract2 | 3 |  |
| `$BC0D` | `ARCMSK` | AdaptiveRetardCounterMask | 3 |  |
| `$BC0E` | `ARTM5P` | AdaptiveRetardTimeOver5psiBoost | 3 |  |
| `$BC0F` | `TOTKRT` | TotalKnockRetardRef | 3 |  |
| `$BC10` | `ARMINT` | AdaptiveRetardMinimumTemp | 3 |  |
| `$BC11` | `ARCMS2` | AdaptiveRetardCounterMask2 00 | 3 |  |

## 2 - Spark / Knock Retard / Normal Knock

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BAE6` | `WOTMRP` | AdvanceFromMAPAndRPMWarmFull | 7 |  |
| `$BB87` | `ARSUBC` | AdaptiveRetardFactorSubtract | 3 |  |
| `$BB88` | `KNAMAP` | MinMAPForAverageKnockVoltCalc | 3 |  |
| `$BB89` | `KNARPM` | MinRPMForAverageKnockVoltCalc | 3 |  |
| `$BB8A` | `KNARPX` | MaxRPMForAverageKnockVoltCalc | 3 |  |
| `$BB8B` | `KNACLT` | MinCoolantTempForAverageKnockVoltCalc | 3 |  |
| `$BB8C` | `KNAIAT` | MinChargeTempForAverageKnockVoltCalc | 3 |  |
| `$BB8D` | `KNAERT` | MinEngRunTImeForAverageKnockVoltCalc | 3 |  |
| `$BB8E` | `KNADFT` | DefaultKnockVoltsAverage | 3 |  |
| `$BB8F` | `KNAMAX` | MaxAverageKnockVolts | 3 |  |
| `$BB90` | `KNAMIN` | MinAverageKnockVolts | 3 |  |
| `$BB91` | `KNADF2` | DefaultKnockVoltsAverage2 | 3 |  |
| `$BB92` | `KNATPS` | MinThrotPosForAverageKnockVoltCalc | 3 |  |
| `$BB93` | `DLTKNK` | KnockSensorVoltageForKnock FromRpm | 0 | Input from the knock sensor that is above this voltage is considered Knock. |
| `$BBAA` | `RTRDRT` | KnockRetardRateNoBoost | 0 | Retard rate from Knock, no boost. In half degreesn. MP Tune definition lists it at $1BB9; the code reads it at $BBAA. |
| `$BBB1` | `KNKLIM` | MaxKnockRetard | 3 | Knock Limit in 1/2 degrees. MaxRetard = KNKLIM if throttle is above THRKNK and RPM is below KLMRPM |
| `$BBB2` | `THRKNK` | DeltaAbove MINTHR | 3 | Delta above MINTHR for knock detect |
| `$BBB3` | `KLMRPM` | MinKnockDetectRpm | 3 | RPMS for Knock |
| `$BBB4` | `KNKRPM` | MinRpmforKnockRetard | 3 | Minimum RPM for Knock Retard |
| `$BBB6` | `INNBNK` | KnockRetardIncrProduct NoBoostNoKnock | 3 |  |
| `$BBB7` | `INNBSK` | KnockRetardIncrProduct NoBoostSomeKnock | 3 |  |
| `$BBBC` | `INCSRT` | KnockRetardIncreaseRate | 3 | Increase Rate. Recovery from Knock Retard. Rate is 1/2 engine degree every INCSRT+1 * 11ms. Use ONLY 0,1,3,7,f,1f,3f,7f or ff |
| `$BBBD` | `INCSR2` | KnockRetardIncreaseRate2 | 3 | Increase Rate. Recovery from Knock Retard. Rate is 1/2 engine degree every INCSRT+1 * 11ms. Use ONLY 0,1,3,7,f,1f,3f,7f or ff |
| `$BBBE` | `MAXRTD` | MaximumKnockRetardPerCylinder | 0 |  |

## 2 - Spark / Normal Advance

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$B828` | `IDLSET` | ConstantSparkAdvanceWhenSettingMinThrottleOpening | 3 | Constant spark advance setting when setting min throttle blade opening (actuator test #70) |
| `$B829` | `HOTMRP` | AdvanceFromMAPAndRPMWarmIdlePart | 7 |  |
| `$B94D` | `BASADV` | BaseAdvanceFromMAPandCoolant3D | 17 |  |
| `$B9D3` | `IDLADR` | RPMBreakPointForIdleAdvanceTable | 3 |  |
| `$B9D4` | `MDRPMA` | ModifiedDeltaRPMFractionReducing ThresholdA | 3 |  |
| `$B9D5` | `MDRPMB` | ModifiedDeltaRPMFractionReducing ThresholdB | 3 |  |
| `$B9D6` | `IDLADV` | IdleAdvanceFromCoolantTemp | 2 |  |
| `$BA32` | `SPKRT2` | SparkAdvanceRetardedWhenRpmAboveControl2 | 2 | This is how much advance is added to increase engine speed. |
| `$BA45` | `ADO2CL` | AdvanceAddedFromO2FeedbackCounterLimitLow | 3 |  |
| `$BA46` | `ADO2CH` | AdvanceAddedFromO2FeedbackCounterLimitHi | 3 |  |
| `$BA47` | `ADO2C1` | AdvanceAddedFromO2FeedbackCounter1 | 2 |  |
| `$BA5E` | `ADO2C2` | AdvanceAddedFromO2FeedbackCounter2 | 2 |  |
| `$BA75` | `ADVNGM` | AdvanceAddedFromNegMAP | 2 | Added to the total advance. |
| `$BA8C` | `BASCHG` | BaseAdvanceProductFromChargeTemp | 2 | Product is added to the coolant temp base advance. |
| `$BA9B` | `BASMAP` | BaseAdvanceProductFromMAP | 2 | Product is added to the coolant temp base advance. |
| `$BAAA` | `BASRPM` | BaseAdvanceProductFromRPM | 2 | Product is added to the coolant temp base advance. |
| `$BAC1` | `IDLIAT` | IdlePWFactorFromChargeTemp | 2 |  |
| `$BAC8` | `ILDMAP` | IdlePWFactorFromMAP | 2 |  |
| `$BACF` | `ADOTFN` | AdvanceAddedFromOffThrotFuelEnrichTimer | 2 | Added to the total advance. |

## 2 - Spark / Normal Advance / DeltaRPMRetard

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BC27` | `TPSRT2` | RetardFromDeltaTPSOverMINTHR WithAR2 | 2 | Retard from deltaTPS. |
| `$BC32` | `MCTDRE` | MinimumCoolantTempForDeltaRPMEvaluation | 3 | MP Tune definition lists it at $BC34; the code reads it at $BC32. The byte at $BC34 is the rpm limit MRPDRE. |
| `$BC33` | `MMPDRE` | MinimumMAPForDeltaRPMEvaluation | 3 |  |
| `$BC35` | `MSPDRE` | MinimumMPHForDeltaRPMEvaluation | 3 |  |
| `$BD69` | `RTSPMP` | MinimumMAPForRetardFromSpeed | 3 |  |

## 2 - Spark / Normal Advance / RetardFromSpeed

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BC3B` | `ICCNT2` | IdleControlCounterInit2 | 2 |  |

## 2 - Spark / Normal Advance / TPSRetard

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$BC12` | `ARCMS3` | AdaptiveRetardCounterMask3 FF | 3 |  |
| `$BC14` | `MAPLM1` | MAPLimitForTPSRetard NoAR | 3 |  |
| `$BC15` | `RPMRT1` | RPMLimitForTPSRetard NoAR | 3 |  |
| `$BC16` | `TPSLM1` | TPSLimitForTPSRetard NoAR | 3 |  |
| `$BC17` | `TPSFL1` | TPSFilterForTPSRetard NoAR | 3 |  |
| `$BC18` | `TPSRT1` | RetardFromDeltaTPSOverMINTHR NoAR | 2 | Retard from deltaTPS. |
| `$BC23` | `MAPLM2` | MAPLimitForTPSRetard WithAR | 3 |  |
| `$BC24` | `RPMRT2` | RPMLimitForTPSRetard WithAR | 3 |  |
| `$BC25` | `TPSLM2` | TPSLimitForTPSRetard WithAR | 3 |  |
| `$BC26` | `TPSFL2` | TPSFilterForTPSRetard WithAR | 3 |  |

## 2 - Spark / Scatter Control

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$B9E5` | `IDLAD2` | IdleAdvanceFromCoolantTemp2 | 2 |  |
| `$B9F4` | `SSTEMP` | TempAboveWhichSparkScatterIsActive | 3 | Temperature above which spark scatter is active. For road racing, the MP cal has this set to 0xfe. This keeps the revs higher during shifts. |
| `$B9F5` | `SSITIM` | ScatterInhibitTime | 4 | Spark Scatter Inhibit Time in 11ms per bit |
| `$B9F7` | `SSIPRD` | ScatterInhibitBelowThisSpeed | 4 | Spark Scatter inhibited below this speed. The MP MTX cal has this value set to 0xfe33 to keep the revs high during shifts. |
| `$B9F9` | `SPKADD` | SparkAdvanceAddedWhenRpmBelowControl FromDeltaRpm | 2 | This is how much advance is added to increase engine speed. |
| `$BA0C` | `SPKRET` | SparkAdvanceRetardedWhenRpmAboveControl | 2 | This is how much advance is added to increase engine speed. |
| `$BA1F` | `SPKAD2` | SparkAdvanceAddedWhenRpmBelowControl2 FromDeltaRpm | 2 | This is how much advance is added to increase engine speed. |

## 3 - Idle / AIS ACControl

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C5FB` | `ICCNT5` | IdleControlCounterInit5 | 2 |  |
| `$C769` | `DCALRT` | DacalUpdateRate01 03 07 0f 1f 3f 7f ff | 3 |  |
| `$C779` | `AISINC` | AISPOSIncrementForSW2b7 | 3 |  |

## 3 - Idle / AIS Control

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C57E` | `DLYRPM` | RpmTriggerForAisDelay | 3 | Decel AIS RPM trigger (third AIS delay) |
| `$C583` | `AISTRT` | AisStartupPosition FromTemp | 0 | AIS motor startup position from engine temp |
| `$C59A` | `TIMED2` | DecelAisBaseAirflowCurveOffset FromTime2 | 0 |  |
| `$C5A5` | `AISPN` | IdleSpeedParkNeutral FromTemp | 0 | Idle Speed From Temp in park/neutral or manual trans |
| `$C5B0` | `AISCLD` | IdleSpeedDrive FromTemp | 0 | Idle Speed From temp in Drive, auto trans only |
| `$C5EC` | `ICCNT1` | IdleControlCounterInit1 | 2 |  |
| `$C637` | `ACTMP` | Use ACCTBL WhenTempAboveThisElseUse ACPOS | 3 |  |
| `$C638` | `DLYOF1` | UpdateRateOffIdleWhenAisClosing | 3 |  |
| `$C639` | `ADDAIS` | AISAddedFromTimeEngRunning | 0 |  |
| `$C64C` | `CLDPOS` | AisColdPosition FromTemp | 0 | Cold OffIdle AIS Positioning, Increases instantly, decreases after DLYOFI |
| `$C663` | `THRPOS` | AisPosition FromThrottle | 0 | AIS Position from throttle |
| `$C6C0` | `OFFPER2` | AisInstantlyClosesWhenAcDisengages2 | 3 |  |
| `$C88A` | `AISHLM` | AisHighLimitMaxOpenSteps | 3 |  |
| `$C88B` | `CALPOS` | PositionAisMotorIsAtIdle | 3 | AIS: Position electronics thinks motor is (at idle) |
| `$CF80` | `TIMESC` | TimeEngineRunningRescaledFor3D | 0 | Output is used as the input to the 3D tables |
| `$CFB9` | `RPMPOS` | AisPosition FromRpm | 0 | AIS Position from RPMs |
| `$CFCC` | `MPHPOS` | AisPosition FromSpeed | 0 | AisPosition FromSpeed |

## 3 - Idle / AIS Decel

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C57B` | `DFRPM1` | 2050RPM DecelFuelShutoffTurnonLimit | 3 |  |
| `$C57D` | `DLYTM3` | AisDelayAfterThrottleClosesWhenRpmAbove DLYRPM | 3 | Decel AIS Delay after throttle closes when MAP is below DCLMN2 |
| `$C60A` | `ADCINT` | AdvanceDownCoutnerInitial | 2 |  |
| `$C672` | `BARAIS` | BaroCompensation FromBaro | 0 | Barometric compensation factor for AIS control |
| `$C6AC` | `ACCTBL` | ACOffIdleDelta FromSpeed | 0 |  |
| `$C6BF` | `PERKCK` | AcClutchAisAdjustmentConstant | 3 |  |
| `$C6C1` | `AMBAIS` | AmbientTempAISCompensation | 2 |  |
| `$C7CB` | `DAACF` | ACFactorDeltaFromBase | 2 |  |
| `$C7DB` | `DANOM2` | Base nominalCal2 | 3 |  |
| `$C7DD` | `DANOM` | Base nominalCal | 3 |  |
| `$C7DE` | `TIMEDC` | DecelAisBaseAirflowCurveOffset FromTime | 0 |  |
| `$C7ED` | `TEMPDC` | DecelAis FromTemp | 0 |  |
| `$C808` | `MAPFLR` | AdditionToControlMap FromRpm | 0 | AIS Decel Addition to control MAP vs. RPM |
| `$C81B` | `MPTEMP` | TempTermForMapOffset FromTemp | 0 | AIS Decel Temperature Term |
| `$C82A` | `BARFLR` | OffsetCorrectionTo MAPFLR FromBaro | 0 | AIS Decel Offset correction due to baro effect |
| `$C839` | `DCLMIN` | MinLimitOnDecelAisControlledMap | 3 |  |
| `$C83B` | `DLYTIM` | AisDelayAfterThrottleClosesWhenMoving | 3 | Decel AIS Delay after throttle closes when moving |
| `$C87D` | `AISMPH` | RollingAisMaxSpeed | 3 |  |
| `$C87E` | `RPMDLT` | RollingAisMinRpm | 4 |  |
| `$C882` | `ISPDCY` | RollingAisDecay | 3 |  |
| `$C883` | `DECAIS` | RollingAisUpdateRate 01 03 07 0f 1f 3f 7f ff | 3 |  |
| `$C888` | `MPHREF` | SwitchPointForDecelIdleAisControl | 3 | Switch point between Decel or Idle AIS control. Note there is also a 1.5 mph hysteresis |
| `$C88E` | `CALRAT` | AisAdjustRate | 3 | AIS update rate when calibrating - rate=(CALRAT+1)*11ms (can be 0,1,3,7,f,1f,3f,7f,ff) |
| `$C88F` | `DATHOT` | EngineTempToStartCalibratingDacal | 3 |  |
| `$C890` | `DADRPM` | DeltaRpmFromIdleSpeedForDacalUpdate | 3 |  |

## 3 - Idle / Special setup

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$B819` | `IPLMSK3` | PowerLossLightMask3 | 5 | Illuminate PowerLoss Light Mask3. These errors alert the driver. |
| `$B827` | `SPKSET` | ConstantSparkAdvanceWhenSettingBasicTiming | 3 | Constant spark advance setting when setting basic timing (stock 12 degrees) |
| `$C449` | `O2ITIM` | TimeO2InhibitedSwitchingRichIdleToClosedLoop | 3 | O2 is inhibited for this time when switching from rich idle to closed loop idle. MP Tune definition lists it at $802C; the code reads it at $C449. |
| `$C44A` | `IDLDEF` | TargetIdleSpeedDefault | 3 | MP Tune definition lists it at $802D; the code reads it at $C44A. |
| `$C44B` | `RICHSA` | OpenLoopEnrichFactorWhenSettingBasicTiming | 3 | Open loop enrich factor when setting mechanical basic timing |

## 4 - OB, Speed, and Rev Limiter / Decel Fuel Cut

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C525` | `LMPSHF` | OverboostFuelShutoffDisablePointFromMap Limp | 3 | Overboost Shutoff when Wastegate problem has been detected (should not disable this) |
| `$C527` | `DFRPM2` | 2550RPM DecelFuelShutoffUpperRpmLimit | 3 |  |
| `$C528` | `DFS20M` | 20MPHDecelFuelShutoffSpeedLimitOFF | 3 |  |
| `$C529` | `DFS20L` | 20MPHDecelFuelShutoffSpeedLimitON | 3 |  |
| `$C52A` | `DFSTMH` | 60DegCDecelFuelShutoffTempLimitOff | 3 |  |
| `$C52B` | `DFSTML` | 60DegCDecelFuelShutoffTempLimitOn | 3 |  |
| `$C52C` | `DFSTMRH` | 3minuteDecelFuelShutoffTimeLimitOFF | 3 |  |
| `$C52D` | `DFSMPH` | MAPDecelFuelShutoffTimeLimitOFF | 3 |  |
| `$C577` | `DCLRPH` | EngineRPMLimitForDecelFuelShutoffHigh | 3 | High RPM to activate decel fuel shutoff. Should be lower than shutoff RPM Off point. |
| `$C578` | `DCLRPL` | EngineRPMLimitForDecelFuelShutoffLow | 3 | Low RPM to activate decel fuel shutoff. Should be lower than shutoff RPM On point. |
| `$C57A` | `COMNRP` | MinimumRPMOverIdleForCutoutCalculation | 3 | MinimumRPMOverIdleForCutoutCalculation |

## 4 - OB, Speed, and Rev Limiter / Misc, Limp Mode

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C56A` | `SPDLML` | SpeedLimitFuelShutoffRestore253mph | 3 |  |
| `$C56B` | `SPDRPM` | EngineSpeedHighLimitToEnableOverspeed | 3 |  |
| `$C56C` | `SPDRPM2` | EngineSpeedLowLimitToDisableOverspeed | 3 |  |
| `$C56D` | `REVLMT` | MapLimpinAndThrAbove25PercentLower1850 | 3 | Fuel Off RPM for bad MAP |
| `$C56E` | `REVLMT2` | MapLimpinAndThrAbove25PercentUpper2000 | 3 | Fuel On RPM for bad MAP |
| `$C56F` | `REVLMT3` | MapAbove75PctAndIdleSwitchClosed2000 | 3 |  |
| `$C572` | `REVLMT6` | RPMLimiterNormalOffRPM | 3 |  |
| `$C573` | `THRTHR` | 25PctThrValueFromShutoff | 3 |  |

## 4 - OB, Speed, and Rev Limiter / Overboost

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C520` | `MAXKNR` | MaximumKnockEnrichment | 3 | Maximum knock enrich factor. |
| `$C522` | `MPSHFT` | OverboostFuelShutoffEnablePointFromMap Timer | 3 | Timed gauge-pressure threshold: MAP minus BARO. Below it the countdown is reloaded. |
| `$C523` | `MPSHFA` | OverboostFuelShutoffEnablePointFromMap Absolute | 3 | Additional gauge-pressure increment above MPSHFT. Immediate cut if MAP minus BARO minus MPSHFT is strictly greater than this byte. |
| `$C524` | `TRNTIM` | OverboostFuelShutoffDuration | 3 | Countdown reload value for timed overboost cut; decremented on qualifying checks. $FF is not an explicit disable in the code. |

## 4 - OB, Speed, and Rev Limiter / Rev Limiter

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C570` | `REVLMT4` | MapAbove75PctAndThrLimpin2000 | 3 |  |
| `$C571` | `REVLMT5` | RPMLimiterNormalOnRPM | 3 |  |

## 4 - OB, Speed, and Rev Limiter / Speed Limiter

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C53E` | `DFRPMX` | DecelFuelShutoffTurnonLimitFrom0x046f | 0 | DecelFuelShutoffTurnonLimitFrom0x046f |
| `$C569` | `SPDLMH` | SpeedLimitFuelShutoff254mph | 3 |  |

## 5 - Aux Functions / Baro Read

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CAB5` | `CRMASK` | CruiseMask | 3 |  |
| `$CADE` | `BAROHI` | BaroReadValidHighLimit | 3 |  |
| `$CADF` | `BAROLO` | BaroReadValidLowLimit | 3 |  |

## 5 - Aux Functions / Cruise Control

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C99C` | `CLTRP4` | Cyl4TrimValueForPurgeVolume | 3 |  |
| `$C99E` | `VACREG` | CruiseControlVacRegularGainGurve FromDeltaSpeed | 0 |  |
| `$C9B5` | `VACACC` | CruiseControlVacAcceleratedGainCurve FromDeltaSpeed | 0 |  |
| `$C9C4` | `VENTRG` | CruiseControlVentRegularGainCurve FromDeltaSpeed | 0 |  |
| `$C9D3` | `CRUZ1` | UnknownTableForCruiseControl1 | 0 |  |
| `$C9E2` | `CRUZ2` | UnknownTableForCruiseControl2 | 0 |  |
| `$C9ED` | `CRUZ3` | UnknownTableForCruiseControl3 | 0 |  |
| `$C9F8` | `CRUZ4` | UnknownTableForCruiseControl4 | 0 |  |
| `$CA03` | `CRUZ5` | UnknownTableForCruiseControl5 | 0 |  |
| `$CA0E` | `SETPW` | CruiseControlSetupPulseForSet FromSpeed | 0 |  |
| `$CA1D` | `RESTBL` | CruiseControlAdditionalSetupPulseForResume FromSpeedDifference | 0 |  |
| `$CA34` | `RESTBL2` | CruiseControlAdditionalSetupPulseForResume FromSpeedDifference2 | 0 |  |
| `$CA53` | `THGAIN` | CruiseControlThrottleGainFactor FromThrottle | 0 |  |
| `$CA5E` | `SPGAIN` | CruiseControlSpeedGainFactor FromSpeed | 0 |  |
| `$CA69` | `VNTAB1` | CruiseControlLimitToAMaxVent | 3 |  |
| `$CA6A` | `VNTAB2` | CruiseControlLimitToHalfMaxVent | 3 |  |
| `$CA6B` | `ACLRST` | CruiseControlDeltaSpeedToResetAccFlag | 3 |  |
| `$CA6C` | `CLOTHR` | CruiseControlDontVentIfThrottleBelowThis | 3 |  |
| `$CA6D` | `MAXSET` | CruiseControlMaxSetSpeedTimesTwo | 3 |  |
| `$CA6E` | `MINSET` | CruiseControlMinSetSpeedTimesTwo | 3 |  |
| `$CA6F` | `SCNVHI` | CruiseControlForBrakeFlagManualTransmissionClutchDisableHi | 3 |  |
| `$CA70` | `SCNVLO` | CruiseControlForBrakeFlagManualTransmissionClutchDisableLo | 3 |  |
| `$CA71` | `CRUZ21` | UnknownConstForCruiseControl21 | 3 |  |
| `$CA72` | `CRUZ22` | UnknownConstForCruiseControl22 | 3 |  |
| `$CA73` | `CRUZ24` | UnknownConstForCruiseControl24 | 3 |  |
| `$CA74` | `CRUZ25` | UnknownConstForCruiseControl25 | 3 |  |
| `$CA75` | `CRUZ26` | UnknownConstForCruiseControl26 | 3 |  |
| `$CA76` | `MAXTHR` | CruiseControlDontVacIfThrottleAboveThis | 0 |  |
| `$CA8D` | `CRUZ23` | UnknownConstForCruiseControl23 | 3 |  |
| `$CA8E` | `CRUZ99` | CruiseControlConstWas0x04 | 3 |  |
| `$CA90` | `CRUZ47` | UnknownConstForCruiseControl47 | 3 |  |
| `$CA91` | `CRUZ34` | UnknownConstForCruiseControl34 | 3 |  |
| `$CA92` | `CRUZ35` | UnknownConstForCruiseControl35 | 3 |  |
| `$CA93` | `CRUZ33` | UnknownConstForCruiseControl33 | 3 |  |
| `$CA94` | `CRUZ27` | UnknownConstForCruiseControl27 | 3 |  |
| `$CA95` | `CRUZ28` | UnknownConstForCruiseControl28 | 3 |  |
| `$CA96` | `CRUZ29` | UnknownConstForCruiseControl29 | 3 |  |
| `$CA98` | `CRUZ6` | UnknownTableForCruiseControl6 | 0 |  |
| `$CAA3` | `CRUZ7` | UnknownTableForCruiseControl7 | 3 |  |
| `$CAA8` | `CRUZ46` | UnknownConstForCruiseControl46 | 3 |  |
| `$CAA9` | `CRUZ32` | UnknownConstForCruiseControl32 | 3 |  |
| `$CAAB` | `CRUZ36` | UnknownConstForCruiseControl36 | 3 |  |
| `$CAAC` | `SETDLT` | CruiseControlSetDeltaControlPointForCableAdaptive | 3 |  |
| `$CAAD` | `CRSCN2` | CruiseComapreConstant2 | 3 |  |
| `$CAAE` | `CRMSK2` | CruiseMask2 | 3 |  |
| `$CAAF` | `CRMSK7` | CruiseMask7 | 3 |  |
| `$CAB1` | `CRMSK4` | CruiseMask4 | 3 |  |
| `$CAB2` | `CRMSK6` | CruiseMask6 | 3 |  |
| `$CAB3` | `CRMSK3` | CruiseMask3 | 3 |  |
| `$CAB4` | `CRSCN1` | CruiseComapreConstant1 | 3 |  |

## 5 - Aux Functions / DRB Datalogging

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CFDF` | `RPMTHS` | RPMThresholdForIdleControl | 0 | AISPos from RPM |
| `$D422` | `FASTDT` | FastDataOutputCommandByte | 3 |  |
| `$E00E` | `BATVLT` | BatteryVoltsTable | 0 |  |

## 5 - Aux Functions / EGR

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CB2E` | `MAXCNT` | ProgramLoopsWithThrottleBelow MINTHR ToDecrement MINTHR | 3 |  |
| `$CB2F` | `EGR21` | ExhGasRecircConstFromRPM1 | 3 |  |
| `$CB30` | `EGR22` | ExhGasRecircConstFromRPM2 | 3 |  |
| `$CB31` | `EGR23` | ExhGasRecircConstFromMAP1 | 3 |  |
| `$CB32` | `EGR24` | ExhGasRecircConstFromMAP2 | 3 |  |
| `$CB33` | `EGR25` | ExhGasRecircConstFromBaro1 | 3 |  |
| `$CB34` | `EGR26` | ExhGasRecircConstFromBaro2 | 3 |  |
| `$CB35` | `EGR27` | ExhGasRecircConstFromCoolantTemp | 3 |  |
| `$CB46` | `EGR18` | EgrMonMapLow1 | 3 | EGR flow monitor (MonitorEgrFlow), first phase: MAP window low limit (high limit at $CB47). MP Tune long name: ExhGasRecircConstLoLimit18. |
| `$CB48` | `EGR15` | ExhGasRecircConstFromRPMLoLimit15 | 3 | EGR flow monitor, first phase: engine rpm window low limit (high limit at $CB49). |
| `$CB4A` | `EGR9` | EgrMonTpsLow1 | 3 | EGR flow monitor, first phase: throttle above MINTHR, window low limit (high limit at $CB4B). MP Tune long name: ExhGasRecircConstFromTimeEngRunning9. |
| `$CB50` | `EGR16` | ExhGasRecircConstLoLimit16 | 3 | EGR flow monitor, second phase (EGR switched): MAP window low limit. |
| `$CB51` | `EGR16A` | ExhGasRecircConstHiLimit16a | 3 | EGR flow monitor, second phase: MAP window high limit. |
| `$CB52` | `EGR17A` | EgrMonRpmLow2 | 3 | EGR flow monitor, second phase: engine rpm window low limit. MP Tune long name: ExhGasRecircConstHiLimit17a. |
| `$CB53` | `EGR19` | EgrMonRpmHigh2 | 3 | EGR flow monitor, second phase: engine rpm window high limit. MP Tune long name: ExhGasRecircConstLoLimit19. |
| `$CB54` | `EGR19A` | EgrMonTpsLow2 | 3 | EGR flow monitor, second phase: throttle above MINTHR, window low limit. MP Tune long name: ExhGasRecircConstHiLimit19a. |
| `$CB55` | `EGR6` | EgrMonTpsHigh2 | 3 | EGR flow monitor, second phase: throttle above MINTHR, window high limit. MP Tune long name: ExhGasRecircConst6. |
| `$CB56` | `EGR15A` | EgrMonSampleCount2 | 4 | EGR flow monitor: samples (EgrMonSampleCount, word) before the result is judged. MP Tune long name: ExhGasRecircConstFromRPMHiLimit15a. |

## 5 - Aux Functions / On-Board Diagnostics

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C0A8` | `TPSOFS` | TPSOffset | 3 | Throttle self calibration |
| `$CD93` | `DEFCHG` | DefaultChargeTemp Limpin | 3 |  |

## 5 - Aux Functions / On-Board Diagnostics / Alternator Diagnostics

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CEDE` | `HOTIME` | TstatDiagnosticsTimeToAchieveTemperatureGoal | 3 |  |
| `$CEDF` | `BTVHYS` | BatteryVoltsHysteresisForAlternatorControl | 3 |  |
| `$CEE0` | `BTVLMT` | BatteryVoltsDiagLimitOverTarget | 3 |  |
| `$CEE1` | `BTVCNT` | BatteryVoltsDiagCounterMax | 3 |  |
| `$CEE2` | `BTVCN3` | BatteryVoltsDiagCounterMin | 3 |  |

## 5 - Aux Functions / On-Board Diagnostics / Battery Diagnostics

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CD8B` | `DEFTMP` | DefaultEngineTemp | 3 |  |
| `$CD8C` | `BTLRPM` | LowBatteryVoltageAtThisRpm1500 | 3 |  |
| `$CD8D` | `CTLRPM` | LowBatteryVoltageAtThisCoolantTemp | 3 |  |
| `$CD8E` | `BTLRPM2` | LowBatteryVoltageAtThisRpm1500 2 | 3 |  |
| `$CD8F` | `AMBLOW` | BattTempLowWhenHot | 3 |  |

## 5 - Aux Functions / On-Board Diagnostics / Coil Diagnosis

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CDA6` | `MPTHR` | MapSwitchPointForFullThrottleOrIdle | 3 |  |
| `$CDA7` | `COILLO` | LoLimitBatteryVoltsForCoilVerify | 3 |  |

## 5 - Aux Functions / On-Board Diagnostics / Coolant Temp Sensor

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CD63` | `OFSMID` | OffsetForMAPOverIdle | 3 |  |
| `$CD89` | `TMPLOW` | OutOfRangeHotTooLowA2D | 3 |  |
| `$CD8A` | `TMPHIG` | OutOfRangeColdTooHighA2D | 3 |  |

## 5 - Aux Functions / On-Board Diagnostics / Intake Air Temp Sensor

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CD90` | `AMBHIG` | BattTempHighWhenCold | 3 |  |
| `$CD91` | `CHGLOW` | ChargeTempOutOfRangeLow | 3 |  |
| `$CD92` | `CHGHIG` | ChargeTempOutOfRangeHigh | 3 |  |

## 5 - Aux Functions / On-Board Diagnostics / MAP Sensor

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CB58` | `SCRMP1` | SecondaryRampSubtractor1 | 3 | Subtracted from the O2 toggle time in the secondary ramp (WorkWithSecondaryRamp). MP Tune definition lists it at $CB57; the code reads it at $CB58. |
| `$CD62` | `THROFF` | OffsetAddedToCalcThrottle | 3 |  |
| `$CDA5` | `THRHIG` | ThrottleUpperLimit | 3 |  |
| `$CDA8` | `COILHI` | HiLimitBatteryVoltsForCoilVerify | 3 |  |
| `$CEC6` | `MAPLOW` | MapSensorLowerLimit | 3 |  |
| `$CEC8` | `MPLTHR` | ThrottleLevelAbove MINTHR ToMatureMapLimpin | 3 |  |
| `$CEC9` | `MPDELT` | DeltaMapThatChecksGood | 3 |  |
| `$CECA` | `MPDELA` | MatureMapLimpinWhenDeltaAbove MPDELT plus MPDELA | 3 |  |
| `$CECB` | `MPRPML` | DisableMapCheckUnderThisRpm 600 | 4 |  |
| `$CECD` | `MPRPMH` | DisableMapCheckAboveThisRpm 1500 | 4 | MP Tune definition lists it at $CECC; the code reads it at $CECD. |
| `$CECF` | `MPDAGL` | DisableMapCheckBelowThisMap | 3 | MP Tune definition lists it at $CECD; the code reads it at $CECF. |
| `$CED0` | `MPDAGH` | DisableMapCheckAboveThisMap | 3 | MP Tune definition lists it at $CECE; the code reads it at $CED0. |
| `$CED1` | `MPRMPD` | CheckMapAtZeroSpeedAndThisDeltaRpm | 4 | MP Tune definition lists it at $CECF; the code reads it at $CED1. |
| `$CED3` | `BAROSW` | CheckMapAtZeroSpeedAndThisBaroSwitch | 3 | MP Tune definition lists it at $CED0; the code reads it at $CED3. |
| `$CED4` | `MPVACD` | AllowMapToTestGoodThisNearBaro | 3 | MP Tune definition lists it at $CED1; the code reads it at $CED4. |

## 5 - Aux Functions / On-Board Diagnostics / O2 Sensor Diagnostics

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CEE3` | `BTVCN2` | BatteryVoltsDiagCounterMax2 | 3 |  |
| `$CEE4` | `O2DIAG` | CounterLimitForO2SensorDiag | 3 |  |
| `$CEE5` | `O2MID` | LimitForO2SensorBatteryDiag | 3 |  |

## 5 - Aux Functions / On-Board Diagnostics / T-Stat Diagnostics

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CEDB` | `TTEMPL` | TstatDiagnosticsMinTempToArmDiagnosticsAtStartup | 3 |  |
| `$CEDC` | `TTEMPH` | TstatDiagnosticsMaxTempToArmDiagnosticsAtStartup | 3 |  |
| `$CEDD` | `TDAGTP` | TstatDiagnosticsTemperatureGoalWithin HOTIME | 3 |  |

## 5 - Aux Functions / On-Board Diagnostics / TPS Diagnosis

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C091` | `RPMMAP` | SwitchPointForDownUp FromRpm | 0 | EPP Control toggle |
| `$CD4A` | `LMPINN` | LimpinTableForMapFromThrottle | 0 |  |
| `$CDA3` | `ERRTMP` | CoolantTempLimitforErrorCodeSetting | 3 |  |
| `$CDA4` | `THRLOW` | ThrottleLowerLimit | 3 |  |
| `$CEC7` | `MAPHIG` | MapSensorUpperLimit | 3 |  |

## 5 - Aux Functions / PTU Control (LU Solenoid)

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$CAE0` | `BARDFT` | BaroReadDefaultValue | 3 |  |
| `$CAE1` | `PTUMTP` | PTUMinLockTemperature | 3 | Min temp for PTU lock |
| `$CAE2` | `PTUMSP` | PTUMinLockSpeed | 3 | Min Speed for PTU lock |
| `$CAE3` | `PTUCNL` | PTUCounterLoSpeed | 3 |  |
| `$CAE4` | `PTUCNH` | PTUCounterHiSpeed | 3 |  |
| `$CAE5` | `PTUDTP` | PTUDeltaTPSForUnlock | 3 | Min TPS for PTU unlock |
| `$CAE6` | `PTUMP1` | PTUMAPThresholdForLock1 | 3 | Delta MAP for PTU unlock |
| `$CAE8` | `PTUMP3` | PTUMAPThresholdForLock3 | 3 | Delta MAP for PTU unlock |
| `$CAE9` | `PTUCNI` | PTUCounterTimerIntervalForLoop | 3 |  |
| `$CAEA` | `PTUUUL` | UpperLimitForPTUUnlock | 0 | Primary engagnement point for PTU |
| `$CAFD` | `PTUULL` | LowerLimitForPTUUnlock | 0 | Primary disengagnement point for PTU |
| `$CB08` | `PTULUL` | UpperLimitForPTULock | 0 | Secondary engagnement point for PTU |

## 5 - Aux Functions / Throttle Calibration

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C0A9` | `DLTPRP` | DeltaTPSFromRPM | 0 | Throttle self calibration |
| `$C305` | `MAPMAX` | MaxDeltaMapAllowed | 3 | Maximum Delta MAP allowed |
| `$CB1B` | `PTULLL` | LowerLimitForPTULock | 0 | Secondary disengagnement point for PTU |
| `$CB26` | `MININC` | Amount MINTHR IsIncreasedAtKeyOnOnly | 3 |  |
| `$CB27` | `MAPTHR` | ThrottleSelfCalibrationMapDeltaThreshold | 3 |  |
| `$CB28` | `RPMTHR` | ThrottleSelfCalibrationRpmThreshold | 3 |  |
| `$CB29` | `MTHRMX` | ValueOf MINTHR WhenBatteryDisconnected | 3 |  |
| `$CB2B` | `MTHRCL` | NumberOfBitsAbove MINTHR ToDetermineOnThrottleTransition | 3 |  |
| `$CB2C` | `MTHROP` | NumberOfBitsAbove MINTHR ToDetermineOffThrottleTransition | 3 |  |

## Fan

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C891` | `DCALTM` | DacalInhibitTimeAfterStartup | 3 |  |
| `$C893` | `FANTMP1` | FanTurnOnTempHiSpeed | 3 | Detailed Description3 |
| `$C894` | `FANTMP2` | FanTurnOffTempHiSpeed | 3 | Detailed Description3 |
| `$C895` | `FANTMP3` | FanTurnOnTempLoSpeed | 3 | Detailed Description3 |
| `$C896` | `FANTMP4` | FanTurnOffTempLoSpeed | 3 | Detailed Description3 |
| `$C897` | `FANTMP5` | FanTurnOnTempXXSpeed | 3 | Detailed Description3 |

## Fuel / Transient Enrichment / PumpShot Calculation / AIS PumpShot

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$C41B` | `POSTIG` | MinAisPulseRequireToTriggerEnrichment | 3 | Min AIS pulse required to trigger enrichment (steps) |
| `$C41C` | `AISPL2` | AISEnrichmentFactorFromCoolantTemp | 0 | AISEnrichmentFactorFromCoolantTemp |
| `$C42B` | `AISNLC` | AISEnleanmentPWFromCoolantTemp | 0 | AISEnleanmentPWFromCoolantTemp |

## Other

| Адрес | Имя | Полное имя | Тип | Описание |
|---|---|---|---|---|
| `$E21A` | `TMPTL2` | TempForHotScaleA2D | 0 |  |
