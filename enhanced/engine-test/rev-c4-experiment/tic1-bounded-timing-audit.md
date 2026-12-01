# Bounded TIC1 timing and relative stack audit — 2026-12-01

## Scope
Default C4 (193 bytes changed relative to C3) and opt-in C4+AIS
(228 bytes) reconstructed from their current patch lists with signature
checks and checksum adjustment. No firmware, OEM source or calibration
edits, no CI, no BIN/XDF published. Both reconstructed images produced
identical results. Independent JS core executed. The saved Node CLI
wrappers (exact SHA checks for combined images) were not independently
launched. This is conditional static timing, not measured or proven
whole-ECU WCET.

## Common dispatcher
Complete selected decoder now covers ASLB and RORA. Actual opcode
timings checked against NXP M68HC11E Rev 5.1 Table 4-2, pp.72-78:
https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf .
All syntactic branch outcomes in acyclic $798E..$7AC7:
- 128 distinct instructions before indirect call/RTI.
- 1,328 abstract no-dispatch paths: 66..318 E cycles including RTI.
- 1,326 abstract dispatch paths: 141..333 E cycles before JSR $00,Y;
  add 7 cycles for call, handler body including RTS, and 12 for RTI.
- Hardware interrupt entry, interrupted instruction completion, arbitration
  and peripheral delivery excluded. Incompatible predicates not pruned.

## Loop bounds in exact current-image model
All nine contextual Lookup4ByteTable entries identified using actual
machine-code call/return addresses; counts read from ROM:
abf0 -> BA0C/BA32 (4/4); ac10 -> B9F9/BA1F (4/4);
85d5 -> CBBC (5); 8751 -> CBFB (4); 8950 -> BBAA (1);
895c -> BBBE/DDC0/DDCB/DDD6 (2/3/3/3);
8a9d -> CEEB (3); 8bce -> BD9B (2); 5ca0 -> CD4A (5).
The DEY loop is limited to count-1 backward BCC edges on nonzero
table counts. The table-source sets are manually traced, not a proof
against arbitrary RAM corruption or arbitrary indirect entries.
C549/C554/CDDE counts 4/5/4; corresponding backedges <=3/4/3.
Error selector call $7DB3 uses A=8. The $5FC3 carry path preserves
low nibble 8 from argument or matching timer and enters shift loop
with A=8; <=7 backward edges under this call context. Watchdog
immediate 0E -> 13 taken BNEs. 7F45 scan X=822D+byte event
index then +16 until X>=826D; all 256 initial index values -> <=3
backedges. This bounds execution, not validity of every table read.
Phase 3 mask builder <=3 backedges; nonzero 4-bit scan <=3
backedges/call; 3840 mask/DC fixtures confirm outer <=3 backedges
and combined first scan <=6 taken BCCs. Model conservatively uses
12 for first scan (4 visits *3) and 3 for outer. A zero mask would
invalidate the loop bound; normal mask invariant assumed. Full
indirect-write, entry-domain and synchronization proof remains open.

## Conditional static phase timing and relative stack
Construct contextual CFG, model $8D7B nonlocal return explicitly,
decompose strongly connected components, apply per-backedge budgets
within each component and compute maximum-weight complete path.
All conditional outcomes otherwise allowed, including incompatible
ones. Independent depth propagation includes hardware 9-byte frame,
all decoded data stack operations, calls/returns and nonlocal unwind.
No depth disagreements at graph joins; all modeled RTI exit depths 0.
Stack counts exclude any bytes already used by interrupted main or
other code; no stack content/canary/indirect write proof.

| Phase | Contextual nodes | Expanded timing states | Max cycles (vector body through RTI) | Relative stack bytes including IRQ frame |
|---|---:|---:|---:|---:|
| 0 | 894 | 1057 | 2813 | 16 |
| 1 | 493 | 574 | 1479 | 16 |
| 2 | 500 | 581 | 1484 | 16 |
| 3 | 2310 | 3976 | 8080 | 28 |

At assumed 2 MHz these envelopes are 1406.5,739.5,742,4040 us.
At constant 6600 RPM the nominal four-edge group intervals are
20,20,20,120 degrees, i.e. ~505.05 us for P0/P1/P2 and ~3030.30
us for P3. Conditional upper envelopes exceed all those intervals.
This is failure to establish schedulability from the current
overapproximation, NOT evidence of an observed deadline miss or
an actual runnable worst-case path. Do not derive a safe or maximum
engine RPM from these upper envelopes. No whole-ECU WCET conclusion.
Previous synthetic service profiles are not substitute for these
static envelopes or measured latency.

## Next
Retain explicit loop caps and refine by concrete data predicates
(RAM initialization, phase/flags, mutually exclusive operating modes,
known calibration conditions and actual tables). Obtain executable
path traces for each phase and classify real deadlines (capture
overwrite/compare deadlines, not just entry-to-next-edge spacing).
Then include TOC1, PAI, IC3, other timers, peripheral latency, main
overruns, event backlog and full stack high water. Do not merge AIS
overlay until latest-image qualification. No additional firmware
patch or engine approval.

Reproducers: verify_tic1_preamble.mjs and
verify_tic1_bounded_timing.mjs. The latter uses the same checked
decoder and bounded path algorithm executed during this audit.
Earlier unbounded / missing opcode runs were not counted as passes.
