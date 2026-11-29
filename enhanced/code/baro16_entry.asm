; B4CC experimental extended-range BARO. Replace E85D-E8D1 in place.
; Atmosphere stays in the legacy byte. No update from running manifold MAP.
; Reset hooks call the two helpers below. BaroValid16 is a one-byte flag.
HandleBaroReadRequirement_MM:
        bset    <BitFlags67,#$40
        clr     >Timer_BaroReadInterval
        rts

; A=key-on ADC, restore A. Return unsigned HI iff valid, like stock CMPA/BHI.
EnhancedMapKeyOnCheck:
        clr     >BaroValid16
        cmpa    >MAPLOW_MapSensorLowerLimit
        bcs     EnhancedKeyOnBad
        cmpa    >MAPHIG_MapSensorUpperLimit
        bcc     EnhancedKeyOnBad
        psha
        jsr     >EnhancedMapConvert16
        tsta
        bne     EnhancedKeyOnBadPop
        cmpb    >BAROLO_BaroReadValidLowLimit
        bcs     EnhancedKeyOnBadPop
        cmpb    >BAROHI_BaroReadValidHighLimit
        bhi     EnhancedKeyOnBadPop
        ldaa    #$01
        staa    >BaroValid16
        pula
        cmpa    #$00
        rts
EnhancedKeyOnBadPop:
        pula
EnhancedKeyOnBad:
        cmpa    #$FF
        rts

; Replaces the reset-only call to SaveBaroPressure. Never use simulated
; MAP as a valid atmospheric sample. A warm-reset/cranking sample may
; still not be atmospheric; this needs a separate validity/timing audit.
EnhancedBaroInit:
        tst     >BaroValid16
        beq     EnhancedBaroFallback
        ldd     >MapPressure16
        tsta
        bne     EnhancedBaroFallback
        cmpb    >BAROLO_BaroReadValidLowLimit
        bcs     EnhancedBaroFallback
        cmpb    >BAROHI_BaroReadValidHighLimit
        bhi     EnhancedBaroFallback
        stab    <BaroPressure
        rts
EnhancedBaroFallback:
        clr     >BaroValid16
        ldaa    >BARDFT_BaroReadDefaultValue
        staa    <BaroPressure
        rts
EnhancedBaroBlockEnd:
        dcb.b   $E8D2-EnhancedBaroBlockEnd,$FF
