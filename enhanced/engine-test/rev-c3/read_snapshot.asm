        org $FF2E
; Extended MAPFAC selector consumes the same sample as the legacy
; MAP-dependent factors whenever the transaction is in valid vacuum.
; Invalid/dirty paths retain the diagnostic live calculation but cannot commit.
SnapshotD:
        ldd     >$0464
        pshx
        ldx     #$0466
        brclr   $00,x,#$01,SnapshotReturn
        brset   $00,x,#$20,SnapshotReturn
        clra
        ldab    >$046A
SnapshotReturn:
        pulx
        rts
SnapshotVacuum:
        ldaa    <$33
        suba    >$046A
        rts
SnapshotEnd:
