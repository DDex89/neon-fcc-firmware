; B4CC bench-only MAP16 protection.
; A=0 reset countdown, 1 continue (countdown decremented), 2 cut/hold.
; Original callers retain their own shutdown, restore and DTC paths.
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
