; Replacement for the original 11-byte routine at $E8DF-$E8E9.
; Original entry kept; both existing BARO BSRs retargeted to $E8E2.
ConvertMAPVoltsToValue:
        jmp     >EnhancedMapLive
EnhancedMapBaroEntry:
        jmp     >EnhancedMapBaro
        dcb.b   4,$FF
LE8E9:
        rts
