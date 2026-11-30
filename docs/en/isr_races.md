# Main program against interrupt handlers: candidate races (5007033)

`tools/isr_races.py` looks for non-atomic accesses in the main program to RAM that interrupt handlers
write. The original source in `src/` stays the exact reference: findings are recorded here, fixes go
to `enhanced/` (OEM Bugfix for errors of the original code).

## Method

- Code and entry points as found by `tools/gen_source.py`; indexed calls through a pointer table
  loaded just before the call (for example the crank dispatch `ldy #CrankPickupIntrAddressTable /
  aby / ldy 0,y / jsr 0,y` in Isr_TIC1_CrankEvent) are followed into every annotated pointer.
- Interrupt context: code reachable from the vectors of PAI, PAOV, TIC1-3, TOC1, TOC3-5 and TOF. The
  traps whose code reaches RESET (SCI, SPI, RTI, IRQ, XIRQ, SWI, ILLOP, COP, CMF, TOC2) restart the
  program and are left out. The 68HC11 sets the I bit on interrupt entry and has one maskable level,
  so handlers are not preempted unless they execute CLI.
- I bit in the main program: data flow from RESET; SEI and CLI set and clear it, TAP makes it
  unknown, a callee that contains no SEI, CLI or TAP leaves it as it was.
- Classes: lost update (read and later written back by separate main instructions while
  preemptible), torn read (separate byte reads of a pair that a handler writes with one 16-bit
  store), torn write (separate byte writes of a pair that a handler reads as 16 bits). Single
  instructions (INC, DEC, BSET, BCLR, 16-bit loads and stores) are atomic and not reported.
- Limits: indexed RAM accesses are not resolved (215 indexed handler writes), I/O ownership (for
  example ADCTL) is not modelled, nor whether a handler path can run at that moment. Every row is a
  candidate for review.

Validation: the tool reports the known lost update of KnockRetardSum_AllCyls ($00C9) between
$AD20 and $AD25 against the TIC1 store at $897C, found earlier by hand (enhanced C4 experiment).

## Result on 5007033

20018 instructions; 4212 in interrupt context, 10422 in main context; 58 candidates (5 on I/O registers). Review status in the last column; rows without a note are not reviewed yet.

| Class | Variable | First access | Second access | Handlers | Review |
|---|---|---|---|---|---|
| lost update | CurrentAisPosition `$0009` | $3B0B (AIS_Subroutine_12) | $3B13 (AIS_Subroutine_12) | TOC1 | — |
| lost update | BitFlags049E `$049E` | $4A16 (O2_UsingFeedback) | $4A27 (O2_UsingFeedback) | TOC1 | — |
| lost update | BitFlags049E `$049E` | $4A22 (O2_UsingFeedback) | $4A27 (O2_UsingFeedback) | TOC1 | — |
| lost update | BitFlags049E `$049E` | $4A31 (O2_UsingFeedback) | $4A36 (O2_UsingFeedback) | TOC1 | — |
| lost update | AdaptiveCellUpdateTimer_IncrementedEveryCamRisingEdge `$00B8` | $4D83 (AdaptiveMemory_UpdateCellIfRequired) | $4D88 (AdaptiveMemory_UpdateCellIfRequired) | TIC1 | Main clamp (LDAA, CBA, STAB when above the limit) against the increment at $88B8: an increment between them is lost only when the clamp stores. |
| lost update | DRBSerialMode `$00D5` | $504A (DRBIISerialCommunications_MM) | $504C (DRBIISerialCommunications_MM) | TOC1 | — |
| lost update | BitFlags62 `$0062` | $5275 (ClearErrorCodes) | $5287 (ClearErrorCodes) | TIC1 | — |
| lost update | ObdMonStatus_O2Response `$010E` | $5478 (EraseErrorCodes) | $547D (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_Catalyst `$0111` | $5480 (EraseErrorCodes) | $5485 (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_SecondaryAir `$0112` | $5488 (EraseErrorCodes) | $548D (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_O2HeaterUp `$0113` | $5490 (EraseErrorCodes) | $5495 (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_O2HeaterDown `$0114` | $5498 (EraseErrorCodes) | $549D (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_Egr `$0115` | $54A0 (EraseErrorCodes) | $54A5 (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_EvapPurge `$0116` | $54A8 (EraseErrorCodes) | $54AD (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_FuelRich `$0117` | $54B0 (EraseErrorCodes) | $54B5 (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_FuelLean `$0118` | $54B8 (EraseErrorCodes) | $54BD (EraseErrorCodes) | TOC1 | — |
| lost update | ObdMonStatus_Misfire `$0119` | $54C0 (EraseErrorCodes) | $54C5 (EraseErrorCodes) | TOC1 | — |
| lost update | ATMOffset `$00D1` | $552D (ActuatorTestMode_MM) | $5538 (ActuatorTestMode_MM) | PAI, TIC1 | — |
| lost update | LastCamFallingEdgeTime `$0061` | $5747 (MUCK_WITH_CEL) | $579E (MUCK_WITH_CEL) | TIC1 | — |
| lost update | OutputBits2 `$00EE` | $5753 (MUCK_WITH_CEL) | $5757 (MUCK_WITH_CEL) | TOC1 | — |
| lost update | FaultList6 `$0021` | $5B48 (ThrowNonCriticalError) | $5B4C (ThrowNonCriticalError) | TOC1 | — |
| lost update | FaultList7 `$0022` | $5B48 (ThrowNonCriticalError) | $5B4A (ThrowNonCriticalError) | TOC1 | — |
| lost update | ErrorCodeUpdateKeyOnCount `$0023` | $5B4E (ThrowNonCriticalError) | $5B53 (ThrowNonCriticalError) | TOC1 | — |
| lost update | ObdDtcCount `$010D` | $5B9C (ThrowNonCriticalError) | $5BA4 (ThrowNonCriticalError) | TOC1 | — |
| lost update | ErrorCodeUpdateKeyOnCount `$0023` | $5C1A (ThrowNonCriticalError) | $5C2B (ThrowNonCriticalError) | TOC1 | — |
| lost update | ERRORCODERESETTIMERIN_UN_ERRORCODEIN_LN_VAR `$005C` | $5E0C (UpdateErrorTimersAndPossiblyClearErrors_MM) | $5E17 (UpdateErrorTimersAndPossiblyClearErrors_MM) | TIC1 | — |
| lost update | ErrorCodeUpdateKeyOnCount3 `$0025` | $5E2A (UpdateErrorTimersAndPossiblyClearErrors_MM) | $5E2F (UpdateErrorTimersAndPossiblyClearErrors_MM) | TOC1 | — |
| lost update | ErrorCodeUpdateKeyOnCount2 `$0024` | $5E35 (UpdateErrorTimersAndPossiblyClearErrors_MM) | $5E3A (UpdateErrorTimersAndPossiblyClearErrors_MM) | TOC1 | — |
| lost update | ErrorCodeUpdateKeyOnCount `$0023` | $5E3C (UpdateErrorTimersAndPossiblyClearErrors_MM) | $5E41 (UpdateErrorTimersAndPossiblyClearErrors_MM) | TOC1 | — |
| lost update | ERRORCODERESETTIMERIN_UN_ERRORCODEIN_LN_VAR `$005C` | $5FC5 (ResetErrorCodeIfTimerExpired) | $5FD4 (ResetErrorCodeIfTimerExpired) | TIC1 | — |
| lost update | ERRORCODERESETTIMERIN_UN_ERRORCODEIN_LN_VAR `$005C` | $5FCE (ResetErrorCodeIfTimerExpired) | $5FD4 (ResetErrorCodeIfTimerExpired) | TIC1 | — |
| lost update | DRBPointer1 `$00D2` | $67FA (AltSerialComsRoutine) | $6802 (AltSerialComsRoutine) | PAI, TIC1 | — |
| lost update | Var_0039 `$0039` | $9225 (StoreMAPVoltsAndCalcMAPValue) | $9229 (StoreMAPVoltsAndCalcMAPValue) | TIC1 | Main LDAA/ADDA #2/STAA against crank-interrupt writes at $7DCD and $8CA9. |
| lost update | ISO_ErrorBitRegisterStored4 `$0127` | $9238 (StoreMAPVoltsAndCalcMAPValue) | $923D (StoreMAPVoltsAndCalcMAPValue) | TOC1 | — |
| lost update | Var_0128 `$0128` | $9240 (StoreMAPVoltsAndCalcMAPValue) | $9245 (StoreMAPVoltsAndCalcMAPValue) | TOC1 | — |
| lost update | IODev_0409 `$0409` | $92E6 (MainSubLoop) | $92EB (MainSubLoop) | TIC1 | — |
| lost update | KnockRetardSum_AllCyls `$00C9` | $AD20 (CalculateKnockRetard_MM) | $AD25 (CalculateKnockRetard_MM) | TIC1 | Confirmed (known): main decrement against the TIC1 knock increment at $897C; fixed in the C4 experiment ($B516, OEM bugfix). |
| lost update | Timer_CountdownFromStartRunForAisFeedback `$00B0` | $B14A (ControlCruiseServo1_MM) | $B16C (ControlCruiseServo1_MM) | TIC1 | Same pattern: main countdown (LDAA ... DECA, STAA) against the crank-interrupt write at $83C8. |
| lost update | Timer_CountdownFromStartRunForAisFeedback `$00B0` | $B169 (ControlCruiseServo1_MM) | $B16C (ControlCruiseServo1_MM) | TIC1 | Same pattern: main countdown (LDAA ... DECA, STAA) against the crank-interrupt write at $83C8. |
| lost update | BitFlags049E `$049E` | $E2F6 (SomethingWithAmbientSensor_SM) | $E2FB (SomethingWithAmbientSensor_SM) | TOC1 | — |
| lost update | VehicleSpeed_HB `$0049` | $F560 (CODEf101) | $F564 (CODEf101) | TIC2, TOC1 | Two writers: main stores the filtered value with STD while TIC2 ($B07F) and TOC1 ($130A) also store it; ownership of the variable to be decided before calling it a race. |
| lost update | VehicleSpeed_LB `$004A` | $F560 (CODEf101) | $F564 (CODEf101) | TIC2, TOC1 | See VehicleSpeed_HB. |
| lost update | CrankActivityTimer `$014E` | $F88C (IncrementLoopCounters_MM) | $F892 (IncrementLoopCounters_MM) | PAI, TIC1 | Same pattern as $C9: main LDAA/DECA/STAA against the reload to $FF in Isr_PAI_CamPhase ($7930) and Isr_TIC1_CrankEvent ($7A87). A reload between them is lost until the next event; while the engine turns the next event reloads it. |
| lost update | IODev_0409 `$0409` | $FBD5 (ResetCOPTimer) | $FBDA (ResetCOPTimer) | TIC1 | — |
| torn read | KeyOnOrEngineRunningTime `$00B1` | $1A48 (ControlAsdRelay_MM) | $1AB0 (ControlAsdRelay_MM) | TIC1 | Torn read only if $00B1/$00B2 form one 16-bit value: the handler stores them with one STD at $83C3; the main reads may be of two separate byte variables. Not reviewed. |
| torn read | KeyOnOrEngineRunningTime `$00B1` | $347D (CalculateTargetIdleSpeed_MM) | $34BE (CalculateTargetIdleSpeed_MM) | TIC1 | Torn read only if $00B1/$00B2 form one 16-bit value: the handler stores them with one STD at $83C3; the main reads may be of two separate byte variables. Not reviewed. |
| torn read | KeyOnOrEngineRunningTime `$00B1` | $3795 (CalculateAISPosition3) | $37CE (MultiplyTempvar1ByA_Unsign_A) | TIC1 | Torn read only if $00B1/$00B2 form one 16-bit value: the handler stores them with one STD at $83C3; the main reads may be of two separate byte variables. Not reviewed. |
| torn read | KeyOnOrEngineRunningTime `$00B1` | $3A33 (AIS_Subroutine_12) | $3A5E (AIS_Subroutine_12) | TIC1 | Torn read only if $00B1/$00B2 form one 16-bit value: the handler stores them with one STD at $83C3; the main reads may be of two separate byte variables. Not reviewed. |
| torn read | FaultList6 `$0021` | $5B40 (ThrowNonCriticalError) | $5B44 (ThrowNonCriticalError) | TOC1 | — |
| torn read | FaultList6 `$0021` | $5E22 (UpdateErrorTimersAndPossiblyClearErrors_MM) | $5E31 (UpdateErrorTimersAndPossiblyClearErrors_MM) | TOC1 | — |
| torn read | KeyOnOrEngineRunningTime `$00B1` | $6608 (VerifyOperationOfThermostat_MM) | $6613 (VerifyOperationOfThermostat_MM) | TIC1 | Torn read only if $00B1/$00B2 form one 16-bit value: the handler stores them with one STD at $83C3; the main reads may be of two separate byte variables. Not reviewed. |
| torn read | KeyOnOrEngineRunningTime `$00B1` | $6636 (VerifyOperationOfASDRelayAndO2Sensor_MM) | $6658 (VerifyOperationOfASDRelayAndO2Sensor_MM) | TIC1 | Torn read only if $00B1/$00B2 form one 16-bit value: the handler stores them with one STD at $83C3; the main reads may be of two separate byte variables. Not reviewed. |
| torn read | KeyOnOrEngineRunningTime `$00B1` | $6DF6 (TransFuel_CalculateDecreasingMAPTransientFuel) | $6E30 (TransFuel_CalculateDecreasingMAPTransientFuel) | TIC1 | Torn read only if $00B1/$00B2 form one 16-bit value: the handler stores them with one STD at $83C3; the main reads may be of two separate byte variables. Not reviewed. |
| lost update | BAUD `$102B` | $4FEE (DRBIISerialCommunications_MM) | $4FF9 (DRBIISerialCommunications_MM) | TOC1 | I/O register |
| lost update | SCDR `$102F` | $501F (DRBIISerialCommunications_MM) | $5022 (DRBIISerialCommunications_MM) | TOC1 | I/O register |
| lost update | SCDR `$102F` | $67D8 (AltSerialComsRoutine) | $67E0 (AltSerialComsRoutine) | TOC1 | I/O register |
| lost update | SCDR `$102F` | $6D24 (CODE6cc4) | $6D29 (CODE6cc4) | TOC1 | I/O register |
| lost update | SCDR `$102F` | $6D5F (EchoSerialData) | $6D62 (EchoSerialData) | TOC1 | I/O register |

```sh
python3 tools/isr_races.py [--rom roms/5007033.bin] [--json out.json]
```
