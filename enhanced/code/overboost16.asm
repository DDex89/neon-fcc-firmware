; B4CC bench-only MAP16 protection.
; A=0 reset countdown, 1 continue (countdown decremented), 2 cut/hold.
; One running-engine main-loop gate precedes every stock cut/restore branch.
; Invalid sensor or positive gauge pressure with invalid BARO -> cut.
EnhancedOverboostCheck:
        brclr   <b58_IPL1,#$A0,EnhancedPressureCheckADC
        bra     EnhancedPressureCut
EnhancedPressureCheckADC:
        ldaa    <MapVolts
        cmpa    >MAPLOW_MapSensorLowerLimit
        bcs     EnhancedPressureCut
        cmpa    >MAPHIG_MapSensorUpperLimit
        bcc     EnhancedPressureCut
        ldd     >MapPressure16
        cpd     >EnhancedAbsoluteLimit
        bcc     EnhancedPressureCut
        subb    <BaroPressure
        sbca    #$00
        bcs     EnhancedPressureReset
        tst     >BaroValid16
        bne     EnhancedPressureGauge
        cpd     #$0000
        bne     EnhancedPressureCut
        bra     EnhancedPressureReset
EnhancedPressureGauge:
        cpd     >EnhancedGaugeInstant
        bhi     EnhancedPressureCut
        cpd     >EnhancedGaugeTimed
        bcs     EnhancedPressureReset
        ldaa    <Timer_OverboostCountdown
        beq     EnhancedPressureCut
        deca
        staa    <Timer_OverboostCountdown
        ldaa    #$01
        rts
EnhancedPressureReset:
        clra
        rts
EnhancedPressureCut:
        ldaa    #$02
        rts

; Running-engine entry from $705E. The original stopped-engine early
; return is unchanged. Evaluate pressure exactly once before any stock
; limiter can clear the fuel-cut bit. Main-loop caller has IRQs enabled.
EnhancedPressureGate:
        sei
        jsr     >EnhancedOverboostCheck
        cli
        cmpa    #$02
        beq     EnhancedPressureGateCut
        tsta
        bne     EnhancedPressureGateContinue
        ldaa    >TRNTIM_OverboostFuelShutoffDelay
        staa    <Timer_OverboostCountdown
EnhancedPressureGateContinue:
        ldd     <VehicleSpeed_HB
        asld
        asld
        jmp     >EnhancedPressureGateResume
EnhancedPressureGateCut:
        jmp     >Cutout_SetOBCodeAndShutdown

; TPS-simulated MAP is a legacy sensor-equivalent value, not a raw
; extended-range sensor sample. Keep the original stock transfer and
; publish both representations in the old 0..255-count domain.
EnhancedMapSimulated:
        jsr     >SimulateMapReadingFromTps
        ldab    #$F4
        mul
        addd    #$15DC
        bcc     EnhancedMapSimulatedStore
        ldaa    #$FF
EnhancedMapSimulatedStore:
        tab
        clra
        std     >MapPressure16
        tba
        rts

        include "enhanced_pressure_cal.inc"
EnhancedPressureEnd:
