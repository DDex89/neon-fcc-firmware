; Separate Alpha Rev C conservative spark-transition candidate.
; Addresses frozen to the published Alpha, not a general-purpose patch.
        org $FE40
SparkSeam:
        jsr     >$B437
        psha
        ldd     >$0464
        cpd     #$00E0
        bls     SparkSeamUnchanged
        cpd     #$00FF
        bcc     SparkSeamFull
        subd    #$00E0
        aslb
        aslb
        aslb
        bra     SparkSeamWeight
SparkSeamFull:
        ldab    #$FF
SparkSeamWeight:
        pshb
        ldab    <$97
        ldx     #$DB3A
        jsr     >$FF00
        tab
        tsx
        ldaa    $01,x
        cba
        ble     SparkSeamDone
        sba
        ldab    $00,x
        cmpb    #$FF
        beq     SparkSeamSubtract
        mul
        adca    #$00
SparkSeamSubtract:
        tab
        ldaa    $01,x
        sba
SparkSeamDone:
        ins
        ins
        rts
SparkSeamUnchanged:
        pula
        rts

; Taper the independent final ceiling over the same absolute load band,
; from the existing stock maximum 108 raw to the original Alpha ceiling.
; Never advance the original result. Preserve B after stock override.
FinalSparkSeam:
        jsr     >$6887
        pshb
        psha
        ldd     >$0464
        cpd     #$00E0
        bls     FinalSparkUnchanged
        cpd     #$00FF
        bcc     FinalSparkFull
        subd    #$00E0
        aslb
        aslb
        aslb
        ldaa    #$6C
        suba    >$DDBF
        mul
        adca    #$00
        tab
        ldaa    #$6C
        sba
        tab
        bra     FinalSparkApply
FinalSparkFull:
        ldab    >$DDBF
FinalSparkApply:
        pula
        cba
        ble     FinalSparkReturn
        tba
FinalSparkReturn:
        pulb
        rts
FinalSparkUnchanged:
        pula
        pulb
        rts

; Saturated 8-bit knock threshold is unobservable by an 8-bit ADC.
; On positive gauge pressure and valid BARO, use the existing fuel-cut
; path rather than pretending that the extended retard maps provide
; working knock detection. No guessed sensor calibration.
KnockPressureGate:
        sei
        tst     >$0466
        beq     KnockPressureOriginal
        ldd     >$0464
        subb    <$33
        sbca    #$00
        bcs     KnockPressureOriginal
        cpd     #$0000
        beq     KnockPressureOriginal
        ldaa    <$CB
        cmpa    #$FF
        bne     KnockPressureOriginal
        cli
        jmp     >$70B6
KnockPressureOriginal:
        jmp     >$DC1C
        org $FF00
; Exactly the first-row 17-column interpolation of the stock 3D lookup.
; B = normalized RPM, X = first cell. A result; X/B scratch.
Row0Signed:
        ldaa    #$10
        mul
        pshb
        tab
        abx
        pulb
        ldaa    $00,x
        suba    $01,x
        jmp     >$B4A8
        org $FF20
Row0Unsigned:
        ldaa    #$10
        mul
        pshb
        tab
        abx
        pulb
        ldaa    $00,x
        suba    $01,x
        jmp     >$B4AC
SparkEnd:
