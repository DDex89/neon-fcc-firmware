; FCC Enhanced MAP16 stage 1 (Motorola 68HC11, vasm).
; Included at the start of the stock end-of-code filler.
; Input A = unsigned ADC count. Output D from EnhancedMapConvert16 =
; unsigned pressure in nominal stock MAP counts (105/256 kPa/count).
; The original callers receive A = min(D,255). B/CCR are scratch.
; X/Y preserved. No global scratch, so BARO conversion can be interrupted.
; Bench only: legacy fuel/spark still saturate at 255.

EnhancedMapLive:
        jsr     >EnhancedMapConvert16
        std     >MapPressure16
        bra     EnhancedMapLegacy
EnhancedMapBaro:
        jsr     >EnhancedMapConvert16
EnhancedMapLegacy:
        tsta
        beq     EnhancedMapLegacyLow
        ldaa    #$FF
        rts
EnhancedMapLegacyLow:
        tba
        rts

; q = floor((ADC * slope_q8 + signed_offset_q8)/256)
; D = clamp(q,0,MapPressureMax).
; Calibration generator bounds slope <= $2000 and offset to +/- $100000
; so the signed 16-bit intermediate cannot overflow.
EnhancedMapConvert16:
        pshx
        psha                        ; original ADC
        ldab    >MapSlopeFrac
        mul                         ; D = ADC * low(slope)
        addd    >MapOffsetLow       ; low 16 bits of signed offset + product
        pshb                        ; fractional byte (discarded)
        psha                        ; middle byte
        ldaa    >MapOffsetHigh
        adca    #$00                ; signed high byte + carry
        psha                        ; high byte
        tsx                         ; 0=high, 1=middle, 2=fraction, 3=ADC
        ldaa    $03,x
        ldab    >MapSlopeInt
        mul                         ; ADC * high(slope)
        addd    $00,x               ; signed upper word of low product + offset
        bmi     EnhancedMapZero
        cpd     >MapPressureMax
        bls     EnhancedMapDone
        ldd     >MapPressureMax
        bra     EnhancedMapDone
EnhancedMapZero:
        clra
        clrb
EnhancedMapDone:
        ins
        ins
        ins
        ins
        pulx
        rts

; Generated calibration constants, adjacent to the code in ROM.
        include "enhanced_map_cal.inc"
EnhancedMapEnd:
