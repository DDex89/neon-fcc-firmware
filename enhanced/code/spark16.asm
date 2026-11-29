; FCC Enhanced Spark16 stage 3 (B4CC), bench only.
; Three original main spark-map call sites use this dispatcher.
; A/B/X initially contain the original row/column/table.
; Below the boost boundary restore the exact original arguments.
; Above it use one signed MAP16 x RPM table for WOT, part throttle and idle.
; All stock correction/retard code after the call is left unchanged.

EnhancedSparkLookup:
        psha
        pshb
        ldd     >MapPressure16
        cpd     #$00FF
        bls     EnhancedSparkStock
        ins
        ins
        cpd     >MapPressureMax
        bcc     EnhancedSparkAxisFull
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
        bra     EnhancedSparkBoost
EnhancedSparkAxisFull:
        ldaa    #$FF
EnhancedSparkBoost:
        ldab    <RPMRescaledfor3D
        ldx     #EnhancedBoostSparkTable
        jmp     >Lookup3DTableRoutine_2
EnhancedSparkStock:
        pulb
        pula
        jmp     >Lookup3DTableRoutine_2

        include "enhanced_boost_spark.inc"
EnhancedSparkEnd:
