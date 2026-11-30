; Retain old/new full pressure across the two crank MAP conversion paths.
; Var_01AB has one original direct writer and one reader (L8665).
; It becomes signed previous-minus-current pressure, saturated to +/-127
; to avoid NEGB overflow at L867A. No extra RAM. Preserve A/B/X/Y return
; values; the original join immediately stores A and overwrites CCR.
        org $DE90
CrankLiveDelta:
        pshx
        psha
        ldd     >$0464
        pshb
        psha
        tsx
        ldaa    $02,x
        ldx     $03,x
        jsr     >$E8DF
        bra     CrankDeltaSave
CrankSimDelta:
        pshx
        psha
        ldd     >$0464
        pshb
        psha
        tsx
        ldaa    $02,x
        ldx     $03,x
        jsr     >$DC37
CrankDeltaSave:
        pshx
        pshb
        psha
        tsx
        ldd     $04,x
        subd    >$0464
        cpd     #$007F
        ble     CrankDeltaMin
        ldab    #$7F
        bra     CrankDeltaStore
CrankDeltaMin:
        cpd     #$FF81
        bge     CrankDeltaStore
        ldab    #$81
CrankDeltaStore:
        stab    >$01AB
        pula
        pulb
        pulx
        ins
        ins
        ins
        ins
        ins
        rts
CrankDeltaEnd:
