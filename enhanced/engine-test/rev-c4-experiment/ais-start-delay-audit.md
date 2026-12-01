# AIS start delay race — selected instruction experiment (2026-12-01)

## Status
Private candidate was first executed in the regression's memory. See the qualification follow-up below: an opt-in builder now exists; default build_stack.py remains unchanged. Current C4 remains 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda,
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

### AIS qualification follow-up — 2026-12-01

- [x] Selected actual main prefix and complete start-transition decision suffix $83AF–$83E1: 64,512 stable ABI comparisons including 46,080 all-incoming-CCR fixtures; 3,888 gate fixtures (648 eligible for reload). Old 1,736 nonserial / 33,456 placements, candidate 0 / 53,328. BSET/BCLR NZV modeled per HC11 datasheet, all other CCR bits preserved by these instructions. Abstract frame restoration, not full vector execution. Reset clears $B0 and initializes $71=$92; real gate requires overflow=0, period HB<$60, $71.7 set. No full hardware occurrence claim.
- [x] Reconstruct exact current C4 and verify unchanged test spans; scan patched ranges for absolute/relative branches, raw words and 128 aligned CCD pointers. All raw hits classified as intended caller/internal branches or operand/calibration/misaligned table artifacts. No annotated entry into helper gap. Full indirect flow still open.
- [x] Add separate opt-in source-only C4+AIS builder (default build_stack.py unchanged). Candidate SHA d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722, 36 differing bytes vs current C4 (includes checksum correction), 228 vs C3, checksum $33, all 145 calibration ranges, vectors and injector guard unchanged. Exact reconstruction executed in independent JS; Python builder/Node CLI not independently run. No BIN/XDF committed, no CI.
- [ ] Before merging overlay into default C4: full latest-image regressions, indexed-control-flow and peripheral timing/stack qualification. Selected prefix max mask 65 E cycles, additional execution <=16 E cycles; no new RAM or stack. Not a measured WCET.

Static details (current C4): sole absolute target $9321 -> $B14A.
True internal branches $B14C -> $B170 (replaced) and $B167 -> $B16C
(retained, now enters guarded write). False relative starts $6E35,
$6EB2, $B11F, $B121, $B192 are operand bytes. The 37 raw word hits
consist of 32 unaligned CCD table words at even offsets $44C0..$45B8
(table starts $44BF), caller operand $9322, three bit operands
$9BB8/$9C08/$9C0D, and calibration data $BDC5. All 128 aligned CCD
pointers checked, zero targets in altered ranges. $6E3B branch to
$6E59 unchanged. This is not a proof of every computed target.

The reference instruction set is NXP M68HC11E rev 5.1, Table 4-2,
printed pp.72–78: https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf
The original selected test omitted BSET/BCLR flag effects; the new test
includes them. Fixture counts differ because the second model uses the
actual transition gate and sweeps incoming CCR separately.

Build separately (no CI):

```sh
python3 enhanced/engine-test/rev-c4-experiment/build_ais_experiment.py --bench-only --out build/c4-ais-experiment
```

Reproducer: verify_ais_start_qualified.mjs takes C3.bin and optionally
an actual candidate image; otherwise applies just AIS bytes in private
memory. The combined C4+AIS selected spans match the executed fixtures;
full combined-image execution is still unqualified.
