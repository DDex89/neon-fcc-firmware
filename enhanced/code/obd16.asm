; Main Enhanced: only stock Mode 01 PID 0B, true absolute kPa.
; 255 kPa limit, no additional PID pages or extended dispatch.
; No new RAM. Preserve stock ISO response transport/checksum.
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
        staa    >IsoRespData1
        ldx     #$0494
        jmp     >CODE1f17
EnhancedObdEnd:
