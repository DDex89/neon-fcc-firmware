; B4CC Transient16, bench only.
; Reuse MapPrevious ($0083..84) as unsigned Q11.5 pressure counts.
; Valid profile range <=2047 counts. No new RAM.
; The original sample is MapPressure16; never use clipped MapValue here.

EnhancedTransientTarget:
        ldd     >MapPressure16
EnhancedTransientToQ5:
        asld
        asld
        asld
        asld
        asld
        rts

; Initialize history after reset-only BARO setup (both reset paths converge).
EnhancedTransientReset:
        jsr     >EnhancedEnrichmentReset
        jsr     >EnhancedTransientTarget
        std     <MapPrevious
        rts

; Synthetic MAP delta when leaving idle, same calibration units as stock.
; Main-loop call; preserve B (throttle-state flags).
EnhancedTransientTipIn:
        pshb
        sei
        ldd     >MapPressure16
        subb    >OCTAE_FakeDeltaMapIncrease
        sbca    #$00
        bcc     EnhancedTransientTipInStore
        ldd     #$0006
EnhancedTransientTipInStore:
        jsr     >EnhancedTransientToQ5
        std     <MapPrevious
        cli
        pulb
        rts

; Main-loop delta: short critical section for coherent sample/history.
; A unchanged, B=abs(delta) capped at 255 (negative encoded as -B);
; C=1 for decrease. Preserve X and do not alter Y.
EnhancedTransientDeltaMain:
        sei
        jsr     >EnhancedTransientDelta
        cli
        rts
EnhancedTransientDelta:
        psha
        pshx
        ldd     <MapPrevious
        lsrd
        lsrd
        lsrd
        lsrd
        lsrd
        pshb
        psha
        tsx
        ldd     >MapPressure16
        subd    $00,x
        ins
        ins
        pulx
        bcs     EnhancedTransientNegative
        tsta
        beq     EnhancedTransientPositive
        ldab    #$FF
EnhancedTransientPositive:
        pula
        clc
        rts
EnhancedTransientNegative:
        coma
        comb
        addd    #$0001
        tsta
        beq     EnhancedTransientNegate
        ldab    #$FF
EnhancedTransientNegate:
        negb
        pula
        sec
        rts

; Main-loop stability monitor uses a coherent sample/history snapshot.
EnhancedTransientMagnitude:
        pshb
        jsr     >EnhancedTransientDeltaMain
        bcc     EnhancedTransientMagnitudeDone
        negb
EnhancedTransientMagnitudeDone:
        tba
        pulb
        rts

; Add decel hysteresis without byte wrap; preserve B.
EnhancedTransientHysteresis:
        adda    >DECHYS_DeltaMapHysteresisonTriggerLevels
        bcc     EnhancedTransientHysteresisDone
        ldaa    #$FF
EnhancedTransientHysteresisDone:
        rts

; Original update schedule: increasing MAP or WOT in crank interrupt;
; falling MAP in main loop every eighth pass (caller masks interrupts).
EnhancedTransientCrank:
        jsr     >EnhancedTransientTarget
        brset   <BitFlags65,#$01,EnhancedTransientFilter
        cpd     <MapPrevious
        bcc     EnhancedTransientFilter
        rts
EnhancedTransientMainFilter:
        jsr     >EnhancedTransientTarget
EnhancedTransientFilter:
        ; D=target Q5. Zero coefficient retains stock snap behavior.
        tst     >Factor_LeanoutOrEnrichTime_MAP
        beq     EnhancedTransientStore
        subd    <MapPrevious
        bcs     EnhancedTransientFilterDown
        xgdy
        ldaa    <Factor_LeanoutOrEnrichTime_MAP
        jsr     >ScaleYbyA
        xgdy
        addd    <MapPrevious
        bra     EnhancedTransientStore
EnhancedTransientFilterDown:
        coma
        comb
        addd    #$0001
        xgdy
        ldaa    <Factor_LeanoutOrEnrichTime_MAP
        jsr     >ScaleYbyA
        xgdy
        coma
        comb
        addd    #$0001
        addd    <MapPrevious
EnhancedTransientStore:
        std     <MapPrevious
        rts

EnhancedTransientEnd:
