; Stage 6: B4CC bench-only knock-map dispatch and final spark ceiling.
; The stock accumulator is global, not per-cylinder.
; Preserve original lookup args in the legacy/fault path.
EnhancedKnockLookup:
        psha
        pshb
        brclr   <b58_IPL1,#$E0,EnhancedKnockCheckRange
        bra     EnhancedKnockLegacy
EnhancedKnockCheckRange:
        ldd     >MapPressure16
        tsta
        beq     EnhancedKnockLegacy
        ins
        ins
        pshx
        jsr     >EnhancedEnrichmentAxis
        pulx
        cpx     #MAXRTD_MaximumKnockRetardPerCylinder
        beq     EnhancedKnockAccum
        cpx     #RETMAX_MaxKnockRetardFromMap
        beq     EnhancedKnockApplied
        ldx     #EnhancedBoostArmap
        bra     EnhancedKnockDispatch
EnhancedKnockAccum:
        ldx     #EnhancedBoostMaxrtd
        bra     EnhancedKnockDispatch
EnhancedKnockApplied:
        ldx     #EnhancedBoostRetmax
EnhancedKnockDispatch:
        jmp     >Lookup4ByteTable
EnhancedKnockLegacy:
        pulb
        pula
        jmp     >Lookup4ByteTable

; Replace JSR DebugMode_SparkOverride at ScheduleIgnitionCoils; perform stock diagnostic
; override first, then a signed upper bound before the existing D8..6C clamp.
; No effect at MAP16 <=255. Never increase the input advance.
EnhancedFinalSpark:
        jsr     >DebugMode_SparkOverride
        psha
        ldaa    >MapPressure16
        beq     EnhancedFinalSparkLegacy
        pula
        cmpa    >EnhancedBoostAdvanceCeiling
        ble     EnhancedFinalSparkDone
        ldaa    >EnhancedBoostAdvanceCeiling
EnhancedFinalSparkDone:
        rts
EnhancedFinalSparkLegacy:
        pula
        rts

        include "enhanced_knock_cal.inc"
EnhancedKnockEnd:
