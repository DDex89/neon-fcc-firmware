# Knock recovery and state-byte audit — 2026-12-01

## New source-only experiment identity

Current reconstructed SHA-256:
`cf20d0a7264a5eba99de209e10a249dbf21c9cfb76bed75efd0dc93b51e9eb0f`.
164 changed bytes versus exact C3, length 60,928, checksum $33.
All 145 calibration ranges, interrupt vectors, normal command guard
$FF76-$FFA0 unchanged. No new global RAM. Previous SHA d60a63c3...
is superseded. No published BIN/XDF, no CI, no engine approval.

## Lost update in stock knock recovery

Main-loop $ACD9 is directly called at $9351 in the C3 reordered
main loop. The original $AD20-$AD26 sequence is:

    ldaa <$C9
    beq  $AD27
    deca
    staa <$C9

TIC1 crank path $8972-$897D adds the calculated knock increment
to the same global accumulator $C9, saturates to the current
limit in Temp6 ($FA), and stores the result at $897C.
An interrupt after main reads $C9 but before the final store
can therefore lose the crank update. Example: initial 10,
increment 5, cap 63, interrupt at $AD22. Actual old suffix
returns 9; either serial ordering gives 14. This is an inherited
OEM concurrency defect, not a new MAP calibration issue.

Correction in the C4 experiment only: $AD20 calls a short helper
at $B516 in the existing verified FF padding. The helper masks
normal IRQ around the original load/test/decrement/store, then
CLI and RTS. Both A and the original arithmetic/condition-code
behavior are preserved on the normal unmasked main entry.
No new RAM. Extra call uses two stack bytes; the IRQ-masked
section is estimated at 10 cycles for zero and 15 for nonzero
(SEI through CLI inclusive, repository timing table, no waits).
The old branch destination $AD27 is unchanged.
A raw absolute call/jump scan found no external entry into the
seven-byte replaced window or ten-byte helper padding; only
$9351 directly calls $ACD9. All calibration manifest ranges
are untouched. Relative/indexed entry proof remains open.

## Executed selected-opcode regression

Actual original and corrected main suffix instructions executed
in an independent JavaScript model; actual crank ADD/CAP/STORE
suffix executed in synthetic IRQ. Initial accumulator 0..255
below the selected cap; six increments (1,2,5,15,127,255) and
four caps (15,63,127,255). Upstream physical knock detection,
hardware IRQ scheduling and increment selection are not simulated.
The oracle requires a result equal to one of the two serial
orders, not simply the old result.

| Check | Result |
|---|---:|
| Stable fixtures, original/corrected equality incl. A | 2,760 |
| Original unmasked IRQ placements | 10,992 |
| Original nonserial results | 8,208 |
| Corrected unmasked IRQ placements | 19,320 |
| Corrected nonserial results | 0 |

The different placement counts reflect additional call, return
and NOP boundaries in the corrected path. The raw number is
not a comparable failure probability. The repository test
verify_knock_recovery.py has been added but not independently
run in Python. No actual sensor/engine measurements.

## $0466 readers and writers

Raw exact-ROM operand inventory returned 16 sites:

| Address | Operation / role |
|---|---|
| B5E2 | X base, feedback latch sets $80/$20 and clears $40 |
| B5F3 | X base, feedback release clears $80 |
| DBF4 | TST, pressure check |
| DEDA | X base, corrected fault/pressure invalidation |
| DF06 | TST, feedback validity |
| DF28 | read, feedback latch sign bit |
| DFE3 | X base, start clears dirty |
| E864 | clear at key-on validation entry |
| E884 | store valid 1 |
| E88F | TST, BARO init |
| E8A7 | clear on fallback |
| E8C4 | clear on warm/trap |
| FEB7 | TST, knock pressure gate |
| FF38 | read, stack MAP selector uses explicit mask $21 |
| FF52 | X base, commit tests $01/$20, sets $40 |
| FF78 | read, command guard uses explicit mask $61 |

The simplified normal transition model starts at reset 0 or 1;
start clears $20, dirty (valid only) sets $20 and clears $40,
feedback latch (nonzero only) sets $A0 and clears $40, release
clears $80, commit requires valid and not dirty, sets $40.
This deliberately overapproximates operation conditions and
allows transient $61/$E1 between set/clear instructions.
Fixed-point stable states: 00,01,21,41,81,A1,C1.
Including those intermediate states: 00,01,21,41,61,81,A1,C1,E1.
Nonzero-invalid states absent in this limited transition model.
TST and bit-0 validity disagree on 127 of 256 arbitrary byte
values, but on zero of the modeled states. Thus no ordinary-path
defect demonstrated solely by TST; no speculative opcode changes.
Explicit bit-0 hardening remains worth reviewing. DRB indirect
writes, arbitrary corruption, traps, and unmodeled aliases are
not included. $80 is feedback inhibition, not the READY bit.
Guard masks $61, and rejects dirty+ready intermediate states.

## Remaining Knock Control gates

$CA maximum retard and $CB detection threshold are computed
separately in the main loop; $8E sample is written by TOC4
at $AE31 and consumed by the crank calculation at $8944.
The selected accumulator fix does not establish coherent
threshold/limit/sample generation, ADC ownership, background
filter convergence, correct physical sensor gain, or knock
window timing. Saturation at $FF still means an 8-bit ADC cannot
exceed that threshold. No guessed calibration, no change to
positive-gauge injection lockout, no engine approval.

Full corrected-SHA Python regression and hardware/peripheral
scheduling remain open. Earlier test counts describe earlier
candidate images and are not a complete regression of this SHA.
