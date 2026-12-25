; FCC 1995 Neon: wideband oxygen sensor on the input of the downstream sensor (pin 7), as an option on top of MAP16 or of any option above
; it. Built by build_wide16_option.py, which supplies the addresses (AT_..., RET_..., NEXT_..., names of the original) and the calibration (CAL_...).
;
; The controller of the sensor gives 0 to 5 V, a straight line over lambda. The original converts this input once per pass of the main loop,
; 5/255 V per count, and would take the voltage for that of a narrowband sensor. So every place that reads it gets WideO2 instead: the voltage
; that a narrowband sensor would give at this lambda. The reading itself stays in DownstreamO2Volts.
; Lean under boost: above WIDE16GP for WIDE16TM leaner than WIDE16LM, or without a signal, cuts the fuel in the way of the overboost cut of
; MAP16, until the pressure is down at WIDE16GP again.
; WIDE16SW = 0: the reading goes through as in the original, nothing is cut.

DownstreamO2Volts equ $016F             ; A/D value, 5/255 V
LastTpsVolts    equ $0174
LoopTimeLast    equ $0455               ; time of the last pass, 0.512 ms per count
MapPressure16   equ $0464               ; MAP16 option, 105/256 kPa per count
; In the buffer for programs of the DRB tester, which nothing else uses; cleared at reset
WideLambda      equ $02F8               ; 2 bytes, lambda x 32768, so the first byte alone is lambda x 128. 0 = no signal
WideO2          equ $02FA               ; what the original gets instead of the reading
LeanTime        equ $02FC               ; 2 bytes, time too lean under boost, 0.512 ms per count; $FFFF = fuel cut
WideCuts        equ $02FE               ; fuel cuts since the ignition was switched on

RICH_O2         equ 40                  ; 0.78 V
LEAN_O2         equ 5                   ; 0.10 V
NO_O2           equ 23                  ; 0.45 V, neither rich nor lean for the check of the downstream sensor

; ---------------------------------------------------------------- calibration
        org AT_BLOCK
        dc.b    "WIDE16",1
WIDE16SW:
        dc.b    CAL_SWITCH
WIDE16LO:
        dc.b    CAL_LOWEST              ; A/D value below which there is no signal
WIDE16NS:
        dc.b    CAL_NO_SIGNAL           ; no signal under boost: 1 = as too lean, 0 = as good
WIDE16OF:
        dc.w    CAL_OFFSET              ; lambda x 32768 at 0 V
WIDE16SL:
        dc.w    CAL_SLOPE               ; lambda x 32768 per 256 A/D steps
WIDE16LM:
        dc.w    CAL_LIMIT               ; lambda x 32768: leaner is too lean under boost
WIDE16GP:
        dc.w    CAL_PRESSURE            ; under boost = above this pressure, 105/256 kPa
WIDE16TM:
        dc.w    CAL_TIME                ; time until the fuel is cut, 0.512 ms

; ---------------------------------------------------------------- fuel cut
; In front of the overboost test of MAP16 (and of the injector test of FUEL16, if that is there)
WideFuelOn:
        tst     >LeanTime
        bmi     WideCut
        jmp     >NEXT_ON
WideCut:
        jmp     >RET_ON_CUT
WideFuelOff:
        tst     >LeanTime
        bmi     WideStay
        jmp     >NEXT_OFF
WideStay:
        jmp     >RET_OFF_CUT
END_BLOCK:

; ---------------------------------------------------------------- main loop
        org AT_CODE
; Takes the place of "std LastTpsVolts, cli" at the end of A2DAndStoreTPS_and_CruiseVolts_MM
WideRead:
        std     >LastTpsVolts
        cli
        ldaa    >DownstreamO2Volts
        tst     >WIDE16SW
        beq     WideOff
        cmpa    >WIDE16LO
        bcs     WideNoSignal
        ldy     >WIDE16SL
        jsr     >ScaleYbyA
        xgdy
        addd    >WIDE16OF
        std     >WideLambda
        xgdx
        ldaa    #RICH_O2
        clrb
        cpx     #$8000                  ; lambda 1
        bcs     WideRich
        ldaa    #LEAN_O2
WideRich:
        cpx     >WIDE16LM
        bls     WideGuard
        incb
; A = voltage of a narrowband sensor, B not 0 = too lean for boost
WideGuard:
        staa    >WideO2
        ldx     >MapPressure16
        cpx     >WIDE16GP
        bls     LeanOver
        ldx     >LeanTime
        bmi     LeanKept                ; cut until the pressure is down
        tstb
        beq     LeanOver
        ldab    >LoopTimeLast
        abx
        cpx     >WIDE16TM
        bcs     LeanStore
        inc     >WideCuts
        ldx     #$FFFF
        bra     LeanStore
WideNoSignal:
        ldx     #$0000
        stx     >WideLambda
        ldaa    #NO_O2
        ldab    >WIDE16NS
        bra     WideGuard
WideOff:
        staa    >WideO2
        ldx     #$0000
        stx     >WideLambda
LeanOver:
        ldx     #$0000
LeanStore:
        stx     >LeanTime
LeanKept:
        rts
END_CODE:
