; FCC Enhanced C4 - atmospheric parity layer. Overlay for the exact C4+DTC+sentinel+ISO-Y+O2 image.
;
; Rule of this layer: up to ATMMAX, more than any natural air pressure, the controller behaves like the
; original 5007033, whatever sensor measures it. Above ATMMAX normal injection stays blocked as before.
; Found and checked with the whole-controller simulator: atmospheric-parity.md.
;
; MAP counts: 105/256 kPa. ATMMAX = 272 counts = 111.6 kPa (record sea level 108.5, Dead Sea about 107).
; SEAMEND = 303 counts = 124.3 kPa: end of the taper from the original maps to the boost tables.
ATMMAX          equ $0110
SEAMEND         equ $012F

BaroPressure    equ $33
Bits58          equ $58
Bits65          equ $65
Bits67          equ $67
Bits71          equ $71
Bits74          equ $74
BaroTimer       equ $81
MapVolts        equ $82
MapValue        equ $8B
RpmHigh         equ $7A
TpsOverMin      equ $8A
LoopCounter     equ $B2
KnockThreshold  equ $CB
ObdMapRaw       equ $0219               ; now the A/D value; the original keeps MAP counts here
BaroReadMap     equ $017D
MapDelta        equ $01AB
MapState        equ $0466               ; bit 0 set at reset, bit 5 dirty, bit 6 fuel factors ready
MapPressure16   equ $0464

; ---------------------------------------------------------------- OBD: convert on demand
; The lower layers converted MAP to kPa in every TOC1 interrupt, about 115 us each time, for a value that is
; read once per scan tool request. TOC1 now stores the A/D value; the two readers convert it.
        org $FDDA
ObdMap0B:
        pshy
        ldaa    >ObdMapRaw
        jsr     >$B4E0                  ; D = MAP counts, 16 bit
        xgdy
        ldaa    #$69
        jsr     >$FACF                  ; Y = Y x A / 256: kPa
        xgdy
        tsta
        beq     ObdMapByte
        ldab    #$FF
ObdMapByte:
        stab    >$0493
        puly
        ldx     #$0494
        jmp     >$1F17
; Freeze frame: MAP counts in A, limited to 255, B kept.
ObdFreezeMap:
        pshb
        ldaa    >ObdMapRaw
        jsr     >$B4E0
        tsta
        beq     ObdFreezeByte
        ldab    #$FF
ObdFreezeByte:
        tba
        pulb
        rts
ObdEnd:

; ---------------------------------------------------------------- barometric pressure: the original routine
; Reading at a standstill with steady MAP, slow tracking while running. Only the two conversions go to the
; entry that leaves the live pressure alone. C2 to C4 trusted a cold start only: the engine started once
; after a battery disconnect, and any MAP above the key-on value stopped the injection.
        org $E85D
HandleBaro:
        brset   <Bits67,#$40,BaroRunning
        brset   <Bits71,#$80,BaroStopped
BaroRunning:
        ldaa    <RpmHigh
        ldx     #$CACB
        jsr     >$FA9D
        adda    <MapValue
        ldab    <BaroPressure
        bcs     BaroUp
        cba
        bls     BaroDown
BaroUp:
        ldaa    <BaroTimer
        cmpa    >$CAC9
        bcs     BaroCount
        incb
        bra     BaroStore
BaroDown:
        ldaa    <TpsOverMin
        cmpa    >$CAC8
        bcs     BaroRestart
        ldaa    <BaroTimer
        cmpa    >$CACA
        bcs     BaroCount
        decb
        bra     BaroStore
BaroStopped:
        brset   <Bits67,#$40,BaroRestart
        ldaa    <LoopCounter
        adda    <BaroTimer
        bcs     BaroSample
        cmpa    >$CAC6
        bcs     BaroExit
BaroSample:
        ldaa    <MapVolts
        psha
        bsr     BaroConvert
        staa    >BaroReadMap
        pula
        tab
        adda    >$CAC7
        bcs     BaroRead
        cmpa    >$045D
        bcs     BaroRead
        tba
        suba    >$CAC7
        bcs     BaroRead
        cmpa    >$045E
        bls     BaroRead
        bsr     BaroConvert
        tab
BaroStore:
        bsr     BaroSave
BaroRead:
        bset    <Bits67,#$40
BaroRestart:
        clr     >BaroTimer
BaroCount:
        ldab    <BaroTimer
        incb
        beq     BaroExit
        stab    <BaroTimer
BaroExit:
        rts
BaroEnd:
BaroSave        equ $E8D2
BaroConvert     equ $E8E2

; ---------------------------------------------------------------- crank: pressure domain of a new MAP value
        org $DED7
DirtyMap:
        stab    >MapDelta
CheckRegime:
        ldx     #MapState
        ldd     >MapPressure16
        cpd     #ATMMAX
        bls     DirtyDone
        bset    $00,x,#$20
        bclr    $00,x,#$40
DirtyDone:
        rts
DirtyEnd:

; ---------------------------------------------------------------- feedback guard, reset, part-throttle enrichment
        org $DF00
; Carry set: pressure above the atmospheric domain. A, B, X, Y kept.
FeedbackGuard:
        psha
        pshb
        ldd     #ATMMAX
        cpd     >MapPressure16
        pulb
        pula
        rts
PteDispatch:
        brset   <Bits65,#$01,PteOriginal
        pshb
        ldd     >MapPressure16
        cpd     #SEAMEND
        bhi     PteBoost
        pulb
        tba
        jsr     >$B533                  ; WotBlend
        jmp     >$743F
PteOriginal:
        pshb
        ldd     >MapPressure16
        cpd     #SEAMEND
        bhi     PteWotBoost
        jmp     >$DC59
PteBoost:
        jsr     >$DC73
        ldab    <$97
        ldx     #$DCCF
        jsr     >$B437
        pulb
        cba
        bcc     PteBoostDone
        tba
PteBoostDone:
        jmp     >$7416
PteWotBoost:
        jmp     >$DC64
FeedbackEnd:
        org $DFB3
; Called with B = retained BARO, like the original call of SaveBaroPressure in the reset routine.
ResetInit:
        jsr     >BaroSave
        ldaa    #$FF
        staa    <KnockThreshold         ; no knock before the main loop has a threshold
        ldaa    #$01
        staa    >MapState
        rts
; Live MAP. A reading at or above MAPHIG is an open or shorted signal line, not a pressure: use the highest value of the
; original, which then drives on with a rich mixture until its own diagnosis replaces MAP by the throttle position.
MapLive:
        cmpa    >$CEC7
        bcc     MapSensorHigh
        jmp     >$B4CD
MapSensorHigh:
        ldd     #$00FF
        std     >MapPressure16
        tba
        rts
ResetEnd:

; ---------------------------------------------------------------- knock lockout only outside the atmospheric domain
        org $FEB6
KnockPressureGate:
        jsr     >FeedbackGuard
        bcc     KnockPressureOriginal
        ldaa    <KnockThreshold
        cmpa    #$FF
        bne     KnockPressureOriginal
        jmp     >$70B6
KnockPressureOriginal:
        jmp     >$DC1C
KnockEnd:

; ---------------------------------------------------------------- injection command
        org $FF76
GuardCommand:
        jsr     >FeedbackGuard
        bcs     CommandBlocked
        psha
        ldaa    >MapState
        anda    #$60
        cmpa    #$40
        pula
        bne     CommandBlocked
        bset    <Bits74,#$04
        ldaa    #$04
        staa    >$0410
CommandBlocked:
        rts
GuardEnd:
