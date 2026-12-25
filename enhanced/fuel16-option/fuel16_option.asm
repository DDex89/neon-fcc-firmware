; FCC 1995 Neon: fuel above 104.6 kPa as an option on top of the MAP16 option. Built by build_fuel16_option.py, which
; supplies the addresses of the code base (AT_..., TO_..., RET_...), the calibration (CAL_...) and the original names below.
;
; Up to 104.6 kPa nothing changes. Above it:
;   base pulse = (MapPressure16 - MAPMIN) x DFPART x (1/2 + VE of the top row of PRTTBL)       crank interrupt
;                x (1 + FUEL16VE(pressure, rpm)) x (1 + FUEL16PR(pressure - barometric))       prepared by the main loop
;   the full-throttle enrichment is used at any throttle, which also ends closed loop
;   the fuel is cut when the injectors come to their limit
; Barometric pressure: boost does not raise it, however long it lasts
; FUEL16SW = 0 switches all of this off.

BaroPressure          equ $33
BitFlags65            equ $65           ; bit 0: wide-open throttle
EngineRpm_HB          equ $7A           ; rpm / 32
Timer_BaroReadInterval equ $81
MapValue              equ $8B           ; min(MapPressure16, 255)
RPMRescaledfor3D      equ $97
InjectorPulsewidth_HB equ $9A           ; 4 us per count, without dead time
ThrottleEnrichment    equ $9E
BasePulsewidth        equ $A1
FuelPressureFactor    equ $0452
MapPressure16         equ $0464         ; MAP16 option, 105/256 kPa per count
BoostFuel             equ $0466         ; 2 bytes: factor above 104.6 kPa x 256, minus 256. 0 after a reset = no correction

; ---------------------------------------------------------------- calibration
        org AT_BLOCK
        dc.b    "FUEL16",1
FUEL16SW:
        dc.b    CAL_SWITCH
FUEL16DC:
        dc.w    CAL_DUTY                ; pulse x rpm/32 / 256 at the limit of the injectors
FUEL16DP:
        dc.w    CAL_DUTY_FROM           ; the limit counts above this pressure
; Injector: less pressure across it when the manifold is above the air outside. Columns 0, 26.25 ... 210 kPa of boost, x / 256.
FUEL16PR:
        dc.b    1,9,0
        CAL_PRESSURE
; Correction in x / 256, signed. Rows 104.6 kPa + n x 26.25 kPa, columns as PRTTBL. The header says 9 rows, so that a step of
; the row coordinate is 2 counts; 7 are present and enough for 262 kPa, CorrectionRow stops before the last one.
FUEL16VE:
        dc.b    9,17,1
        CAL_VE
; A manifold pressure above the stored barometric pressure counts as better air outside only below this speed, rpm / 32: a
; turbocharger that turns slowly makes no boost yet. $FF = at any speed, as the original
FUEL16BR:
        dc.b    CAL_BARO_RPM

; ---------------------------------------------------------------- crank interrupt
; Takes the place of max(MapValue - MAPMIN, 0) x DFPART. Returns it in D, at most $FFFF (131 ms: longer than any cycle above
; 900 rpm). X, A, B free, Y kept.
FuelProduct:
        tst     >FUEL16SW
        beq     FuelProductOriginal
        ldd     >MapPressure16
        subb    >MAPMIN
        sbca    #$00
        bcs     FuelProductZero
        bne     FuelProductHigh
        tba
        bra     FuelProductMultiply
FuelProductOriginal:
        ldaa    <MapValue
        suba    >MAPMIN
        bcc     FuelProductMultiply
FuelProductZero:
        clra
FuelProductMultiply:
        ldab    >DFPART
        mul
        rts
FuelProductHigh:                        ; 256 counts and more
        psha
        ldaa    >DFPART
        mul
        pshb
        psha
        tsx
        ldaa    $02,x
        ldab    >DFPART
        mul
        tsta
        bne     FuelProductLimit
        addb    $00,x
        bcs     FuelProductLimit
        tba
        ldab    $01,x
        bra     FuelProductEnd
FuelProductLimit:
        ldd     #$FFFF
FuelProductEnd:
        ins
        ins
        ins
        rts

; D = base pulse with the volumetric efficiency. Stores it, with the correction of the main loop above 104.6 kPa.
; Returns ThrottleEnrichment in A as the replaced code does.
FuelCorrect:
        tst     >MapPressure16
        beq     FuelCorrectStore
        tst     >FUEL16SW
        beq     FuelCorrectStore
        xgdy
        ldd     >BoostFuel
        adda    #$01
        jsr     >ScaleYbyD
FuelCorrectStore:
        std     <BasePulsewidth
        ldaa    <ThrottleEnrichment
        rts

; ---------------------------------------------------------------- main loop
; Takes the place of "staa FuelPressureFactor" and prepares BoostFuel.
FuelPrepare:
        staa    >FuelPressureFactor
        tst     >FUEL16SW
        beq     FuelNeutral
        ldd     >MapPressure16
        tsta
        bne     FuelAbove
FuelNeutral:
        clra
        clrb
        bra     FuelPublish
FuelAbove:
        pshb
        psha                            ; one value for both tables, the interrupt may change the variable
        subb    <BaroPressure
        sbca    #$00
        lsrd                            ; boost in steps of 2 counts; barometric pressure is never above 255
        tsta
        beq     FuelBoostInRange
        ldab    #$FF
FuelBoostInRange:
        clra
        ldx     #FUEL16PR
        jsr     >Lookup3D
        pulx                            ; the pressure
        psha
        xgdx
        subd    #$00FF
        lsrd                            ; row coordinate: 2 counts per step
        tsta
        bne     FuelRowLast
        cmpb    #$BF
        bls     FuelRowInRange
FuelRowLast:
        ldab    #$BF                    ; just below the seventh row
FuelRowInRange:
        tba
        ldab    <RPMRescaledfor3D
        ldx     #FUEL16VE
        jsr     >Lookup3D
        tab
        ldaa    #$01
        tstb
        bpl     FuelCombine
        clra
FuelCombine:                            ; (256 + correction) x (256 + injector) / 256
        xgdy
        pulb
        ldaa    #$01
        jsr     >ScaleYbyD
        deca
FuelPublish:
        std     >BoostFuel
        rts

; Takes the place of "brclr BitFlags65,#$01": enrichment for full throttle or for part throttle, whose table waits for some
; time below a certain speed and lets closed loop run on. Not above 104.6 kPa. B = part-throttle enrichment, kept.
EnrichSelect:
        tst     >MapPressure16
        beq     EnrichOriginal
        tst     >FUEL16SW
        bne     EnrichFull
EnrichOriginal:
        brset   <BitFlags65,#$01,EnrichFull
        jmp     >RET_PART
EnrichFull:
        jmp     >RET_FULL

; Before the overboost test of the MAP16 option, fuel on and fuel cut. The pulse is calculated during a cut as well, so the
; fuel stays off until pressure or speed are lower. Not below FUEL16DP, a pressure that weather alone cannot reach: at 6000 rpm
; the injectors of the original are near the limit without any boost.
DutyFuelOn:
        bsr     DutyBelowLimit
        bcs     DutyOnNext
        jmp     >RET_ON_CUT
DutyOnNext:
        jmp     >OverboostOn
DutyFuelOff:
        bsr     DutyBelowLimit
        bcs     DutyOffNext
        jmp     >RET_OFF_CUT
DutyOffNext:
        jmp     >OverboostOff
; Carry set = injectors below the limit, or no boost
DutyBelowLimit:
        tst     >FUEL16SW
        beq     DutyBelow
        ldd     >MapPressure16
        cpd     >FUEL16DP
        bls     DutyBelow
        pshy
        ldy     <InjectorPulsewidth_HB
        ldaa    <EngineRpm_HB
        jsr     >ScaleYbyA
        cpy     >FUEL16DC
        puly
        rts
DutyBelow:
        sec
        rts

; Barometric pressure while running, manifold pressure above it: takes the place of "ldaa Timer_BaroReadInterval, cmpa
; MinTimerBaroRead_A" in front of a branch on carry. The original goes up one count per pass, for it that can only be a lower
; road. B = stored value, kept.
BaroHigher:
        tst     >FUEL16SW
        beq     BaroHigherOriginal
        ldaa    >FUEL16BR
        inca
        beq     BaroHigherOriginal
        tst     >MapPressure16          ; above 104.6 kPa: boost, no doubt
        bne     BaroKeep
        ldaa    <EngineRpm_HB
        cmpa    >FUEL16BR
        bcs     BaroHigherOriginal
BaroKeep:
        jmp     >RET_BARO_KEEP
BaroHigherOriginal:
        ldaa    <Timer_BaroReadInterval
        cmpa    >BARO_UP_TIME
        jmp     >RET_BARO_HIGHER
END_OPTION:
