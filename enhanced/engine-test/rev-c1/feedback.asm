; Alpha Rev C candidate only. Fixed addresses match published 5007033 SHA.
; Standalone VASM overlay. Do not assemble for a different ROM.
; All callers of feedback write wrappers are main-loop callers.
        org $DF00
FeedbackGuard:
        psha
        pshb
        brset   <$71,#$80,FeedbackRelease
        tst     >$0466
        beq     FeedbackInhibit
        brclr   <$58,#$A0,FeedbackBaro
        bra     FeedbackLatch
FeedbackBaro:
        ldd     >$0464
        subb    <$33
        sbca    #$00
        bcs     FeedbackVacuum
        cpd     #$0000
        bne     FeedbackLatch
        bra     FeedbackHeld
FeedbackVacuum:
        cpd     #$FFFC
        bls     FeedbackRelease
FeedbackHeld:
        ldaa    >$0466
        bmi     FeedbackInhibit
        bra     FeedbackAllow
FeedbackLatch:
        ldaa    #$81
        staa    >$0466
        bra     FeedbackInhibit
FeedbackRelease:
        ldaa    >$0466
        anda    #$01
        staa    >$0466
        bra     FeedbackAllow
FeedbackInhibit:
        pulb
        pula
        sec
        rts
FeedbackAllow:
        pulb
        pula
        clc
        rts
; BARO validity bit 0 unchanged; bit 7 is a feedback hold latch.
; Existing BARO readers use TST; reset writes 0 or 1. Main-loop writers
; only. Enter above BARO, release at BARO-4 counts (~1.64 kPa).

O2Entry:
        jsr     >FeedbackGuard
        bcs     O2ForceOpen
        clra
        ldab    <$8B
        jmp     >$48EA
O2ForceOpen:
        bclr    <$65,#$10
        ldaa    #$04
        staa    >$043B
        clr     >$00B8
        clr     >$00BC
        jmp     >$4972

AdaptiveEntry:
        jsr     >FeedbackGuard
        bcs     AdaptiveInhibit
        ldx     #$000D
        jmp     >$4CAC
AdaptiveInhibit:
        bset    <$66,#$04
        clr     >$00BA
        clr     >$00B8
        rts

; Recheck immediately before the actual adaptive-cell write. The stock
; caller reenabled IRQs before computing the new ordinate. Mask here
; through the write only, then resume the original readback path.
AdaptiveWrite:
        sei
        jsr     >FeedbackGuard
        bcs     AdaptiveWriteBlocked
        staa    $00,x
        cli
        jmp     >$4D30
AdaptiveWriteBlocked:
        bset    <$66,#$04
        clr     >$00B8
        cli
        jmp     >$4D30

; Recheck at O2 counter write, not just the earlier decision.
O2Write:
        sei
        jsr     >FeedbackGuard
        bcs     O2WriteBlocked
        staa    <$AF
        cli
        rts
O2WriteBlocked:
        clr     >$00AF
        bset    <$66,#$14
        cli
        rts

; Main-loop fuel modifier composition: retain the original WOT test
; when permitted; otherwise bypass both adaptive and O2 contributions.
FeedbackConsume:
        jsr     >FeedbackGuard
        bcs     FeedbackSkip
        brset   <$65,#$01,FeedbackStockWot
        jmp     >$77C8
FeedbackStockWot:
        jmp     >$77E0
FeedbackSkip:
        jmp     >$77EC

 ; Non-WOT PTE follows a monotonic floor at the existing boost row.
 ; Never reduce the stock PTE factor; preserve the WOT flag and original
 ; WOT dispatch. No assertion that this is a measured fuel calibration.
PteDispatch:
        brset   <$65,#$01,PteOriginal
        pshb
        ldd     >$0464
        tsta
        bne     PteBoost
        pulb
        tba
        jsr     >$B533
        jmp     >$743F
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
PteOriginal:
        pshb
        ldd     >$0464
        jmp     >$DC56
FeedbackEnd:
