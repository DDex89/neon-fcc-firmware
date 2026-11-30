        org $DFE0
StartFuel:
        sei
        pshx
        ldx     #$0466
        bclr    $00,x,#$20
        pulx
        cli
        clra
        brclr   <$65,#$10,StartOpen
        jmp     >$76A6
StartOpen:
        jmp     >$76D5
StartEnd:
