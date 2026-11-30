        org $FFC0
; Relocated original LDAA/LDX pairs, one coherent sample.
SnapshotCold:
        ldaa    >$046A
        ldx     #$CF24
        rts
SnapshotBaro:
        ldaa    >$046A
        ldx     #$C29C
        rts
SnapshotAir:
        ldaa    >$046A
        ldx     #$C2DD
        rts
LookupEnd:
