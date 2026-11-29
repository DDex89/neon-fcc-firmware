; B4CC bench-only MAP16 protection.
; A=0 reset countdown, 1 continue (countdown decremented), 2 cut/hold.
; Original callers retain their own shutdown, restore and DTC paths.
; Invalid sensor or positive gauge pressure with invalid BARO -> cut.
EnhancedOverboostCheck:
        brset   <b58_IPL1,#$A0,EnhancedPressureCut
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

        include "enhanced_pressure_cal.inc"
EnhancedPressureEnd:
