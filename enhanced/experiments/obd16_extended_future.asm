; FUTURE EXPERIMENT — extended OBD-II diagnostics for 3-bar MAP and beyond.
; Archived experimental source from 4207ff773d7398c40beeb7fd26b8b0de8c589e31.
; NOT included in main build, NOT assembled/validated, NOT for flashing.
; Alternative to code/obd16.asm, not an additional include (duplicate symbols).
; Requires separate profile, validator/dispatcher hooks, PID bitmap changes,
; ROM placement and response-length verification. See ../TODO.md.
; Keep standard PID 0B truthful; no divided-by-two scaling on standard PIDs.

; Standard SAE J1979 Mode 01 extension for B4CC cumulative bench build.
; No new RAM. Original ISO transport and checksum generator remain unchanged.
; Return X=handler (Z=1 if unsupported), used by validation and dispatch.
EnhancedObdLookup:
        ldab    >IsoReqPid
        cmpb    #$15
        bhi     EnhancedObdExtended
        aslb
        ldx     #$1AEA
        abx
        ldx     $00,x
        rts
EnhancedObdExtended:
        cmpb    #$20
        beq     EnhancedObdSelect20
        cmpb    #$33
        beq     EnhancedObdSelect33
        cmpb    #$40
        beq     EnhancedObdSelect40
        cmpb    #$60
        beq     EnhancedObdSelect40
        cmpb    #$80
        beq     EnhancedObdSelect80
        cmpb    #$87
        beq     EnhancedObdSelect87
        ldx     #$0000
        rts
EnhancedObdSelect20:
        ldx     #EnhancedObdSupported20
        rts
EnhancedObdSelect33:
        ldx     #EnhancedObdBaro
        rts
EnhancedObdSelect40:
        ldx     #EnhancedObdSupported40
        rts
EnhancedObdSelect80:
        ldx     #EnhancedObdSupported80
        rts
EnhancedObdSelect87:
        ldx     #EnhancedObdMap87
        rts

; 20: PID 33 (bit 13) and next page; 40/60: next page only.
EnhancedObdSupported20:
        ldd     #$0000
        std     >IsoRespData1
        ldd     #$2001
        bra     EnhancedObdBitmapTail
EnhancedObdSupported40:
        ldd     #$0000
        std     >IsoRespData1
        ldd     #$0001
        bra     EnhancedObdBitmapTail
EnhancedObdSupported80:
        ldd     #$0200
        std     >IsoRespData1
        ldd     #$0000
EnhancedObdBitmapTail:
        std     >IsoRespData3
        ldx     #$0497
        jmp     >IsoFinishResponse

; 0B: standard 1 kPa per byte, never wrap above 255 kPa.
EnhancedObdMap0B:
        ldy     >MapPressure16
        ldaa    #$69
        jsr     >ScaleYbyA
        xgdy
        tsta
        beq     EnhancedObdMapByte
        ldab    #$FF
EnhancedObdMapByte:
        tba
        bra     EnhancedObdByteResponse

; 33: standard atmospheric pressure; may be the ECU fallback estimate.
EnhancedObdBaro:
        ldaa    <BaroPressure
        ldab    #$69
        mul
        adca    #$00
EnhancedObdByteResponse:
        staa    >IsoRespData1
        ldx     #$0494
        jmp     >IsoFinishResponse

; 87: support sensor A only. 5 payload bytes, A=01, B:C=MAP*32,
; D:E=0 (unsupported B). Nominal scale 105/256 kPa per pressure count.
; Encode round(105*p/8) = 13*p + floor((p+4)/8).
; Transient16 limits p to <=2047; all intermediates fit unsigned 16-bit.
EnhancedObdMap87:
        ldd     >MapPressure16
        pshb
        psha
        tsx
        asld
        addd    $00,x
        asld
        asld
        addd    $00,x
        xgdy
        ldd     $00,x
        addd    #$0004
        lsrd
        lsrd
        lsrd
        pshy
        tsx
        addd    $00,x
        ins
        ins
        ins
        ins
        std     >IsoRespData2
        ldaa    #$01
        staa    >IsoRespData1
        ldd     #$0000
        std     >IsoRespData4
        ldx     #$0498
        jmp     >IsoFinishResponse
EnhancedObdEnd:
