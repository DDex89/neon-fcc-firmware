; ENGINE TEST PREPARATION — stock-scale baseline candidate, B4CC.
; Not connected to the main builder; not an engine release.
; Retains the exact OEM conversion instructions and return A/B/CCR.
; Only live conversion additionally mirrors the clipped pressure in MAP16.
; BARO must never overwrite MAP16. Use stock calibration and stock limits.
; No change to fuel, ignition, transient or diagnostic algorithms.
;
; Integration: existing map_entry.asm JMPs target these two labels.
; Reserve MapPressure16 ($0464-$0465) and assemble in the existing gap.
; Requires differential instruction tests and hardware validation before use.

EnhancedMapLive:
        jsr     >EnhancedStockMapConvert
        ; Capture CCR before any instruction that changes arithmetic flags.
        psha
        tpa
        psha
        pshb
        pshx
        tsx
        ; At TSX: X high, X low, B, saved CCR, saved A.
        ldab    $04,x
        clra
        std     >MapPressure16
        pulx
        pulb
        pula
        tap
        pula
        rts

EnhancedMapBaro:
EnhancedStockMapConvert:
        ldab    #$F4
        mul
        addd    #$15DC
        bcc     EnhancedStockMapDone
        ldaa    #$FF
EnhancedStockMapDone:
        rts
EnhancedMapEnd:
