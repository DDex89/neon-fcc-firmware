# AIS start delay race — selected instruction experiment (2026-12-01)

## Status
Private candidate executed in the regression's memory, not integrated into
build_stack.py. Current C4 remains 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda,
193 bytes changed relative to C3. No OEM source, calibration, historical
BIN/XDF, or CI change. This is a conditional instruction-level reproduction,
not demonstrated occurrence on a running ECU.

## Original implementation
Main $9321 -> ControlCruiseServo1_MM ($B14A). $B0 is the delay before
AIS feedback. Main tests $B0, decrements or clears it, or sets $71 bit
$20 when zero. The crank start-to-run path $83BE..$83C9 clears $71
bits $A0, resets $B1/$B2 together, and reloads $B0 from $C582=$44
(68). Its preceding conditions include zero overflow, a period below
the threshold, and $71 bit $80 set.

The zero case is not just a lost countdown: if main reads B0=0 and
the eligible ISR runs before $B170, main then sets $71.5 despite
the new nonzero delay. Example synthetic pre-state B0=0, $71=$80;
final tuple (B0,$71,$B1,$B2)=(68,$20,0,0), versus serial outcomes
(67,0,0,0) or (68,0,0,0). Another case is overwriting the reload
with a stale decremented B0.

$B1 is KeyOnOrEngineRunningTime and $B2 Counter_MainLoop; they
are separately meaningful bytes, not a 16-bit RPM/time word.
The start transition deliberately resets both with STD. Therefore
the static detector's torn-word label is not sufficient evidence
of a defect. Separate-generation reads can still merit review.

## Candidate (not integrated)
Entry $B14A JMP $6E3D + NOP; tail $B16C JMP $6E48 + NOP;
$B170 JMP $6E4E. The private candidate uses 24 bytes of the
28-byte C3 FF gap $6E3D..$6E58, left by the replaced MAP filter.
Entry helper masks IRQ and dispatches to original zero/nonzero
paths; tail helper completes either write and unmasks before
original continuation $B173. No extra RAM or stack frame.
No absolute JSR/JMP into the gap or interior of the old prefix
was found in a raw scan. The original C3 branch at $6E3B
skips the gap to $6E59. Full relative, indexed and concurrent
allocation audit not complete. Do not reserve this gap for other
patches without checking current repository state.

## Executed selected regression
All 256 B0 values, four $71 start-state fixtures, two $68
states, three RPM and three idle target fixtures.
18,432 no-IRQ equivalence cases (selected registers/CCR model
and state). Old 171,066 instruction-boundary placements,
58,546 nonserial outcomes; new 263,298 placements, zero
nonserial outcomes. Zero-timer branch: 216 old placements,
144 nonserial. Different counts reflect different instruction
sequences; not probabilities. The IRQ suffix is executed with
synthetic delivery; full upstream phase/synchronization predicates,
hardware frame timing, and other ISR side effects are not emulated.
The test's nominal timing model estimates up to 65 masked E cycles,
16 extra cycles over original; not an independently qualified WCET.
The script models relevant flag effects, not full CCR semantics.

Reproducer: verify_ais_start_delay.mjs, exact C3 instruction
signatures. JS core executed independently; Node CLI not run.
Before integration: verify complete CCR, reachable entry and
start-transition fixtures, all live entry points, padding ownership,
current C4 timing/stack/ADC interaction, full current-SHA regressions.
No engine-ready or road-test approval.

## Remaining
Trace indexed timer writers ($94/$A6 and related flags) and
separate generations of PTE/latency/RPM coordinates. Independent
RPM rounding recheck is explicitly open in enhanced/TODO.md.
