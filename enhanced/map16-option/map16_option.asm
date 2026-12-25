; FCC 1995 Neon: 16-bit MAP as an option on top of OEM Fast. Built by build_map16_option.py, which supplies the addresses
; of the code base (AT_..., RET_...), the calibration values (CAL_...) and the original addresses that are named here.
;
; Pressure unit: the original MAP count, 105/256 kPa. MapPressure16 holds it without the limit of 255 counts = 104.6 kPa.
; Fuel and spark still use the original byte MapValue = min(MapPressure16, 255); above MAP16CUT the fuel is cut.
;
; Rollback: MAP16SW = 0 returns to the arithmetic of the original at run time, "build_map16_option.py --revert" removes
; the option from an image and keeps the calibration, OEM Fast itself is not changed by this option.

BaroPressure    equ $33
MapVolts        equ $82                 ; A/D value taken 60 degrees before the new one
MapPressure16   equ $0464               ; 2 bytes that the original never uses, cleared at reset
ObdMapRaw       equ $0219               ; original: MAP counts; with this option the A/D value, converted by its two readers

; ---------------------------------------------------------------- calibration block, same address in all images
        org AT_BLOCK
        dc.b    "MAP16",1               ; signature and version of the block, for tools
MAP16SW:
        dc.b    CAL_SWITCH              ; 0 = arithmetic of the original, else sensor line below
MAP16SLP:
        dc.w    CAL_SLOPE               ; counts per A/D step x 256
MAP16OFS:
        dc.w    CAL_OFFSET              ; counts at 0 V x 256, plus 32768
MAP16MAX:
        dc.w    CAL_MAX                 ; highest pressure of the sensor
MAP16CUT:
        dc.w    CAL_CUT                 ; fuel cut above this absolute pressure
        dc.b    $FF

; ---------------------------------------------------------------- sensor line
; A = A/D value. Returns D = pressure = floor((A x slope + offset) / 256), limited to 0..MAP16MAX. X and Y kept.
; Runs in the crank interrupt, in the 2 ms interrupt and in the main loop: no RAM of its own.
SensorPressure:
        tst     >MAP16SW
        beq     OriginalPressure
        pshx
        psha
        ldab    >MAP16SLP
        mul                             ; A/D value x whole counts
        xgdx
        pula
        ldab    >MAP16SLP+1
        mul                             ; A/D value x 1/256 counts
        addd    >MAP16OFS
        tab                             ; the fraction is dropped; TAB, ABX and XGDX keep the carry
        abx
        xgdx
        adca    #$00
        subd    #$0080                  ; takes the 32768 of the offset back
        bmi     PressureZero
        cpd     >MAP16MAX
        bls     PressureDone
        ldd     >MAP16MAX
PressureDone:
        pulx
        rts
PressureZero:
        clra
        clrb
        pulx
        rts
; the original routine $E8DF, result as a word
OriginalPressure:
        ldab    #$F4
        mul
        addd    #$15DC
        bcc     OriginalInRange
        ldaa    #$FF
OriginalInRange:
        tab
        clra
        rts

; A/D value -> original count, limited to 255. Takes the place of $E8DF for the barometric pressure.
SensorCount:
        bsr     SensorPressure
        tsta
        bne     CountLimit
        tba
        rts
CountLimit:
        ldaa    #$FF
        rts

; ---------------------------------------------------------------- crank interrupt, new MAP value
; A = new A/D value. The mean with the value of 60 degrees earlier, as in the original.
LiveMap:
        psha
        adda    <MapVolts
        rora
        bsr     SensorPressure
        tsta
        bne     LiveAbove255
        std     >MapPressure16
        ins
        tba
        jmp     >RET_LIVE
; Above 104.6 kPa: boost, or a signal line without contact or shorted to 5 V. A reading at MAPHIG is no pressure. Then the
; value is 104.6 kPa, the highest one of the original, and the engine runs on until the diagnosis takes the substitute
; value. After a real reading above 104.6 kPa that one is held: a sensor at its end must not switch the fuel on again.
LiveAbove255:
        pshx
        pshb
        psha
        tsx
        ldaa    $04,x
        cmpa    >CAL_MAPHIG
        bcc     LiveNoPressure
        ldaa    <MapVolts
        cmpa    >CAL_MAPHIG
        bcc     LiveNoPressure
        pula
        pulb
        bra     LiveStoreHigh
LiveNoPressure:
        ins
        ins
        ldd     >MapPressure16
        tsta
        bne     LiveStoreHigh
        ldab    #$FF
LiveStoreHigh:
        std     >MapPressure16
        pulx
        ins
        ldaa    #$FF
        jmp     >RET_LIVE

; Substitute value from throttle and speed: A is the A/D value of the original sensor, whatever sensor is fitted.
SubstituteMap:
        bsr     OriginalPressure
        bra     StoreByte
; First value after a reset. The engine stands: nothing above 104.6 kPa is a pressure then.
ResetMap:
        bsr     SensorCount
        tab
        clra
StoreByte:
        std     >MapPressure16
        tba
        rts

; ---------------------------------------------------------------- OBD-II: converted when read
; PID $0B: A = kPa, limited to 255.
ObdMapKpa:
        ldaa    >ObdMapRaw
        jsr     >SensorPressure
        psha
        ldaa    #$69
        mul
        adca    #$00
        pulb
ObdMapLoop:
        tstb
        beq     ObdMapDone
        adda    #$69                    ; 105 kPa per 256 counts
        bcs     ObdMapLimit
        decb
        bra     ObdMapLoop
ObdMapLimit:
        ldaa    #$FF
ObdMapDone:
        rts
; Freeze frame: one byte in counts, B kept.
FreezeMap:
        pshb
        ldaa    >ObdMapRaw
        bsr     SensorCount
        pulb
        rts

; ---------------------------------------------------------------- fuel cut
; The original compares MapValue - BaroPressure with MPSHFT and MPSHFA. MapValue ends at 104.6 kPa, so that could never
; see boost. Same comparison with the full pressure, and before it the absolute limit MAP16CUT without delay.
OverboostFuelOn:
        ldd     >MapPressure16
        cpd     >MAP16CUT
        bhi     OverboostCut
        subb    <BaroPressure
        sbca    #$00
        bcs     OverboostBelow
        beq     OverboostGauge
        ldab    #$FF
OverboostGauge:
        tba
        jmp     >RET_ON_GAUGE
OverboostBelow:
        jmp     >RET_ON_BELOW
OverboostCut:
        jmp     >RET_ON_CUT
; fuel is cut: same test before it may come back
OverboostFuelOff:
        ldd     >MapPressure16
        cpd     >MAP16CUT
        bhi     OverboostStay
        subb    <BaroPressure
        sbca    #$00
        bcs     OverboostGone
        beq     OverboostGaugeOff
        ldab    #$FF
OverboostGaugeOff:
        tba
        jmp     >RET_OFF_GAUGE
OverboostGone:
        jmp     >RET_OFF_BELOW
OverboostStay:
        jmp     >RET_OFF_CUT
END_OPTION:
