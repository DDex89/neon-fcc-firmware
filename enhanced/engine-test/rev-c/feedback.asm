; Alpha Rev C candidate only. Fixed addresses match published 5007033 SHA.
; Standalone VASM overlay. Do not assemble for a different ROM.
; All callers of feedback write wrappers are main-loop callers.
        org $DF00
FeedbackGuard:
        psha
        pshb
        brset   <$71,#$80,FeedbackAllow
        brclr   <$58,#$A0,FeedbackBaro
        bra     FeedbackInhibit
FeedbackBaro:
        tst     >$0466
        beq     FeedbackInhibit
        ldd     >$0464
        subb    <$33
        sbca    #$00
        bcs     FeedbackAllow
        cpd     #$0000
        beq     FeedbackAllow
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

FeedbackEnd:
