        org $DED7
; Entry from crank delta wrapper. Wrapper restores A/B/X.
; Preserve coherent vacuum publication on ordinary vacuum changes.
; A fault or excursion above BARO invalidates it until a fresh pass.
DirtyMap:
        stab    >$01AB
CheckRegime:
        ldx     #$0466
        brclr   $00,x,#$01,DirtyDone
        brset   <$58,#$A0,DirtyMark
        ldd     >$0464
        tsta
        bne     DirtyMark
        cmpb    <$33
        bls     DirtyDone
DirtyMark:
        bset    $00,x,#$20
        bclr    $00,x,#$40
DirtyDone:
        rts
DirtyEnd:
