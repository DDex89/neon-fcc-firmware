        org $B5DA
StageBase:
        pshb
        psha
        ldaa    <$33
        jmp     >$7758
LatchFeedback:
        pshx
        ldx     #$0466
        bset    $00,x,#$80
        bset    $00,x,#$20
        bclr    $00,x,#$40
        pulx
        jmp     >$DF40
ReleaseFeedback:
        pshx
        ldx     #$0466
        bclr    $00,x,#$80
        pulx
        jmp     >$DF44
StageEnd:
