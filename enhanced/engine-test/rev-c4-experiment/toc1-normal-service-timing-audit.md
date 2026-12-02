# TOC1 normal and selected service timing audit — 2026-12-02

## Scope
Local-first analysis, zero CI runs. No firmware, calibration, original
src/, workflow or published BIN/XDF changes. C4 and C4+AIS reconstructed
from C3 with old-byte patch signatures, not a fresh hash/checksum or
executable-image certification. Normal timing graph evaluated on all
three ROM arrays; selected service/ready-immediate graph evaluated on
C3 only. Saved JS verifier cores executed directly; their Node wrappers
not independently launched. Instruction timing uses the inherited
selected HC11 decoder; not a general independently validated CPU model.
All times include nominal 12-cycle interrupt entry and RTI, exclude
arbitration, interrupted instruction completion and external waits.

## TOC1 work and frame selection
Actual C3 ROM follows 1219 rearm, CCD setup, speed processing, alternator,
MAP sample and optional plausibility check, ISO/DRB processing, AIS driver,
companion link exchange, exit 16AF..16B6. TOC1 stays IRQ-masked on the
selected syntactic paths (no CLI); full unqualified graph has 1615
contextual states, 22 cyclic components, 25 distinct loop edges,
and unresolved indirect PID jumps 1F46/1F60. No whole-service WCET.
ISO dispatcher 1AC4 reads pointer table 1AC6; offsets 0..17 are the
18 link/diagnostic states. Request/response states 16/17 need separate
domain proofs for PID pointers, buffer end pointers, DTC count, stack
and response loops. Do not use structural graph counts as runtime cycles.

Normal snapshot: ISO offset 0 at its read, DRBSerialMode.7 clear,
O2 heater monitor active bits 0113.2/0114.2 clear at selected reads.
Other predicates explored both ways. Optional CheckForBadMAP at 1420
included in the "map-test-allowed" case, or explicitly excluded.
This is not a proof of an invariant across all running conditions.
The C3 actual 1402..144B code includes the Enhanced MAP conversion call
FDE6; original source annotation of inline conversion alone is insufficient.

The link protocol uses BRCLR 0400.3 for exit from each wait loop.
At 15ED..1622, a pending IC1F bypasses the CCD and register frame
selection; Frame C is selected by EA.5 before that check. Thus a
pending crank edge is not a universal veto on long frames.
A frame may exit through LinkError before all bytes transfer. "None"
means no selected link-frame entry, not absence of all other work.
At 16AF, BSET 0403.0 then BSET TMSK1.7 immediately before RTI.
Rearm from TCNT was already verified; next compare is 3839..3842
E cycles from entry at prescale /4. Selected normal envelope <3839;
this does NOT prove global reenable or no missed IRQ.

## Delay loops and shared countdown
13C1..13C2: LDAA #12 hex, 18 iterations / 17 taken backedges;
140A..140D: increment from 0 until 4, 4 iterations / 3 backedges.
Initial normal graph bounded each of 14 link wait sites at nine
taken backedges independently; maximum CCD 2475 cycles (MAP test allowed).
This overestimates long frames because only the first and second
bytes reload A=0A; later waits share the second countdown.
Exact reset locations 1625,16BF,16E2,1790,17B3,1887,18AA.
Retain a single countdown across subsequent waits and require BNE
exit when it expires, including timeout error paths. Enforce fixed
delay-loop iterations. Other predicates still overapproximated.
Normal graph 904/917 nodes, expanded shared-wait states 6005/6018.
C3/C4/C4+AIS timing results identical.

| Link path | No MAP test min/max E cycles | MAP test allowed min/max | Ready immediate, MAP allowed max |
|---|---:|---:|---:|
| No frame | 619/1393 | 619/1444 | 1444 |
| Short, 1 byte | 755/1744 | 755/1795 | 1678 |
| Frame C, 4 bytes | 811/1999 | 811/2050 | 1816 |
| CCD, 5 bytes | 831/2073 | 831/2124 | 1890 |
| Register, 4 bytes | 828/2047 | 828/2098 | 1864 |

All are conditional graph envelopes, not observed min/max execution
times. Short/error exits can account for lower envelope; mutually
incompatible predicates are not pruned. Ready-immediate excludes
link wait cycles but does not assert successful reply/checksum.
At assumed E=2 MHz, normal max 2124 cycles=1062 us; remaining
1715 E cycles=857.5 us before earliest own next match (3839).
This margin excludes peripheral timing detail and other event deadlines.
Actual hardware clock remains unqualified.

## Selected service snapshots
On C3 allow DRB and heater branches, ISO dispatch restricted separately
to each offset 0..15. All 16 graphs close with fixed/shared loop bounds.
Maximum by offset:
2268,2263,2290,2306,2223,2267,2223,2234,2223,2234,2237,2245,
2223,2236,2237,2253 E cycles. Worst 2306 at ISO offset 3 (1153 us).
These are selected conditional bounds, not complete diagnostic WCET.
Offsets 16/17 are still open (request/response, PID and DTC handling).
Diagnostic and DRB state/entry provenance remain unproved.
No firmware changes based on these results.

## Capture queue stress with new envelopes
Retain previous dynamic TOC1 rearm, PAI=150, synthetic OC4/main mask,
5/10-degree assumed falling widths, preassigned TIC1 phases and
other limitations. Replace assumed OC1 costs 480/900 by 1678
(ready-immediate short frame upper envelope) / 2124 (CCD shared-wait
upper envelope). Force the chosen cost at every OC1 service as
stress input. Costs are NOT observed or proven jointly reachable.
4032 scenarios, 387072 IC1 events; accounting invariants pass.
IC1-only results unchanged.
| RPM | Cut profile | Loss scenarios short/CCD /336 | Wrong pair short/CCD /336 |
|---:|---|---:|---:|
| 5500 | normal | 336/336 | 112/250 |
| 5500 | all-cut max | 324/336 | 4/194 |
| 6600 | normal | 336/336 | 194/336 |
| 6600 | all-cut max | 336/336 | 336/336 |

These are artificial worst-envelope stress cases; they do not prove
a real ECU misses captures or establish any failure probability.
After loss the preassigned phase model is no longer a real stateful
synchronization model. Do not interpret smaller pair counts as better
behavior when captures are lost. Prior synthetic 480/900 profiles
cannot be called measured TOC1 costs. Need actual opcode traces for
typical and long TOC1 frames with realistic companion-ready timing and
state transitions, then stateful scheduling. Continue with ISO 16/17
buffer/count/dispatch proofs, IC3/TOF, full main maintenance gaps and
actual crank pin geometry. Preserve guard, separate AIS experiment,
and local-first batched CI policy.
