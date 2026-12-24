; FCC "OEM Bugfix": the original firmware with proven errors corrected and nothing else.
;
; One source for all 17 images on the four code bases. The builder puts the addresses of the base in front
; (AT_... are the places to change, taken from the address map of the base) and checks the original bytes.
; What each error does, how it was proven and what was left out on purpose: README.md.

; ---------------------------------------------------------------- 1. scan tool command $14 $4B
; The jump table has 11 entries, $40 to $4A, but 12 numbers were accepted. $4B jumped into the code behind the
; table and ended at an illegal instruction: restart of the controller. Now it ends the command like $4C and up.
        org     AT_DRB_LIMIT
        cmpb    #$0A                    ; was #$0B
END_DRB_LIMIT:

; ---------------------------------------------------------------- 2. CCD message $A4, second data byte
; Bit 7 was set when bit 5 of $0011 was clear. That byte is a cell of the adaptive fuel memory here, so the bit
; was random. SBEC3 builds the same message from a table in which this bit is marked unused: always 0.
        org     AT_CCD_BIT7
        bra     END_CCD_BIT7            ; was brset <$11,#$20 / orab #$80
        nop
        nop
        nop
        nop
END_CCD_BIT7:

; ---------------------------------------------------------------- 3. OBD-II service $03 with a stored fault
; The service uses Y as a pointer. It runs inside the 1.9 ms tick, whose rest addresses the I/O device through
; Y = $0400. After every answer with a code one tick talked to the ROM instead.
        org     AT_ISO_CODES_END
        jsr     >IsoCodesEnd            ; was ldx #$0498
END_ISO_CODES_END:

; ---------------------------------------------------------------- 4. knock retard
; The main loop takes one step back with load, decrement, store. A crank interrupt in between that adds retard
; for a knocking cylinder was overwritten.
        org     AT_KNOCK_STEP
        jsr     >KnockStep
        bra     END_KNOCK_STEP
        nop
        nop
END_KNOCK_STEP:

; ---------------------------------------------------------------- 5. delay before closed-loop idle control
; Counts $00B0 down, ends it early near the target speed and sets bit 5 of $0071 when it is over. The crank
; interrupt loads the delay when the engine is turned over; if it came in between, the delay was lost.
; Same decisions as the original, but in one piece without interrupts.
        org     AT_IDLE_DELAY
        sei
        ldab    <$B0
        beq     IdleDelayOver
        brclr   <$71,#$20,IdleDelayCount
        brclr   <$68,#$20,IdleDelayCount
        ldab    >AT_IDLE_MARGIN         ; within this distance of the target speed, rpm x 8
        clra
        addd    <$78
        bcs     IdleDelayEnd
        cpd     <$7A
        bcc     IdleDelayEnd
IdleDelayCount:
        dec     >$00B0
        bra     IdleDelayDone
IdleDelayEnd:
        clr     >$00B0
        bra     IdleDelayDone
IdleDelayOver:
        bset    <$71,#$20
IdleDelayDone:
        cli
        nop
END_IDLE_DELAY:

        ifd     FIX_FREEZE
; ---------------------------------------------------------------- 6. freeze frame of an unconfirmed fault
; When the monitor passes again, the freeze frame of the pending fault is to be erased. The compare took the
; high byte of the descriptor address instead of the fault number behind it and never matched.
        org     AT_FREEZE_COMPARE
        ldx     6,y                     ; was ldx #$011E / ldaa 0,x / cmpa 6,y
        ldaa    0,x
        cmpa    >$011E
END_FREEZE_COMPARE:
        endc

; ---------------------------------------------------------------- new code
        org     $FDDA
KnockStep:
        sei
        ldaa    <$C9
        beq     KnockStepEnd
        dec     >$00C9
KnockStepEnd:
        cli
        rts
IsoCodesEnd:
        ldy     #$0400
        ldx     #$0498
        rts
END_NEW_CODE:
