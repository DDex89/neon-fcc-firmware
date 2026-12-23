; Main Enhanced: standard Mode 01 PID 0B, true absolute kPa.
; Diagnostic ADC refresh is separate from crank-synchronous engine MAP.
; Preserve legacy ObdMapValue counts for freeze frame and old RAM readers.
EnhancedObdMap0B:
        ldaa    >ObdMapKpa
        staa    >IsoRespData1
        ldx     #$0494
        jmp     >IsoFinishResponse

; Input A=raw ADC, IRQ masked by existing sampling routine.
; Return A=legacy saturated count, preserve X/Y. No write to engine MAP16.
EnhancedObdRefresh:
        pshy
        jsr     >EnhancedMapConvert16
        pshb
        psha
        xgdy
        ldaa    #$69
        jsr     >ScaleYbyA
        xgdy
        tsta
        beq     EnhancedObdRefreshByte
        ldab    #$FF
EnhancedObdRefreshByte:
        stab    >ObdMapKpa
        pula
        pulb
        puly
        tsta
        beq     EnhancedObdRefreshLegacy
        ldaa    #$FF
        rts
EnhancedObdRefreshLegacy:
        tba
        rts
EnhancedObdEnd:
