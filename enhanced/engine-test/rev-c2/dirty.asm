        org $DED7
; B = signed delta from C1 wrapper; any nonzero (including saturation)
; marks the transaction dirty and invalidates the prior publication.
; Preserve registers for original join.
DirtyMap:
        stab    >$01AB
        tstb
        beq     DirtyDone
        pshx
        ldx     #$0466
        brclr   $00,x,#$01,DirtyPop
        bset    $00,x,#$20
        bclr    $00,x,#$40
DirtyPop:
        pulx
DirtyDone:
        rts
DirtyEnd:
