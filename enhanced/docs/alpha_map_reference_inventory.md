# B4CC stock direct MAP-reference inventory

Generated from the six-point read-only audit, CI run 46328323929. This is a lexical source inventory of all 37 original `src/code/*.asm` files, not a claim that all these references remain in the Enhanced overlay. It excludes indirect references, aliases and dataflow-derived values. The published Alpha BIN was unchanged. 170 direct references in 23 files.

## 02_charging_drb_ram.asm (1)

| Line | Nearest label | Instruction |
|---:|---|---|
| 167 | `L141C` | `staa    >ObdMapValue` |

## 06_iso_diagnostics.asm (1)

| Line | Nearest label | Instruction |
|---:|---|---|
| 1237 | `ObdPid0B_Map` | `ldaa    >ObdMapValue` |

## 10_idle_speed.asm (11)

| Line | Nearest label | Instruction |
|---:|---|---|
| 152 | `L33CB` | `ldaa    <BaroPressure` |
| 340 | `ControlAIS_MM` | `ldaa    <BaroPressure` |
| 1258 | `L3A8C` | `cmpa    <MapValue` |
| 1502 | `L3C2E` | `ldaa    <MapValue` |
| 1880 | `AisLoadStep_AcOff` | `cmpb    <MapValue` |
| 2191 | `L401B` | `ldaa    <BaroPressure` |
| 2321 | `L40FD` | `ldab    <MapValue` |
| 2326 | `L4116` | `suba    <MapValue` |
| 2361 | `L4144` | `ldab    <MapValue` |
| 2365 | `L4159` | `suba    <MapValue` |
| 2680 | `L431C` | `ldaa    <MapValue` |

## 11_ccd_data.asm (2)

| Line | Nearest label | Instruction |
|---:|---|---|
| 496 | `CCD_EngineRPM` | `ldab    <MapValue` |
| 596 | `CCD_Baro` | `ldaa    <BaroPressure` |

## 12_o2_closed_loop.asm (6)

| Line | Nearest label | Instruction |
|---:|---|---|
| 26 | `HandleO2Processing_MM` | `ldab    <MapValue` |
| 227 | `L4A3B` | `ldab    <MapValue` |
| 601 | `L4C89` | `ldaa    <MapValue` |
| 802 | `L4DB9` | `cmpa    <MapValue` |
| 870 | `ClearO2SensorFeedbackCounterSigned_MM` | `ldaa    <MapValue` |
| 871 | `ClearO2SensorFeedbackCounterSigned_MM` | `ldab    <BaroPressure` |

## 13_drb_sci_diag.asm (2)

| Line | Nearest label | Instruction |
|---:|---|---|
| 489 | `SCI_ManifoldVacuum` | `ldaa    <BaroPressure` |
| 490 | `SCI_ManifoldVacuum` | `suba    <MapValue` |

## 15_fault_monitors.asm (15)

| Line | Nearest label | Instruction |
|---:|---|---|
| 1208 | `L5E5E` | `ldaa    <MapValue` |
| 1358 | `L5F5C` | `ldaa    <BaroPressure` |
| 1360 | `L5F5C` | `suba    <MapValue` |
| 1680 | `CalculateMaxRPMxMaxMAPFraction_MM` | `ldaa    <BaroPressure` |
| 1683 | `CalculateMaxRPMxMaxMAPFraction_MM` | `ldaa    <MapValue` |
| 1982 | `IncrementOrClearDiagFaultCounter_SM` | `ldab    <BaroPressure` |
| 1983 | `IncrementOrClearDiagFaultCounter_SM` | `subb    <MapValue` |
| 1985 | `IncrementOrClearDiagFaultCounter_SM` | `ldaa    <BaroPressure` |
| 2058 | `L6423` | `ldaa    <BaroPressure` |
| 2061 | `L6423` | `suba    <MapValue` |
| 2068 | `L6443` | `suba    <MapValue` |
| 2087 | `L645B` | `ldaa    <BaroPressure` |
| 2088 | `L645B` | `suba    <MapValue` |
| 2270 | `IncrementOrClearNormalOpCounter_SM` | `ldaa    <BaroPressure` |
| 2274 | `IncrementOrClearNormalOpCounter_SM` | `cmpa    <MapValue` |

## 16_misc_services.asm (4)

| Line | Nearest label | Instruction |
|---:|---|---|
| 549 | `L6A86` | `ldaa    <BaroPressure` |
| 550 | `L6A86` | `suba    <MapValue` |
| 560 | `L6A86` | `ldaa    <MapValue` |
| 654 | `L6B22` | `ldaa    <MapValue` |

## 17_transient_start_fuel.asm (8)

| Line | Nearest label | Instruction |
|---:|---|---|
| 38 | `L6D93` | `ldab    <MapValue` |
| 39 | `L6D93` | `subb    <MapPrevious` |
| 130 | `L6E30` | `ldaa    <MapValue` |
| 135 | `L6E40` | `ldy     <MapPrevious` |
| 138 | `L6E40` | `ldaa    <MapValue` |
| 144 | `L6E40` | `addd    <MapPrevious` |
| 146 | `L6E56` | `std     <MapPrevious` |
| 414 | `L7003` | `ldaa    <BaroPressure` |

## 18_fuel_cutoff_limiters.asm (10)

| Line | Nearest label | Instruction |
|---:|---|---|
| 63 | `L7086` | `ldaa    <MapValue` |
| 64 | `L7086` | `suba    <BaroPressure` |
| 146 | `L70F4` | `ldab    <BaroPressure` |
| 151 | `L70F4` | `cmpa    <MapValue` |
| 195 | `Cutout_CheckMPHLimitingValues` | `ldaa    <MapValue` |
| 252 | `L7195` | `ldaa    <MapValue` |
| 271 | `L71C3` | `ldaa    <MapValue` |
| 272 | `L71C3` | `suba    <BaroPressure` |
| 328 | `L721F` | `ldab    <BaroPressure` |
| 333 | `L721F` | `cmpa    <MapValue` |

## 19_fuel_modifiers.asm (20)

| Line | Nearest label | Instruction |
|---:|---|---|
| 42 | `L730A` | `cmpa    <MapValue` |
| 74 | `L7344` | `ldab    <MapValue` |
| 93 | `L7372` | `ldab    <MapValue` |
| 124 | `L73A7` | `ldaa    <MapValue` |
| 159 | `L73E2` | `ldaa    <MapValue` |
| 165 | `L73F1` | `ldaa    <MapValue` |
| 177 | `L7402` | `ldaa    <MapValue` |
| 304 | `L74D6` | `ldaa    <MapValue` |
| 313 | `L74D6` | `ldaa    <MapValue` |
| 361 | `L7539` | `ldaa    <MapValue` |
| 609 | `L76F2` | `ldaa    <MapValue` |
| 643 | `L770E` | `ldaa    <BaroPressure` |
| 660 | `L7753` | `ldaa    <BaroPressure` |
| 664 | `L7753` | `ldaa    <MapValue` |
| 682 | `L7753` | `ldaa    <MapValue` |
| 742 | `L77E6` | `ldaa    <BaroPressure` |
| 743 | `L77E6` | `suba    <MapValue` |
| 766 | `L781B` | `ldaa    <BaroPressure` |
| 767 | `L781B` | `suba    <MapValue` |
| 880 | `L78A8` | `cmpa    <MapValue` |

## 20_crank_cam_fuel.asm (24)

| Line | Nearest label | Instruction |
|---:|---|---|
| 640 | `L7CF3` | `stab    <MapVolts` |
| 671 | `L7D2A` | `ldaa    <MapVolts` |
| 1178 | `L80C6` | `ldaa    >MapPrevious` |
| 1179 | `L80C6` | `suba    <MapValue` |
| 1695 | `L84CB` | `ldaa    <MapValue` |
| 1729 | `CrankMapRpmUpdate` | `adda    <MapVolts` |
| 1733 | `L84F9` | `staa    <MapValue` |
| 1941 | `L8665` | `subb    <MapValue` |
| 1964 | `L8688` | `ldab    <MapValue` |
| 1971 | `L86A9` | `ldab    <MapValue` |
| 2182 | `L8838` | `ldaa    <MapValue` |
| 2314 | `L8929` | `ldaa    <MapValue` |
| 2328 | `L8929` | `ldaa    <MapValue` |
| 2422 | `L89FF` | `ldaa    <MapValue` |
| 2423 | `L89FF` | `cmpa    <MapPrevious` |
| 2428 | `L8A09` | `ldaa    <MapValue` |
| 2433 | `L8A12` | `ldy     <MapPrevious` |
| 2436 | `L8A12` | `ldaa    <MapValue` |
| 2442 | `L8A12` | `addd    <MapPrevious` |
| 2444 | `L8A28` | `std     <MapPrevious` |
| 2535 | `CalculateInjectorPulsewidthForEngineRunning` | `ldaa    <MapValue` |
| 2538 | `CalculateInjectorPulsewidthForEngineRunning` | `staa    <MAPRescaledfor3D` |
| 2539 | `CalculateInjectorPulsewidthForEngineRunning` | `ldaa    <MapValue` |
| 2554 | `L8AA8` | `ldaa    <MAPRescaledfor3D` |

## 22_reset_init.asm (11)

| Line | Nearest label | Instruction |
|---:|---|---|
| 178 | `L8F1D` | `staa    <MapVolts` |
| 182 | `L8F1D` | `staa    <MapValue` |
| 183 | `L8F1D` | `staa    <MapPrevious` |
| 185 | `L8F1D` | `staa    <BaroPressure` |
| 199 | `StoreMAPVoltsAndCalcMAPValue` | `staa    <MapVolts` |
| 203 | `StoreMAPVoltsAndCalcMAPValue` | `staa    <MapValue` |
| 204 | `StoreMAPVoltsAndCalcMAPValue` | `staa    <MapPrevious` |
| 207 | `L8F6A` | `ldab    <BaroPressure` |
| 213 | `L8F73` | `ldaa    <MapValue` |
| 215 | `L8F75` | `staa    <BaroPressure` |
| 430 | `L914D` | `ldaa    <BaroPressure` |

## 24_emissions.asm (4)

| Line | Nearest label | Instruction |
|---:|---|---|
| 373 | `L9E28` | `ldaa    <BaroPressure` |
| 374 | `L9E28` | `suba    <MapValue` |
| 797 | `LA0F9` | `ldaa    <BaroPressure` |
| 798 | `LA0F9` | `suba    <MapValue` |

## 25_torque_converter.asm (3)

| Line | Nearest label | Instruction |
|---:|---|---|
| 37 | `PTU_Main` | `ldaa    <MapValue` |
| 59 | `PTU_CheckThrottleForLock` | `ldaa    <MapValue` |
| 72 | `PTU_CheckMAPThresholdsForLock` | `suba    <MapValue` |

## 26_spark_advance.asm (18)

| Line | Nearest label | Instruction |
|---:|---|---|
| 37 | `LA75A` | `ldaa    <MapValue` |
| 44 | `LA75A` | `ldaa    <MapValue` |
| 94 | `CalculateIdleAdvance` | `ldaa    <MAPRescaledfor3D` |
| 102 | `CalculateIdleAdvance` | `ldaa    <MapValue` |
| 224 | `LA874` | `ldab    <MapValue` |
| 283 | `LookupNormalAdvance` | `ldaa    <MapValue` |
| 292 | `LookupNormalAdvance` | `ldaa    <MAPRescaledfor3D` |
| 314 | `LA903` | `cmpb    <MapValue` |
| 332 | `LA928` | `ldaa    <BaroPressure` |
| 333 | `LA928` | `suba    <MapValue` |
| 355 | `LA94A` | `ldaa    <MapValue` |
| 388 | `CheckForOtherRetardFactors` | `ldaa    <MapValue` |
| 421 | `CheckForTPSRetard_NoAR` | `ldaa    <MapValue` |
| 456 | `CheckRetardFromSpeed` | `ldaa    <MapValue` |
| 506 | `CheckConditionsForDeltaRPMRetard` | `ldab    <MapValue` |
| 524 | `LAA3D` | `ldaa    <MapValue` |
| 540 | `LAA6C` | `ldaa    <MapValue` |
| 579 | `LAAB5` | `ldaa    <MapValue` |

## 27_dwell_knock.asm (5)

| Line | Nearest label | Instruction |
|---:|---|---|
| 161 | `CalculateKnockRetard_MM` | `ldaa    <MapValue` |
| 198 | `LAD27` | `ldaa    <MapValue` |
| 256 | `CalculateAverageKnockVolts_SM` | `ldaa    <MapValue` |
| 602 | `LookupValueFor0476_SM` | `ldab    <MapValue` |
| 616 | `LAFD2` | `ldaa    <MapValue` |

## 29_egr.asm (5)

| Line | Nearest label | Instruction |
|---:|---|---|
| 75 | `LB218` | `ldab    <BaroPressure` |
| 80 | `LB227` | `cmpb    <MapValue` |
| 90 | `LB227` | `cmpb    <MapValue` |
| 97 | `LB24C` | `cmpb    <MapValue` |
| 189 | `LB2F0` | `ldaa    <MapValue` |

## 32_throttle_baro.asm (9)

| Line | Nearest label | Instruction |
|---:|---|---|
| 60 | `CheckThrottle_ErrorAlreadyFlagged` | `ldab    <BaroPressure` |
| 61 | `CheckThrottle_ErrorAlreadyFlagged` | `subb    <MapValue` |
| 179 | `LE611` | `ldaa    <MapValue` |
| 184 | `LE61A` | `staa    <MapPrevious` |
| 234 | `LE65C` | `ldaa    <MapValue` |
| 541 | `LE865` | `adda    <MapValue` |
| 542 | `LE865` | `ldab    <BaroPressure` |
| 571 | `LE8A0` | `ldaa    <MapVolts` |
| 615 | `SaveBaroPressure` | `stab    <BaroPressure` |

## 33_map_diag_utils.asm (3)

| Line | Nearest label | Instruction |
|---:|---|---|
| 586 | `CaptureFreezeFrame` | `ldaa    >ObdMapValue` |
| 637 | `ObdSimilarConditions` | `suba    <MapValue` |
| 676 | `ObdSaveConditions` | `ldaa    <MapValue` |

## 34_cruise_control.asm (2)

| Line | Nearest label | Instruction |
|---:|---|---|
| 1297 | `LF85D` | `ldaa    <BaroPressure` |
| 1298 | `LF85D` | `suba    <MapValue` |

## 35_utilities.asm (1)

| Line | Nearest label | Instruction |
|---:|---|---|
| 240 | `LF9F9` | `ldaa    <MapValue` |

## 36_variable_rev_limit.asm (5)

| Line | Nearest label | Instruction |
|---:|---|---|
| 31 | `CalculateVariableRevLimit_MM` | `ldaa    <BaroPressure` |
| 69 | `TPSandMAP_OK` | `ldaa    <MapValue` |
| 125 | `LFD17` | `cmpa    <MapValue` |
| 134 | `LFD17` | `ldaa    <MapValue` |
| 202 | `LFD9F` | `ldaa    <MapValue` |

