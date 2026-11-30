        org $FF51
; Main-loop stack contains staged base factor (A then B on pop).
; A/B carry legacy pressure multiplier and extended mode; Temp0 is slow
; factor. Dirty bit set by crank conversion. Commit is one IRQ-masked
; transaction; a changed input discards the whole candidate.
CommitFuel:
        sei
        ldx     #$0466
        brclr   $00,x,#$01,DiscardFuel
        brset   $00,x,#$20,DiscardFuel
        staa    >$0452
        stab    >$0467
        ldy     <$F4
        sty     <$98
        pula
        pulb
        std     <$9C
        bset    $00,x,#$40
        cli
        rts
DiscardFuel:
        ins
        ins
        cli
        rts

; Isolated-bench lockout at both normal injection command sites.
; Never command fuel from an unvalidated or obsolete load snapshot.
; Positive gauge remains locked irrespective of edited knock calibration.
; Caller is a crank path with IRQ masked. No actuator test claim.
GuardCommand:
        psha
        pshb
        ldaa    >$0466
        anda    #$61
        cmpa    #$41
        bne     CommandBlocked
        brclr   <$58,#$A0,CommandPressure
        bra     CommandBlocked
CommandPressure:
        ldd     >$0464
        subb    <$33
        sbca    #$00
        bcs     CommandAllowed
        cpd     #$0000
        bne     CommandBlocked
CommandAllowed:
        pulb
        pula
        bset    <$74,#$04
        ldaa    #$04
        staa    >$0410
        rts
CommandBlocked:
        pulb
        pula
        rts
PublishEnd:
