; FCC 1995 Neon: one wideband oxygen sensor in place of a narrowband one, as an option on top of MAP16 or of any option above it. Built by
; build_wide16_option.py, which supplies PIN, the addresses (AT_..., RET_..., NEXT_..., names of the original) and the calibration (CAL_...).
;
; PIN = 8: instead of the upstream sensor. The closed loop of the original works with it.
; PIN = 7: instead of the downstream sensor, for a car that keeps its upstream sensor.
;
; The controller of the sensor gives 0 to 5 V, a straight line over lambda. The original converts both inputs once per pass of the main loop,
; 5/255 V per count. Its routines get the voltage that a narrowband sensor would give at this lambda; the reading itself is kept in WideRaw.
; No signal (sensor cold, broken or not connected), PIN = 8: closed loop ends at once in the way of the original, which would go on for
; six seconds, or two minutes after a start, and raise the trim meanwhile. Under the test load the input looks like an open sensor, so the
; original finds the fault by itself and stores P0134.
; Lean under boost: above WIDE16GP for WIDE16TM leaner than WIDE16LM, or without a signal, cuts the fuel in the way of the overboost cut of
; MAP16, until the pressure is down at WIDE16GP again.
; WIDE16SW = 0: a narrowband sensor is connected again, its reading goes through as in the original, nothing is cut.

BitFlags65      equ $65                 ; bit 4: closed loop
BatteryVolts    equ $8C
O2SensorVolts   equ $8D                 ; upstream sensor, 5/255 V
ClosedLoopTimer equ $00B6
CellEventCounter equ $00B8
OutputBits2     equ $EE                 ; bit 0: test load on the line of the sensor
DownstreamO2Volts equ $016F             ; A/D value, 5/255 V
LastTpsVolts    equ $0174
FuelSystemStatus equ $043B
LoopTimeLast    equ $0455               ; time of the last pass, 0.512 ms per count
MapPressure16   equ $0464               ; MAP16 option, 105/256 kPa per count
; In the buffer for programs of the DRB tester, which nothing else uses; cleared at reset
WideLambda      equ $02F8               ; 2 bytes, lambda x 32768, so the first byte alone is lambda x 128. 0 = no signal
WideO2          equ $02FA               ; PIN = 7: what the original gets instead of the reading
WideRaw         equ $02FB               ; the reading, 5/255 V
LeanTime        equ $02FC               ; 2 bytes, time too lean under boost, 0.512 ms per count; $FFFF = fuel cut
WideCuts        equ $02FE               ; fuel cuts since the ignition was switched on

; Narrowband sensor: 0.08 V lean, 0.82 V rich, in between 1 count of 5/255 V per lambda 0.001, 0.48 V at WIDE16TG
LEAN_O2         equ 4
RICH_O2         equ 42
SWITCH_O2       equ 25                  ; rich from here on, as in the original
NO_O2           equ 23                  ; 0.45 V, neither rich nor lean
OPEN_O2         equ 100                 ; 1.96 V, an open line under the test load

; ---------------------------------------------------------------- calibration
        org AT_BLOCK
        dc.b    "WIDE16",2
WIDE16SW:
        dc.b    CAL_SWITCH
WIDE16LO:
        dc.b    CAL_LOWEST              ; A/D value below which there is no signal
WIDE16HI:
        dc.b    CAL_HIGHEST             ; A/D value above which there is no signal
WIDE16NS:
        dc.b    CAL_NO_SIGNAL           ; no signal under boost: 1 = as too lean, 0 = as good
        dc.b    PIN                     ; for tools
WIDE16OF:
        dc.w    CAL_OFFSET              ; lambda x 32768 at 0 V
WIDE16SL:
        dc.w    CAL_SLOPE               ; lambda x 32768 per 256 A/D steps
WIDE16TG:
        dc.w    CAL_TARGET              ; lambda x 32768 + 784 at which the narrowband sensor would switch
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

; ---------------------------------------------------------------- the two rare cases of WideRead, A = reading
WideNoSignal:
        ldx     #$0000
        stx     >WideLambda
        ldab    >WIDE16NS
        ifeq    PIN-8
        brclr   <BitFlags65,#$10,WideOpenLoop
        bclr    <BitFlags65,#$10        ; as at $4993 in the original, without its delay
        ldaa    #$08
        staa    >FuelSystemStatus
        clr     >ClosedLoopTimer
        clr     >CellEventCounter
WideOpenLoop:
        ldaa    #OPEN_O2
        brset   <OutputBits2,#$01,WideSet
        endc
        ldaa    #NO_O2
WideSet:
        jmp     >WideGuard
WideOff:
        ifeq    PIN-8
        staa    <O2SensorVolts
        else
        staa    >WideO2
        endc
        ldx     #$0000
        stx     >WideLambda
        jmp     >LeanOver
END_BLOCK:

; ---------------------------------------------------------------- main loop
        org AT_CODE
WideFarOff:
        jmp     >WideOff
WideFarNone:
        jmp     >WideNoSignal
WideRead:
        ifeq    PIN-8
; Takes the place of "std BatteryVolts, cli" at the end of A2DAndStoreBatteryVolts_MM: A = battery, B = sensor
        staa    <BatteryVolts
        cli
        tba
        else
; Takes the place of "std LastTpsVolts, cli" at the end of A2DAndStoreTPS_and_CruiseVolts_MM
        std     >LastTpsVolts
        cli
        ldaa    >DownstreamO2Volts
        endc
        staa    >WideRaw
        tst     >WIDE16SW
        beq     WideFarOff
        cmpa    >WIDE16LO
        bcs     WideFarNone
        cmpa    >WIDE16HI
        bhi     WideFarNone
        ldy     >WIDE16SL
        jsr     >ScaleYbyA
        xgdy
        addd    >WIDE16OF
        std     >WideLambda
        xgdx                            ; X = lambda
        ldd     >WIDE16TG
        subd    >WideLambda
        bcs     WideLean
        cpd     #RICH_O2*32
        bcs     WideNotRich
        ldd     #RICH_O2*32
WideNotRich:
        cpd     #LEAN_O2*32
        bcc     WideVolts
WideLean:
        ldd     #LEAN_O2*32
WideVolts:
        asld
        asld
        asld                            ; A = voltage
        ifeq    PIN-8
; The original closes the loop only after a clearly rich or lean signal. At the right mixture it would wait forever, so before that there is
; nothing between rich and lean.
        brset   <BitFlags65,#$10,WideCompare
        cmpa    #SWITCH_O2
        ldaa    #RICH_O2
        bcc     WideCompare
        ldaa    #LEAN_O2
WideCompare:
        endc
        clrb
        cpx     >WIDE16LM
        bls     WideGuard
        incb
; A = voltage of a narrowband sensor, B not 0 = too lean for boost
WideGuard:
        ifeq    PIN-8
        staa    <O2SensorVolts
        else
        staa    >WideO2
        endc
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
LeanOver:
        ldx     #$0000
LeanStore:
        stx     >LeanTime
LeanKept:
        rts
END_CODE:
