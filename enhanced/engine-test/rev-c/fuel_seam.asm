; Numerical load seam for the original Alpha WOT and MAPFAC curves.
; Bench-only, not measured fuel delivery or AFR. No reduction of the
; original WOT factor; no change to the extended table or its thresholds.
        org $B550
WotSeam:
        jsr     >$B437
        psha
        ldd     >$0464
        cpd     #$00E0
        bls     WotUnchanged
        cpd     #$00FF
        bcc     WotFull
        subd    #$00E0
        aslb
        aslb
        aslb
        bra     WotWeight
WotFull:
        ldab    #$FF
WotWeight:
        pshb
        clra
        ldab    <$97
        ldx     #$DCCF
        jsr     >$B437
        tab
        tsx
        ldaa    $01,x
        cba
        bcc     WotDone
        tba
        suba    $01,x
        ldab    $00,x
        cmpb    #$FF
        beq     WotAdd
        mul
        adca    #$00
WotAdd:
        adda    $01,x
WotDone:
        ins
        ins
        rts
WotUnchanged:
        pula
        rts

; OEM and extended MAPFAC use different encodings. Blend the effective
; 16-bit Q8 multiplier, then publish its pair with IRQ masked. The old
; update is retained outside the taper. Return A matches the published
; legacy byte, including the stock caller's following redundant STAA.
MapfacSeam:
        psha
        pshb
        ldd     >$0464
        cpd     #$00E0
        bls     MapfacOriginal
        cpd     #$00FF
        bhi     MapfacOriginal
        pulb
        pula
        jsr     >$FA9D
        psha
        ldd     >$0464
        cpd     #$00E0
        bls     MapfacZero
        cpd     #$00FF
        bcc     MapfacFull
        subd    #$00E0
        aslb
        aslb
        aslb
        bra     MapfacWeight
MapfacZero:
        clrb
        bra     MapfacWeight
MapfacFull:
        ldab    #$FF
MapfacWeight:
        pshb
        tsx
        ldaa    #$01
        ldab    >$DD6D
        subb    $01,x
        sbca    #$00
        xgdy
        ldaa    $00,x
        cmpa    #$FF
        beq     MapfacFinish
        jsr     >$FACF
MapfacFinish:
        xgdy
        tsx
        addb    $01,x
        adca    #$00
        tsta
        beq     MapfacByte
        incb
        ldaa    $01,x
        bra     MapfacPublish
MapfacByte:
        tba
        clrb
MapfacPublish:
        ins
        ins
        sei
        staa    >$0452
        stab    >$0467
        cli
        rts
MapfacOriginal:
        pulb
        pula
        jmp     >$DC8D
FuelSeamEnd:
