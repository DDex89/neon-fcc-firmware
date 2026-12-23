# TIC1 phase control-flow and loop qualification — 2026-12-01

## Scope
Default C4 and opt-in C4+AIS unchanged (193/228 differing bytes vs C3).
Reconstructed both with current builder patch signatures and checksum
correction; no new ROM patch, calibration, BIN/XDF, OEM src/ or CI.
Selected semantic model core and structural CFG were executed in JS;
Node CLI wrappers not independently launched. This is not whole-ISR
WCET or a CPU execution proof.

## Context-sensitive CFG
Vector $FFEE -> $798E. Four phase targets read directly from $78E4:
7AC8,7DD3,8275,83E4. The indirect call at $7AC4 is restricted to
one selected phase per traversal. Actual indexed interpolation calls
$B47A,$B490,$B4A1 modeled with the two syntactic routine targets
$B4A8/$B4AC. Both branch outcomes are taken abstractly; data predicates
and arbitrary indirect RAM writes are not modeled. Explicit known
nonlocal return: $8D7B PULX discards the $8D1F caller return address,
then JMP $8C87. Initial structural trial assumed ordinary RTS paths;
corrected this unwind before saving counts.

| Phase | Handler contextual states | Handler unique PCs | Full vector contextual states | Full vector unique PCs | Cyclic SCCs | Max call depth from vector |
|---|---:|---:|---:|---:|---:|---:|
| 0 | 764 | 735 | 894 | 865 | 8 | 3 |
| 1 | 363 | 363 | 493 | 493 | 4 | 2 |
| 2 | 370 | 370 | 500 | 500 | 4 | 2 |
| 3 | 2180 | 1507 | 2310 | 1637 | 19 | 5 |

All recorded values identical between C4/C4+AIS. Three abstract
nonlocal unwind contexts in phase 3; no outstanding abstract calls
at RTI, no unresolved decode/target in this selected CFG. These are
contextual graph counts, not executed instruction counts. Call-depth
does not count register pushes or interrupt frames and is NOT a stack
bound. The generic opcode decoding and branch overapproximation are
not certified for arbitrary images.

## Loop bounds and prerequisites

Phase 0: $5FDD->$5FD9 error-bit shift loop, $7F51->$7F45
cylinder search, three table scans at $7FA4/$7FBB/$7FDB,
two contextual Lookup4ByteTable loops $FAB6->$FAAF,
watchdog loop $FBE0->$FBDF.

Phases 1/2: the four common cylinder/table scans.
Phase 3: $8B92->$8B88 rotate builder, $8C07->$8C05
and $8C2A->$8C28 cylinder bit scans, $8C14->$8BF6 outer
skip loop, three contextual calls of each of $8D3A/$8D51/$8D6D,
seven contextual Lookup4ByteTable loops.

Fixed C549/C554/CDDE table counts 4/5/4. Watchdog immediate 0E
implies 14 iterations. Lookup4ByteTable count is byte at table
entry, but all possible indexed and alternate table sources still
need proof of valid nonzero size. Error-bit selector takes A
through decrement to zero; the 5FC3 path constrains the low nibble
but full entry/domain audit not yet complete. 7F45 scan starts
X=822D+event index and increments by 16 up to 826D; table-index
domain and phase sync must also be qualified. No global WCET
obtained yet.

## Phase-3 mask invariant and conditional hang
Exact signatures at 8B79,8229,8D04,8C05,8C28,8D73 verified on C3.
Normal positive InjTimingCode route initializes FB=8 and rotates
four times until the original set bit shifts into carry.
RORB/ASRB x3 produces F0..FF; OR with CD then COMB (not COMA)
produces 0..0F. Zero exits through BEQ before storing FD.
Negative route selects one-hot mask 04,08,01,02 and rejects
conflicts. Both selected routes provide nonzero low nibble at
8BD6. LSRA/BCC scans at 8C05 and 8C28 terminate within four
iterations if FD is 1..15. Zero would never set carry, so a
zero input is a conditional infinite loop. No normal path to
that zero input shown.

Clear helper 8D0A selects table FE FD FB F7 FE FD. First scan
branches out if only one bit remains; otherwise removes at most
one bit. Verify the special index selection when first bit is
cylinder 1 and the shifted remainder >=4. A nonzero mask
therefore remains nonzero during the outer loop. Abstract low
nibble skip count decreases and never grows in this loop.
Selected model results: 4096 comparator/CD combinations,
2800 nonzero results, maximum four rotate iterations;
15 scan masks, 11 eligible clear updates; 3840 mask/DC
combinations, maximum 4 outer iterations. These are selected
semantic abstractions, not full machine-instruction simulation.
No whole runtime proof that every asynchronous/indirect writer
preserves FD. No speculative firmware edit.

## Masked CLI path
The syntactic phase-0 graph contains CLI at FEEF in FaultMask
(FED8). Actual helper saves incoming CCR with TPA/PSHA before SEI,
then restores saved CCR into A and BITA #10 / BNE FaultMasked.
With incoming I=1, CLI path is infeasible. Selected exact-signature
model enumerated 65,536 combinations (all incoming CCR and B);
32,768 incoming-masked combinations preserve I, zero CLI.
For incoming-unmasked, the original special mask B=80 retains
I=1 (128 cases); preserve this OEM-compatible behavior.
This is not proof of every nested interrupt/CCR manipulation.
No CLI in phase 1/2/3 syntactic CFG.

## WCET blockers and next work
Two trial dedicated dispatcher timing runs stopped on missing
ASLB and RORA entries in the selected timing decoder, so no
dispatcher-cycle result claimed in this step. Do not confuse the
successful broader structural CFG with complete timing coverage.
Next: finish timing decoder and calculate bounded preamble,
then prove every loop's count/table index, including full call
contexts, before summing phase budgets. Track all data pushes,
nonlocal unwinds, peripheral behavior and IRQ backlog; qualify
actual main maintenance gap. Preserve separate AIS overlay
and all safety/command guard constraints.

Reproducers: verify_tic1_cfg.mjs, verify_tic1_mask_loops.mjs,
verify_faultmask_i.mjs. The first mask signature trial had a
wrong expected end address/branch byte; corrected exact
signatures and reran before saving. No failed partial run is
claimed as successful.
