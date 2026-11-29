; FCC Enhanced stage 5: enrichment and fuel pressure compensation (bench only).
; B4CC, after Pressure16. Legacy paths retained below MAP count 256.
; WOT enrichment uses the extended table independently of the throttle flag.
EnhancedWotSelect:
        pshb
        ldd     >MapPressure16
        tsta
        bne     EnhancedWotBoost
        pulb
        brset   <BitFlags65,#$01,EnhancedWotLegacy
        jmp     >PTESaveFractionToThrottleFactor
EnhancedWotLegacy:
        jmp     >EnhancedWotStock
EnhancedWotBoost:
        ins
        jsr     >EnhancedEnrichmentAxis
        ldab    <RPMRescaledfor3D
        ldx     #EnhancedBoostWotTable
        jsr     >Lookup3DTableRoutine_2
        jmp     >EnhancedWotPostLookup

; D = extended absolute pressure (caller has verified >255).
; A = normalized row; X/B scratch. No division by zero.
EnhancedEnrichmentAxis:
        cpd     >MapPressureMax
        bcc     EnhancedEnrichmentAxisFull
        subd    #$00FF
        pshb
        psha
        ldd     >MapPressureMax
        subd    #$00FF
        xgdx
        pula
        pulb
        fdiv
        xgdx
        rts
EnhancedEnrichmentAxisFull:
        ldaa    #$FF
        rts

; Replaces MAPFAC lookup call only. A/X = original vacuum lookup args.
; Compute both values before publishing the pair with IRQs masked.
; 0 = legacy Q8; 1..255 = extended Q8 factor 256..510.
EnhancedMapfacUpdate:
        jsr     >Lookup4ByteTable
        psha
        ldd     >MapPressure16
        cpd     #$00FF
        bls     EnhancedMapfacLegacy
        jsr     >EnhancedEnrichmentAxis
        ldx     #EnhancedBoostMapfacCurve
        jsr     >Lookup4ByteTable
        inca
        tab
        bra     EnhancedMapfacPublish
EnhancedMapfacLegacy:
        clrb
EnhancedMapfacPublish:
        pula
        sei
        staa    >FuelPressureFactor
        stab    >BoostFuelPressureMode
        cli
        rts

; Replaces both ScaleYbyA calls immediately following FuelPressureFactor load.
; A=legacy factor, Y=pulse width. Return Y=scaled pulse width, X preserved.
EnhancedMapfacScale:
        tst     >BoostFuelPressureMode
        beq     EnhancedMapfacScaleLegacy
        ldab    >BoostFuelPressureMode
        decb
        ldaa    #$01
        pshx
        jsr     >ScaleYbyD_resultD
        xgdy
        pulx
        rts
EnhancedMapfacScaleLegacy:
        jmp     >ScaleYbyA

; Reset clears RAM only through $02FF in the original ECU.
; Initialize the new pressure mode before any injection consumer can run.
EnhancedEnrichmentReset:
        jsr     >EnhancedBaroInit
        clr     >BoostFuelPressureMode
        rts

        include "enhanced_enrichment_cal.inc"
EnhancedEnrichmentEnd:
