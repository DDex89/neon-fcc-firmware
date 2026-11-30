        org $FED8
; Preserve incoming I mask when called from either main or ISR.
; Preserve original A/B and compare flags at exit.
FaultMask:
        clr     >$005C
        tba
        comb
        psha
        tpa
        psha
        sei
        andb    <$58
        stab    <$58
        pula
        bita    #$10
        bne     FaultMasked
        pula
        cmpa    #$80
        beq     FaultDone
        cli
FaultDone:
        rts
FaultMasked:
        pula
        cmpa    #$80
        rts
FaultEnd:
