; FCC Enhanced MAP16 stage 2, B4CC, bench only.
; Replaces the base-PW section $8A95-$8AD2, returns at L8AD3.
; Keep shared MAPRescaledfor3D stock-compatible for ignition/idle.
; Separate boost VE map only when absolute MAP exceeds 255 legacy counts.
; No new RAM. Four stack scratch bytes, plus subroutine calls.

EnhancedFuelBase:
        ldaa    <MapValue
        ldx     #MAPHI_HiMAP3DInputModifierFromMAP
        jsr     >Lookup4ByteTable
        staa    <MAPRescaledfor3D
        ldd     >MapPressure16
        cpd     #$00FF
        bls     EnhancedFuelStockAxis
        cpd     >MapPressureMax
        bcc     EnhancedFuelAxisFull
        subd    #$00FF
        pshb
        psha
        ldd     >MapPressureMax
        subd    #$00FF
        xgdx
        pula
        pulb
        fdiv                        ; X = floor(65536 * delta / range)
        xgdx                        ; A = high byte of fraction
        bra     EnhancedFuelBoostAxis
EnhancedFuelAxisFull:
        ldaa    #$FF
EnhancedFuelBoostAxis:
        ldx     #EnhancedBoostFuelTable
        bra     EnhancedFuelLookup
EnhancedFuelStockAxis:
        ldaa    <MAPRescaledfor3D
        ldx     #PRTTBL_FuelFromRPMAndMAP
EnhancedFuelLookup:
        ldab    <RPMRescaledfor3D
        jsr     >Lookup3DTableRoutine_2

; T = max(P16-MAPMIN,0)*DFPART, a 24-bit unsigned product.
; OEM base = floor(T/2) + round(T*PRTTBL/256), NOT T/2*(1+PRTTBL/256).
; Preserve the original rounding by using ScaleYbyA for the low product word.
        psha                        ; table factor
        ldd     >MapPressure16
        subb    >MAPMIN_MinimumMAPForFuelCalculation
        sbca    #$00
        bcc     EnhancedFuelPositive
        clra
        clrb
EnhancedFuelPositive:
        psha                        ; pressure high
        tba                         ; pressure low
        ldab    >DFPART_DensityFactorPartThrottle
        mul
        pshb                        ; product low
        psha                        ; product middle
        tsx
        ldaa    $02,x               ; pressure high
        ldab    >DFPART_DensityFactorPartThrottle
        mul
        addb    $00,x
        adca    #$00                ; A:B = product high:middle
        cmpa    #$02
        bcc     EnhancedFuelSaturate ; T/2 alone exceeds 16 bits
        staa    $02,x               ; stack = middle, low, high, factor
        stab    $00,x
        ldd     $00,x
        lsrd
        tst     $02,x
        beq     EnhancedFuelHalfReady
        oraa    #$80                ; add 0x8000 for product high = 1
EnhancedFuelHalfReady:
        std     <Temp5
        ldy     $00,x
        ldaa    $03,x
        jsr     >ScaleYbyA
        xgdy
        addd    <Temp5
        bcs     EnhancedFuelSaturate
        tsx
        tst     $02,x
        beq     EnhancedFuelDone
        adda    $03,x               ; high product contributes 256*factor
        bcs     EnhancedFuelSaturate
        bra     EnhancedFuelDone
EnhancedFuelSaturate:
        ldd     #$FFFF
EnhancedFuelDone:
        ins
        ins
        ins
        ins
        jmp     >L8AD3

; Bench placeholder table, generated from stock last row or explicit JSON.
        include "enhanced_boost_table.inc"
EnhancedFuelEnd:
