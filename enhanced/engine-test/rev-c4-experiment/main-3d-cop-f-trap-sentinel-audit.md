# Axis-table 3D interpolation, refined COP budget, F trap sentinel — 2026-12-04

Scope: JS cores executed in analysis on fetched C3 reconstructed by
old-byte-checked C4 and DTC cursor overlays; checksum adjusted, no
independent SHA, Node CLI run, full CPU/peripheral trace, CI or hardware.
No ROM, OEM source or calibration change.

## Axis-based 3D table B3CA

audit_main_3d_table_cfg.mjs (ac6ba7c3dfa87338c8c7f8e5c5589971ed5e8554).
Selected idle-DRB CFG has three direct call sites A76B,7710,772A,
with byte anchors and source review: B94D; C1C3/C220; C166.
Raw absolute JSR/JMP pattern inventory agrees; not proof of every
possible indirect entry. The analyzer rejects unexpected B3CA
direct-call sites or B3EA routine entries in refined mode.
All tables 9 rows x 9 columns, 9 increasing axis breakpoints.
B94D signed, others unsigned. B3EA maximum 8 back edges /9 visits
(endpoint), interior at most 7 back edges. Replaces 255 back-edge
generic bound, not a firmware optimization.

Model enumerates all A/B byte pairs across four tables: 262144.
Compare machine-inspired fraction calculation and two sequential
rounded signed/unsigned interpolations with independent clamped
neighbor reference. Zero mismatches. Column endpoint 35328 cases;
4416 read a byte one past the matrix, ROM at matrix-end address.
Fraction zero, so read has no arithmetic effect; replacing that
byte with 00/FF also produced no change. This is arithmetic
verification, not full HC11 execution or bus timing. No patch
recommended solely for those fixed ROM reads. B437 uniform-grid
tables and all calibration variants not comprehensively tested.

## Timing refinement, selected no-active-DRB key-on mode

Inherited healthy ADC/SCI, valid table and scratch state, RAM[0000]
sentinel premise, loop and branch overapproximations. Main 55/55
structural closure, 6514..76039 E cycles (3.257..38.0195 ms).
Prior upper 93895 E; reduction 17856 E (8.928 ms), not speedup.
A74B max 7352 E (previous 13304); 76A1 max 5015 (16919).
3514 8626, 5C2F 8228, F05E 4397, 72F8 3888, 5F3B 3775,
58A1 3391. Subloops unchanged, F 994..13196 conditional.
COP first AA to second 2956..40213 E, second AA to RTS
3414..35682 E, second AA to F AA 3676..35944 E,
second AA to H AA 3718..35986 E. No IRQ elapsed time, pacing,
actual I-state or complete watchdog interleaving. Upper still
combines mutually exclusive maxima; not certified WCET.

## F / reset sentinel defect

verify_subloop_f_trap_sentinel.mjs
(c08ebf238e7126943a1d36a31ccbd747ade7c895).
8D9D stores trap bit in Temp0 and ORs into TrapCause. Common reset
8E95 branches on AAA5: warm path retains TrapCause, nonvalidated
path copies Temp0 into TrapCause (trap bit, not zero). Clearing
ranges start 0037/014E or 000B/0102, excludes 0000; 01FD coolant
status cleared. Normal reset initializes Temp0=0 but warm path
can retain earlier causes. Need full reset path and actual ADC
state trace before asserting physical reachability. Reset also
calls 2480 before main, after initializing CoolantTemp at 9065.
Thus issue is not confined to F.

2480 four groups 2440..247F; final pointer 0000 is dereferenced,
not literal zero. TMPTL1 E1FF output range 73..211, TMPTL2 E21A
141..255 across 256 ADC inputs using FA9D arithmetic. Nominal
range-check window 26..253 (TMPLOW/TMPHIG); resulting ranges
78..199 and 142..255. 18432 fixtures: 2 scales x 256 ADC x
4 groups x (zero + 8 single trap bits). No cross-group cases for
single cause 00..40. For IRQ cause 80: 240 cross group / enter
machine-code data, 232 within nominal ADC window, 58 for group0
within that window. Example cause80, ADC196 cold scale, temp127,
group0, low status bits zero: 17 comparisons, X=2480, pointer
F601 -> ROM byte 11, flag C4 (from opcode byte at 2483);
reference cause0 stops at 244C after 4 comparisons, flag00.
For arbitrary prior low flags, expected low bits preserved,
actual OR C4 can also set bit2. This is a concrete conditional
wrong-state witness, not a hardware observed fault.
262144 synthetic cause/temperature/group cases: 130505 cross
group, 130500 hit first code entry, 16796 unresolved after first
code-entry comparison; intentionally stop there rather than
guess arbitrary RAM/IO reads. Counts not probabilities.
Cumulative trap bits can exceed individual causes. Do not claim
COP cause04 alone triggers this for calibrated temp range.
F timing bound remains valid only under sentinel condition.
Candidate direction: recognize null pointer as terminal entry
before dereferencing; preserve status bits and original zero-
sentinel output. Do not clear trap log to hide fault. No candidate
patch or engine approval yet. Need evaluate code cave, ABI,
branches, all flag combinations and reset path before proposing.

## Next
Prepare isolated null-pointer sentinel guard experiment (not
release) only after full static review; verify 2480 and analogous
24E4 (disabled CONFIG2 bit6=0 here) behavior, reset/F timing and
scratch invariants. Refine largest remaining AIS and fault
paths, actual Main/IRQ mask/COP and pacing, active DRB/shutdown,
DTC atomic/packet, full current-image regression. Keep C4
positive-gauge guard, AIS/RPM separate; no CI, BIN/XDF or
hardware test initiated.
