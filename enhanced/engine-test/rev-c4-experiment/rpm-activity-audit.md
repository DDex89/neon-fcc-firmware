# RPM coordinate and OEM crank activity race — 2026-12-01

## Current C4 identity
Reconstructed SHA-256 `2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda`, 193 changed bytes
versus exact C3, checksum $33, size 60,928. All 145 calibration
areas, interrupt vectors and $FF76-$FFA0 command guard unchanged.
No new RAM or ROM allocation. Original src/ and historical BIN/XDF
untouched; no new published BIN, no CI or engine approval.

## Third reproduced OEM concurrency defect: CrankActivityTimer $014E

Main-loop routine IncrementLoopCounters_MM at $F88C, called at
$939D in C3, originally executes:

    ldaa >$014E
    beq $F895
    deca
    staa >$014E
    sei

The PAI path $792E/$7930 and TIC1 path $7A85/$7A87 may refresh
the same byte to FF. The selected refresh suffix is LDAA #FF /
STAA >$014E. Full upstream synchronization predicates are not
modeled. If initial timer=10 and refresh occurs at $F88F, the
old main path stores 9, losing the refresh. Serial outcomes:
254 or 255. This is a lost update, not a proven vehicle stall.

Enhanced-only C4 replacement of the 10-byte prefix:

    sei
    ldaa >$014E
    beq $F896
    deca
    staa >$014E

Existing masked continuation begins at $F896; original CLI
later in the routine unchanged. No stack bytes or total cycles
added. Additional masked duration 7 cycles for zero, 13 for
nonzero; 3.5/6.5 us at assumed 2 MHz. Normal main entry expected.
Raw absolute JSR/JMP scan found only caller $939D->$F88C.
Nearby raw relative candidate $F88F->$F895 is the original BEQ;
full indexed-entry proof remains open.

Actual selected main and refresh instructions executed for all
256 initial values, both refresh sources and each instruction
boundary. Masked requests abstractly deferred to later IRQ delivery,
not physically scheduled. 256 no-IRQ equivalence cases; 2,556
placements per image. Old 1,524 nonserial results; new zero,
including 2,044 deferred requests. Test verify_crank_activity.mjs.
Node CLI not independently launched.

## Actual RPM coordinate differs from source annotation

OEM routine $B4BB:
LDD <$7A; ROLB; CLRB; ADCA #0; BCS $B4C9; LDX #$CF5D;
JSR $FA9D; TBA; STAA <$97; RTS.

CLRB clears C (Motorola M68HC11E Rev 3.1, table 3-2 sheet 2,
printed p.58, https://mil.ufl.edu/4744/docs/68hc11_tech_data_rev3p1.pdf).
Thus ROLB carry is lost and ADCA never adds a rounding increment.
Actual input to RPMSCL is floor(raw16/256), not nearest. BCS at
$B4C1 never taken for any 16-bit word. Executed actual selected
scale and lookup instructions on all 65,536 words with both
incoming carry values (131,072 cases). Counterfactual saturated
round-to-nearest changes 23,808 coordinate results, up to 6
coordinate units; all differences lie within <=6600 rpm.
No code change: stock calibration is used with truncation and
changing that is not a justified bugfix. This is confirmed
semantic/documentation mismatch. Reproducer verify_rpm_coordinate.mjs.

## Fuel coefficient ownership

C3 exact main call at $9318 -> $B4BB generates coordinate $97
before other slow calculations; actual crank lookup at $DA0C
reads $97. The same main pass can therefore use an earlier
RPM coordinate than live raw RPM $7A/$7B. C4 stack snapshot
makes selected BARRPM/AIRRPM/PEFTBL uses coherent, not the
entire cross-procedure generation. Do not replace intentional
slow update semantics without defining compatibility and
measuring effects on the 3D tables.

Direct normal temperature producers identified at $E3C0/$E432
(coolant) and $E474/$E4F4 (charge), plus reset $9068/$9083.
Temperature sub-loop and limp-in code runs sequentially with
the main modifier, not an ordinary maskable ISR producer.
$93 direct writer $7308; $94 load $7871; $A6 update $7400;
$A4 direct writers $6E72/$6EEE. $95 latency $7452 and $9E PTE
$743F are separate main publications. Their age and coherence
with the guarded slow-factor publication require further audit.
The raw literal writer scan is not complete disassembly or
an indirect-write proof. Timers may also be changed through
indexed decrement tables; trace those before asserting ownership.
Trap $8D9D writes F4/F5 scratch but resets the stack; not an
ordinary return-to-main IRQ. Full reset semantics still open.
No speculative temperature snapshot or calibration modification.

## Follow-up
Recheck complete latest-SHA regression, actual main/ISR WCET,
indirect timer writers, PRTTBL coordinate generations and separate
PTE/latency publication. Preserve positive-gauge lockout.
