        org $DFE0
; C3: snapshot the clipped MAP once with IRQ masked.
; Only the vacuum domain may publish; high/invalid samples remain diagnostic.
StartFuel:
        sei
        pshx
        pshb
        ldx     #$0466
        bclr    $00,x,#$20
        ldaa    <$8B
        staa    >$046A
        jsr     >$DEDA
        pulb
        pulx
        cli
        clra
        brclr   <$65,#$10,StartOpen
        jmp     >$76A6
StartOpen:
        jmp     >$76D5
StartEnd:
