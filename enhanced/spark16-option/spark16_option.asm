; FCC 1995 Neon: spark above 104.6 kPa as an option on top of FUEL16. Built by build_spark16_option.py, which supplies the
; addresses of the code base (AT_..., RET_...), the calibration (CAL_...) and the original names below.
;
; Up to 104.6 kPa nothing changes. Above it:
;   advance = the smaller of the map of the original and its full-throttle map, both at their top row
;             + SPARK16AD(pressure, rpm) + the corrections of the original                                    main loop
;             - knock retard, with a limit and a threshold of its own                          crank interrupt, main loop
;   no idle spark control, whatever the throttle signal says
;   a knock sensor without a signal costs a fixed retard
;   the coils fire at the calculated angle                                                        crank interrupt
; Advance is a signed byte in half degrees before top dead center. SPARK16SW = 0 switches all of this off.

BitFlags65            equ $65           ; bit 0: wide-open throttle, bit 7: throttle open
BitFlags71            equ $71           ; bit 7: engine not running
KnockVolts            equ $8E
RPMRescaledfor3D      equ $97
Temp0                 equ $F4           ; coolant and intake air correction, signed
MaxAdvanceLookup      equ $0195         ; full-throttle map WOTMRP
MapPressure16         equ $0464         ; MAP16 option, 105/256 kPa per count

; ---------------------------------------------------------------- calibration
        org AT_BLOCK
        dc.b    "SPARK16",1
SPARK16SW:
        dc.b    CAL_SWITCH
SPARK16KL:
        dc.b    CAL_KNOCK_LIMIT         ; largest knock retard, half degrees
SPARK16KM:
        dc.b    CAL_SENSOR_MIN          ; a knock signal below this is none
SPARK16KF:
        dc.b    CAL_SENSOR_RETARD       ; retard without a signal, half degrees
; Knock threshold over the average signal, A/D steps. Columns as WOTMRP.
SPARK16KD:
        dc.b    1,17,0
        CAL_THRESHOLD
; Change of the advance in half degrees, signed. Rows 104.6 kPa + n x 26.25 kPa, columns as WOTMRP. The header says 9 rows, so
; that a step of the row coordinate is 2 counts; 7 are present and enough for 262 kPa, BoostRow stops before the last one.
SPARK16AD:
        dc.b    9,17,1
        CAL_ADVANCE

; ---------------------------------------------------------------- main loop
; Takes the place of "adda Temp0" with its limits: A = advance of the map. Returns the sum, limited to a signed byte.
SparkSum:
        ldx     >MapPressure16          ; read once: the interrupt that stores it may come in between
        cpx     #$0100
        bcs     SparkCorrections
        tst     >SPARK16SW
        beq     SparkCorrections
        cmpa    >MaxAdvanceLookup
        ble     SparkBase
        ldaa    >MaxAdvanceLookup
SparkBase:
        psha
        xgdx
        subd    #$00FF
        lsrd
        tsta
        bne     BoostRowLast
        cmpb    #$BF
        bls     BoostRow
BoostRowLast:
        ldab    #$BF
BoostRow:
        tba
        ldab    <RPMRescaledfor3D
        ldx     #SPARK16AD
        jsr     >Lookup3D
        ldab    <KnockVolts
        cmpb    >SPARK16KM
        bcc     SparkSensor
        suba    >SPARK16KF
        bvc     SparkSensor
        ldaa    #$80
SparkSensor:
        tsx
        adda    $00,x
        ins
        bsr     SparkLimit
SparkCorrections:
        adda    <Temp0
; A = sum of two signed bytes, V = overflow
SparkLimit:
        bvc     SparkInRange
        tsta
        bpl     SparkLow
        ldaa    #$7F
        rts
SparkLow:
        ldaa    #$80
SparkInRange:
        rts

; Z clear when the pressure is above the range of the original and the option is on. A, B, X, Y kept.
AboveOriginal:
        tst     >MapPressure16
        beq     AboveOriginalEnd
        tst     >SPARK16SW
AboveOriginalEnd:
        rts

; Takes the place of "brclr BitFlags65,#$80": open throttle or idle. Boost with a closed throttle can only be a throttle
; signal that is wrong, and the idle path would then control the spark by the idle speed.
SparkPath:
        brset   <BitFlags65,#$80,SparkPathOpen
        bsr     AboveOriginal
        bne     SparkPathOpen
        jmp     >RET_IDLE
SparkPathOpen:
        jmp     >RET_OPEN

; Knock threshold over the average: takes the place of the lookup of DLTKNK
KnockThreshold:
        bsr     AboveOriginal
        beq     KnockOriginal
        clra
        ldab    <RPMRescaledfor3D
        ldx     #SPARK16KD
        jmp     >Lookup3D

; ---------------------------------------------------------------- main loop and crank interrupt
; Largest knock retard: takes the place of the lookups of RETMAX and MAXRTD over MAP
KnockLimit:
        bsr     AboveOriginal
        beq     KnockOriginal
        ldaa    >SPARK16KL
        rts
KnockOriginal:
        jmp     >Lookup4Byte

; ---------------------------------------------------------------- crank interrupt
; Takes the place of "ldaa BitFlags71, oraa BitFlags65": bit 7 set = no idle spark control
ScatterFlags:
        tst     >MapPressure16
        beq     ScatterOriginal
        tst     >SPARK16SW
        beq     ScatterOriginal
        ldaa    #$80
        rts
ScatterOriginal:
        ldaa    <BitFlags71
        oraa    <BitFlags65
        rts

; Spark time at the crank edges 49 and 29 degrees before top dead center: takes the place of "xgdy, jsr ScaleYbyA". A = share of
; 160 crank degrees until the spark in 1/256, Y = time for 160 degrees. The original exchanges the two and so uses the high byte
; of the time only: up to 12 % too short, the spark comes earlier than calculated, the more the later it is (finding 18).
SparkTime:
        tst     >MapPressure16
        beq     SparkTimeOriginal
        tst     >SPARK16SW
        bne     SparkTimeExact
SparkTimeOriginal:
        xgdy
SparkTimeExact:
        jmp     >ScaleYbyA

; At both edges the original fires the coil at once if less than 64 us are left to the spark that was set before, or to the one just
; set: too early by that much. Under boost the output compare is left alone, it fires in time by itself. D = counts of 2 us that are
; left, not negative. Both take the place of "cpd #$20" in front of a branch on carry; carry set = fire.
SparkNear:
        cpd     #$0020
        bcc     SparkNearEnd
        tst     >MapPressure16
        beq     SparkNearFire
        tst     >SPARK16SW
        beq     SparkNearFire
        pula                            ; go on behind the forced spark, 20 bytes after the call
        pulb
        addd    #20
        pshb
        psha
        rts
SparkNearFire:
        sec
SparkNearEnd:
        rts
SparkAhead:
        cpd     #$0020
        bcc     SparkNearEnd
        tst     >MapPressure16
        beq     SparkNearFire
        tst     >SPARK16SW
        beq     SparkNearFire
        cpd     #$0002                  ; the timer may have passed it while it was written
        rts
END_OPTION:
