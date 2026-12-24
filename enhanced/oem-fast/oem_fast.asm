; FCC "OEM Fast": the arithmetic of the original, same results in less time.
;
; Second layer on top of the OEM Bugfix (or of Enhanced C4). One source for all 17 images on the four code bases;
; the builder puts the addresses of the base in front (AT_...) and checks the original bytes. No calibration byte
; changes. What is faster, by how much, and how the equality was proven: README.md.
;
; Registers: a routine may leave other values than the original only in registers that no caller reads afterwards
; (tools/liveness.py, all code bases).

T       equ     $FA                     ; scratch bytes of the crank interrupt, free at these places
MASK    equ     $FB

; ---------------------------------------------------------------- 1. curve with slope: count, (x, y, slope 16 bit) ...
; In: A = x, X = curve. Out: A = B = y, N and Z of the result. The old loop counted in Y and always did two
; multiplications; most slopes are below 1, their high byte is 0 or $FF and needs none.
        org     AT_LOOKUP4
        jmp     >FastLookup4

; the general case of ScaleYbyD: multiplier below 1.0 or from 2.0 up. Unchanged code of the original, moved here.
        org     AT_LOOKUP4+3
ScaleGeneral:
        psha
        pshy
        tba
        jsr     >AT_SCALE_Y_BY_A
        pshy
        tsx
        ldaa    4,x
        ldab    3,x
        mul
        addd    0,x
        bcs     SG_max
        std     0,x
        ldaa    4,x
        ldab    2,x
        mul
        tsta
        bne     SG_max
        addb    0,x
        bcs     SG_max
        tba
        ldab    1,x
        bra     SG_end
SG_max: ldd     #$FFFF
SG_end: pulx
        pulx
        ins
        rts
END_LOOKUP4:

; ---------------------------------------------------------------- 2. D = Y x D / 256, at most $FFFF
; The multiplier is nearly always 1.0 to 1.996 (A = 1), very often exactly 1.0.
        org     AT_SCALE_Y_BY_D
        cmpa    #$01
        bne     SD_other
        tstb
        beq     SD_one
        pshy
        pshb
        tsx                             ; 0 = fraction, 1 = Y high, 2 = Y low
        ldaa    2,x
        mul
        adca    #$00                    ; Y low x fraction, rounded
        ldab    0,x
        staa    0,x
        ldaa    1,x
        mul
        addb    0,x
        adca    #$00
        addd    1,x                     ; + Y x 1
        bcs     SD_max
SD_end: ins
        pulx
        rts
SD_max: ldd     #$FFFF
        bra     SD_end
SD_one: xgdy
        rts
SD_other:
        jmp     >ScaleGeneral
END_SCALE_Y_BY_D:

; ---------------------------------------------------------------- 3. maps with interpolation in two directions
; In: X = map (rows, columns, sign, cells), A = row coordinate, B = column coordinate. Out: A = value,
; B = value of the upper row alone (one caller uses it, see findings).
; The three interpolations were calls through a pointer, now they stand in line. Equal neighbours need no multiplication.
; Frame on the stack: 0 = column index, later value of the upper row; 1 = column fraction; 2 = row fraction.

; rest of the way after the cell address is known; \1 = branch if "first minus second" is zero or negative
INTERP  macro                           ; \1 branch, \2 label prefix
        ldaa    3,x
        suba    4,x
        \1      \2_n1
        ldab    1,y
        mul
        adca    #$00
        nega
\2_1:   adda    3,x                     ; upper row
        staa    0,y
        pulb                            ; columns
        abx
        ldaa    3,x
        suba    4,x
        \1      \2_n2
        ldab    1,y
        mul
        adca    #$00
        nega
\2_2:   adda    3,x                     ; lower row
        tab
        ldaa    0,y
        sba
        \1      \2_n3
        ldab    2,y
        mul
        adca    #$00
        nega
\2_3:   adda    0,y
        pulb
        pulx
        rts
\2_n1:  beq     \2_1
        nega
        ldab    1,y
        mul
        adca    #$00
        bra     \2_1
\2_n2:  beq     \2_2
        nega
        ldab    1,y
        mul
        adca    #$00
        bra     \2_2
\2_n3:  beq     \2_3
        nega
        ldab    2,y
        mul
        adca    #$00
        bra     \2_3
        endm

; variant with the column axis in the map
        org     AT_MAP_AXIS
        psha
        pshx
        ldaa    1,x                     ; columns
        cmpb    3,x
        bls     MA_first
MA_next:
        deca
        beq     MA_last
        cmpb    4,x
        bcs     MA_found
        inx
        bra     MA_next
MA_found:                               ; between column and next column; A = columns to the right
        psha
        subb    3,x
        beq     MA_exact
        pshb                            ; distance x 256 / width
        ldab    4,x
        subb    3,x
        clra
        xgdx
        pula
        clrb
        idiv
        xgdx
        tsta
        beq     MA_exact
        ldab    #$FF
MA_exact:
        pula
        bra     MA_index
MA_first:
MA_last:                                ; A = columns to the right + 1 in the first case, 0 in the second
        clrb
        tsta
        beq     MA_index
        deca
MA_index:
        pulx
        pshb                            ; column fraction
        nega
        adda    1,x
        deca                            ; column index = columns - 1 - columns to the right
        psha
        tsy
        ldaa    2,y
        ldab    0,x
        decb
        mul
        stab    2,y
        ldab    1,x
        pshb
        tst     2,x
        bne     MA_signed
        abx                             ; skip the axis
        bra     MU_cell
MA_signed:
        abx
        jmp     >MS_cell
        ifd     KEEP_INTERP             ; one interpolation step of the original, still used by Enhanced C4
InterpSigned:
        blt     IN_neg
        bra     IN_pos
InterpUnsigned:
        bcs     IN_neg
IN_pos: mul
        adca    #$00
        nega
        bra     IN_add
IN_neg: nega
        mul
        adca    #$00
IN_add: adda    0,x
        rts
        endc
END_MAP_AXIS:

; variant with even columns
        org     AT_MAP_EVEN
        psha
        ldaa    1,x
        deca
        mul
        pshb                            ; column fraction
        psha                            ; column index
        tsy
        ldaa    2,y
        ldab    0,x
        decb
        mul
        stab    2,y                     ; row fraction
        ldab    1,x
        pshb
        tst     2,x
        beq     MU_cell
        jmp     >MS_cell
MU_cell:
        mul
        abx
        tsta
        bne     MU_far
MU_near:
        ldab    0,y
        abx
        INTERP  bls,MU
MU_far: inx
        ldab    #$FF
        abx
        bra     MU_near
END_MAP_EVEN:

; ---------------------------------------------------------------- 4. crank interrupt: five filters
; S = S + (x - S) x f, S 16 bit. The old code multiplied three times and called a routine, now two multiplications
; in line: S + (x - S high) x f - S low x f / 256. Factor 0 means "no filter" and stores x.
        org     AT_FILTERS_TPS
        ldaa    <$8F                    ; throttle, for the retard without automatic transmission
        clrb
        cmpa    >TPSF1
        bcs     FT_1
        ldab    >TPSFL1
        beq     FT_1
        ldaa    >TPSF1+1
        mul
        adca    #$00
        staa    <T
        ldaa    <$8F
        suba    >TPSF1
        ldab    >TPSFL1
        mul
        addd    >TPSF1
        subb    <T
        sbca    #$00
FT_1:   std     >TPSF1
        ldaa    <$8F                    ; the same with automatic transmission
        clrb
        cmpa    >TPSF2
        bcs     FT_2
        ldab    >TPSFL2
        beq     FT_2
        ldaa    >TPSF2+1
        mul
        adca    #$00
        staa    <T
        ldaa    <$8F
        suba    >TPSF2
        ldab    >TPSFL2
        mul
        addd    >TPSF2
        subb    <T
        sbca    #$00
FT_2:   std     >TPSF2
        ldaa    <$8F                    ; mean throttle, only upwards here
        cmpa    <$86
        bcs     FT_end
        ldab    <$88
        beq     FT_3
        ldaa    <$87
        mul
        adca    #$00
        staa    <T
        ldaa    <$8F
        suba    <$86
        ldab    <$88
        mul
        addd    <$86
        subb    <T
        sbca    #$00
FT_3:   std     <$86
FT_end: bra     AT_FILTERS_TPS+$81
END_FILTERS_TPS:

        ifd     FILTER_MAP
        org     AT_FILTER_MAP
        ldaa    <$8B                    ; mean MAP, downwards only at full throttle
        brset   <$65,#$01,FM_go
        cmpa    <$83
        bcs     FM_end
FM_go:  ldab    <$85
        beq     FM_set
        ldaa    <$84
        mul
        adca    #$00
        staa    <T
        ldab    <$85
        ldaa    <$8B
        suba    <$83
        bcc     FM_up
        mul
        suba    <$85
        bra     FM_add
FM_up:  mul
FM_add: addd    <$83
        subb    <T
        sbca    #$00
FM_set: std     <$83
FM_end:
END_FILTER_MAP:
        endc

        org     AT_FILTERS_RPM
        ldd     <$7A                    ; engine speed x 2
        asld
        bcc     FR_1
        ldaa    #$FF
FR_1:   staa    <$F9
        ldab    >RPMFC1
        beq     FR_set
        ldaa    <$7E
        mul
        adca    #$00
        staa    <T
        ldab    >RPMFC1
        ldaa    <$F9
        suba    <$7D
        bcc     FR_up
        mul
        suba    >RPMFC1
        bra     FR_add
FR_up:  mul
FR_add: addd    <$7D
        subb    <T
        sbca    #$00
FR_set: std     <$7D
        tab                             ; difference to the mean, signed
        ldaa    <$F9
        sba
        staa    <$7C
        ldab    >RPMFC2
        beq     FD_set
        ldaa    <$80
        mul
        adca    #$00
        staa    <T
        ldab    >RPMFC2
        ldaa    <$7C
        suba    <$7F
        bge     FD_up
        mul
        suba    >RPMFC2
        bra     FD_add
FD_up:  mul
FD_add: addd    <$7F
        subb    <T
        sbca    #$00
FD_set: std     <$7F
        bra     AT_FILTERS_RPM+$6B
END_FILTERS_RPM:

; ---------------------------------------------------------------- 5. crank interrupt: which cylinder gets fuel now?
; Four table entries, 16 bytes apart, are compared with the timing code. The loop shifted a mask in memory.
        org     AT_FIND_CYLINDER
        ldaa    >$0447
        ldab    >$0449
        ldx     #INJ_TABLE
        abx
        ldab    #$01
        cmpa    0,x
        beq     FC_hit
        aslb
        cmpa    16,x
        beq     FC_hit
        aslb
        cmpa    32,x
        beq     FC_hit
        aslb
        cmpa    48,x
        beq     FC_hit
FC_none:
        rts
FC_hit: stab    <MASK
        bitb    <$CD
        bne     FC_none
        nop
END_FIND_CYLINDER:

; ---------------------------------------------------------------- 6. crank interrupt: cylinders already past the new timing
        org     AT_PAST
        ldd     <$AA                    ; idle enrichment decays, not below 0
        subb    >$044F
        sbca    #$00
        bcc     PA_1
        ldd     #$0000
PA_1:   std     <$AA
        ldaa    >$0447
        brclr   <$39,#$04,PA_2
        ldaa    >$0448
        staa    >$0447
PA_2:   bmi     AT_PAST_NEGATIVE
        ldx     #INJ_TABLE
        ldab    >$0449
        abx
        ldab    #$F0
        cmpa    0,x
        bge     PA_3
        incb
PA_3:   cmpa    16,x
        bge     PA_4
        addb    #$02
PA_4:   cmpa    32,x
        bge     PA_5
        addb    #$04
PA_5:   cmpa    48,x
        bge     PA_6
        addb    #$08
PA_6:   nop
END_PAST:

; ---------------------------------------------------------------- new code in free ROM
        org     AT_NEW_CODE
FastLookup4:
        ldab    0,x                     ; number of points, 1 to 8 in the original calibrations
        inx
        cmpa    0,x
        bls     FL_y0
        decb
        beq     FL_y0
        cmpa    4,x
        bcs     FL_seg0
        decb
        beq     FL_y1
        cmpa    8,x
        bcs     FL_seg1
        decb
        beq     FL_y2
        cmpa    12,x
        bcs     FL_seg2
        decb
        beq     FL_y3
        cmpa    16,x
        bcs     FL_seg3
        decb
        beq     FL_y4
        cmpa    20,x
        bcs     FL_seg4
        decb
        beq     FL_y5
        cmpa    24,x
        bcs     FL_seg5
FL_more:                                ; from the seventh step on in a loop
        decb
        beq     FL_y6
        cmpa    28,x
        bcs     FL_seg6
        inx
        inx
        inx
        inx
        bra     FL_more
FL_y0:  ldab    1,x
        tba
        rts
FL_y1:  ldab    5,x
        tba
        rts
FL_y2:  ldab    9,x
        tba
        rts
FL_y3:  ldab    13,x
        tba
        rts
FL_y4:  ldab    17,x
        tba
        rts
FL_y5:  ldab    21,x
        tba
        rts
FL_y6:  ldab    25,x
        tba
        rts
FL_seg6:
        ldab    #$18
        bra     FL_abx
FL_seg5:
        ldab    #$14
        bra     FL_abx
FL_seg4:
        ldab    #$10
        bra     FL_abx
FL_seg3:
        ldab    #$0C
        bra     FL_abx
FL_seg2:
        ldab    #$08
        bra     FL_abx
FL_seg1:
        ldab    #$04
FL_abx: abx
FL_seg0:
        suba    0,x                     ; distance from the point
        ldab    2,x
        beq     FL_pos                  ; slope 0 to 0.996
        incb
        beq     FL_neg                  ; slope -1 to -0.004
        decb
        psha
        mul
        pula
        pshb
        ldab    3,x
        mul
        adca    #$00
        pulb
        aba
        tab
        addb    1,x
        tba
        rts
FL_neg: psha
        ldab    3,x
        mul
        adca    #$00
        pulb
        sba
        tab
        addb    1,x
        tba
        rts
FL_pos: ldab    3,x
        mul
        adca    #$00
        tab
        addb    1,x
        tba
        rts

MS_cell:                                ; maps with signed cells
        mul
        abx
        tsta
        bne     MS_far
MS_near:
        ldab    0,y
        abx
        INTERP  ble,MS
MS_far: inx
        ldab    #$FF
        abx
        bra     MS_near
END_NEW_CODE:
