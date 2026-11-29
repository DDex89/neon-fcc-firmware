; B4CC $8A95-$8AD2 (62 bytes). Reuse original code space for axis selection.
; Shared legacy coordinate remains unchanged for spark/idle.
CalculateInjectorPulsewidthForEngineRunning:
        ldaa    <MapValue
        ldx     #MAPHI_HiMAP3DInputModifierFromMAP
        jsr     >Lookup4ByteTable
        staa    <MAPRescaledfor3D
        ldd     >MapPressure16
        cpd     #$00FF
        bls     EnhancedFuelStockAxis
        cpd     >MapPressureMax
        bcc     EnhancedFuelAxisFull
        subd    #$00FF
        pshb
        psha
        ldd     >MapPressureMax
        subd    #$00FF
        xgdx
        pula
        pulb
        fdiv                        ; X = floor(65536 * delta / range)
        xgdx                        ; A = high byte of fraction
        bra     EnhancedFuelBoostAxis
EnhancedFuelAxisFull:
        ldaa    #$FF
EnhancedFuelBoostAxis:
        ldx     #EnhancedBoostFuelTable
        bra     EnhancedFuelLookupJump
EnhancedFuelStockAxis:
        ldaa    <MAPRescaledfor3D
        ldx     #PRTTBL_FuelFromRPMAndMAP
EnhancedFuelLookupJump:
        jmp     >EnhancedFuelLookup
        dcb.b   4,$FF
