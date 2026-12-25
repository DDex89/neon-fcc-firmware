; FCC 1995 Neon: extra fuel while the pressure rises above 104.6 kPa, as an option on top of SPARK16. Built by
; build_rise16_option.py, which supplies the addresses (AT_..., names of the original and of FUEL16) and the calibration (CAL_...).
;
; Up to 104.6 kPa nothing changes, the original has its own transient fuel there. It compares MAP with the filtered MAP
; MapPrevious; both end at 104.6 kPa, so above it the difference and the extra fuel run out while the pressure still rises.
; Above it, once per pass of the main loop:
;   lag = pressure - filtered pressure; the filter starts with MapPrevious
;   filtered pressure += lag x RISE16TC(coolant temperature)
;   ahead = (lag - RISE16MN) x RISE16GN(coolant temperature), so that a trembling pressure adds nothing
;   the fuel is calculated for a pressure that is higher by ahead: FUEL16 factor x (1 + ahead / (pressure - MAPMIN)),
;   at most x (1 + RISE16MX / 256), and never so much that the injectors come to the limit FUEL16DC
; The fuel cut at that limit looks at the pulse without the addition, so the addition cannot cause it.
; Falling pressure: the filter follows, the fuel stays as it is. RISE16SW = 0 switches the extra fuel off.

EngineRpm_HB          equ $7A           ; rpm / 32
MapPrevious           equ $83           ; filtered MAP of the original x 256
CoolantTemp           equ $90
InjectorPulsewidth_HB equ $9A           ; 4 us per count
MapPressure16         equ $0464         ; MAP16 option, 105/256 kPa per count
RiseFilter            equ $01BE         ; 2 bytes: filtered pressure x 64. IdleRpmDelta of the original, which nobody reads
RiseShare             equ $01EE         ; addition in use, x / 256. Not used by the original

; ---------------------------------------------------------------- calibration
        org AT_BLOCK
        dc.b    "RISE16",1
RISE16SW:
        dc.b    CAL_SWITCH
RISE16MX:
        dc.b    CAL_LARGEST             ; largest addition, x / 256
RISE16MN:
        dc.w    CAL_SMALLEST            ; lag that does not count, 105/256 kPa / 64
; Both over coolant temperature: -128, -96, ... 128 degrees C
RISE16TC:                               ; share of the lag that the filter takes up per pass, x / 256
        dc.b    1,9,0
        CAL_WEIGHT
RISE16GN:                               ; how far ahead, x / 64
        dc.b    1,9,0
        CAL_GAIN

; ---------------------------------------------------------------- main loop
; Filter down by its share of D, the distance x 64
RiseDown:
        bsr     RiseStep
        pshy
        ldd     >RiseFilter
        tsx
        subd    $00,x
        std     >RiseFilter
        puly
        rts

; D = distance x 64. Returns in Y the step of the filter
RiseStep:
        pshb
        psha
        ldx     #RISE16TC
        bsr     RiseLookup
        puly
        jmp     >ScaleYbyA
; X = row over coolant temperature. Returns the value in A
RiseLookup:
        clra
        ldab    <CoolantTemp
        jmp     >Lookup3D

; Pressure below its filtered value: the filter follows, no addition
RiseFalling:
        coma
        comb
        addd    #$0001
        bsr     RiseDown
        clr     >RiseShare
        pula
        pulb
RiseEnd:
        rts

; Takes the place of the last "jsr ScaleYbyD" in FuelPrepare: D x Y / 256 is the factor of FUEL16 x 256. Returns it in D with
; the addition. X, Y free as there.
RiseCombine:
        jsr     >ScaleYbyD
        tst     >RISE16SW
        beq     RiseEnd
        pshb
        psha                            ; factor of FUEL16
        ldd     >MapPressure16          ; at most 1023 counts
        asld
        asld
        asld
        asld
        asld
        asld
        subd    >RiseFilter
        bcs     RiseFalling
        pshb
        psha                            ; lag x 64
        bsr     RiseStep
        xgdy
        addd    >RiseFilter
        std     >RiseFilter
        ldx     #RISE16GN
        bsr     RiseLookup
        puly
        xgdy                            ; D = lag x 64, the gain waits in YH
        subd    >RISE16MN
        bcc     RiseLag
        clra
        clrb
RiseLag:
        xgdy
        jsr     >ScaleYbyA              ; ahead x 16
        ldd     >MapPressure16
        subb    >MAPMIN
        sbca    #$00
        asld
        asld
        asld
        asld
        xgdx
        xgdy
        fdiv                            ; X = ahead / (pressure - MAPMIN), $FFFF if that is 1 or more
        xgdx
        cmpa    >RISE16MX
        bls     RiseInRange
        ldaa    >RISE16MX
RiseInRange:
; Injectors: the pulse of now without its addition is pulse / (1 + share). What is left up to the limit, less 6 % because the
; pressure goes on rising, is the most that may be added.
        psha
        ldy     <InjectorPulsewidth_HB
        ldaa    <EngineRpm_HB
        jsr     >ScaleYbyA              ; as FUEL16 compares it with FUEL16DC
        pshy
        ldd     >FUEL16DC
        lsrd
        tsx
        subd    $00,x
        bcc     RiseReserve             ; not even half of the limit in use
        ldy     >FUEL16DC
        ldaa    #$01
        ldab    >RiseShare
        jsr     >ScaleYbyD
        lsrd
        lsrd
        pulx
        fdiv                            ; X = limit x (1 + share) / duty in 1/16384, $FFFF from 4 on
        xgdx
        lsrd
        lsrd
        lsrd
        lsrd
        lsrd
        lsrd
        subd    #$0110
        bcs     RiseNoRoom
        tsta
        bne     RiseRoom
        tsx
        cmpb    $00,x
        bcc     RiseRoom
        ins
        bra     RiseShareKnown
RiseNoRoom:
        clrb
        ins
        bra     RiseShareKnown
RiseReserve:
        puly
RiseRoom:
        pulb
RiseShareKnown:
        stab    >RiseShare
        ldaa    #$01
        puly
        jmp     >ScaleYbyD

; Up to 104.6 kPa, takes the place of "clra, clrb, bra FuelPublish" at FuelNeutral: the filter of the original, no correction
RiseNeutral:
        ldd     <MapPrevious
        lsrd
        lsrd
        std     >RiseFilter
        clra
        clrb
        stab    >RiseShare
        jmp     >FuelPublish

; Takes the place of "cpy FUEL16DC" in DutyBelowLimit, Y = pulse x rpm / 32 / 256: carry set = below the limit. The limit grows
; with the addition, so the decision is that of the pulse without it. X kept.
RiseDuty:
        ldab    >RiseShare
        bne     RiseDutyMore
        cpy     >FUEL16DC
        rts
RiseDutyMore:
        pshx
        pshy
        ldy     >FUEL16DC
        ldaa    #$01
        jsr     >ScaleYbyD
        xgdx
        puly
        pshx
        tsx
        cpy     $00,x
        pulx
        pulx
        rts
END_OPTION:
