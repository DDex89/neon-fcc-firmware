        org $E8B0
; Reject a retained/warm signature or recorded trap as proof of
; atmosphere. Fallback is not trusted BARO. Cold sample is provisional.
ResetGuard:
        jsr     >$DCC8
        ldaa    #$FF
        staa    <$CB
        ldd     <$03
        cpd     #$AAA5
        beq     ResetUntrusted
        tst     >$0000
        beq     ResetDone
ResetUntrusted:
        clr     >$0466
        ldaa    >$CAE0
        staa    <$33
ResetDone:
        rts
ResetEnd:
