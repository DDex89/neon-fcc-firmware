# DTC continuation guard and source-level timing envelope — 2026-12-03

Scope: selected FCC 5007033; source-level model executed with current
src/cal/5007033.asm masks. No ROM execution, firmware patch, OEM or
calibration edits, release artifacts or CI. Previous atomic candidate
ce41830 remains a design, not integrated. Actual ROM unavailable in
previous connector attempt.

## Source review and independent guards

src/code/06_iso_diagnostics.asm L1F62 clears all six code payload bytes
before deciding first/continuation page. L1F91 trusts nonzero 049A and
L1FA1 computes the bitmap/mask pointer from high nibble of 0499.
The valid groups are 0..9; $0135..$0148 is 20 bytes.
Group A begins at $0149, before the first unchecked indexed read.
A cursor low nibble 15 is legal: the initial read stays in its group,
then L2009 advances to the next group. Reject only high nibble >= A.
At L2014 the original code increments cursor high nibble by 10 hex,
checks X >= 0149, and exits via L20A1 without clearing 049A.
Thus a stale remaining count can schedule another invalid page.

Candidate policy (source-only, no hook allocation):
1. First page: if both remaining and count are zero, exit through
   zeroed payload/checksum path without scanning.
2. Continuation: before L1FA1 pointer arithmetic and before modifying
   quota, reject cursor >= A0, clear 049A and exit via L20A1.
3. Exhausted bitmap at L2014: clear 049A before exiting through L20A1.
   Preserve the already built response and checksum endpoint 0498.
   No change to stable pagination or engine logic.

Important distinction: on an exhausted scan with fewer codes than quota,
the original L2014 -> L20A1 path bypasses L2078 payload compaction.
Partial payload can be right-aligned with leading zero code slots.
The present guard deliberately leaves that formatting unchanged;
index-sequence tests do not validate byte layout or scanner compatibility.
An empty terminal response when a last full page leaves a stale count
is still possible. Atomic publication alone does not prevent code changes
between pages. A full snapshot is a separate design choice.

## Executed model
model_iso_dtc_cursor_guard.mjs (c11b0502ea857701d69367a273269eae71792c26).
Run from repo root: node enhanced/engine-test/rev-c4-experiment/model_iso_dtc_cursor_guard.mjs
JS function executed against actual fetched calibration source; saved Node
CLI not separately launched. 46 enabled mask intersections, not all
producible (45 enabled emission descriptors in earlier ROM audit).
256 cursor values x 255 remaining values x three selected bitmap patterns
(empty, all masked-in, all raw bits) = 195840.
Original model flags 73440 invalid entry cases and 123984 exhausted
cases with remaining >0; these categories can overlap. Invalid-entry
model stops at first conceptual out-of-bounds access; it is not an
emulation of the original behavior after that access. Candidate zero
invalid reads/continued exhausted cases and zero index-oracle mismatches.
20358 stable sets, 49053 pages, zero discrepancies, maximum 16 pages.
40 injected stale erase cases (7..46), 40 old third-page invalid entries,
zero candidate remaining after second page. Includes mask-only index 2
as a robustness fixture. Count=0 guard selected dense bitmap test passes.
Counts are model fixtures, not probability or normal-mode reachability.

## Conditional structural bounds
For valid, nonzero quota <=3, a nonterminal full page advances the
cursor strictly (no index repeats), so at most 15 full pages of 3
codes plus one terminal page over the 46 mask positions, even with
insertions/deletions between pages, provided masks are immutable,
cursor/remaining are not independently corrupted, and guard logic holds.
A single page visits at most 10 groups (20 bitmap bytes, logical
extent, not total memory accesses), emits <=3 codes, and examines
<=32 bit positions: at most three effective nonempty full bytes
(each contributes a code, except possibly the final truncated byte
which also contributes) plus one partial continuation byte that can
have no remaining hit. Initial alignment shifts <=8. This applies
to bounded current-source traversal, not arbitrary code execution.

Conservative nominal source-body estimate, not machine WCET:
- entry/continuation preparation incl alignment <=260 E cycles;
- group load and advance <=78 x 10 = 780 (22 per byte, 34 advance);
- scan and branch bookkeeping <=20 x 32 +20 = 660;
- emit path <=120 x 3 = 360 (final compaction accounted separately);
- final cursor/payload compaction and checksum jump <=90.
Total <=2150 E cycles using inherited instruction timings (2 MHz:
1075 us), before added guard hook, checksum, IRQ entry and rest of
TOC1. Deliberately loose source-level sum, not measured or binary
verified. The earlier 1582-cycle observed maximum remains an observed
value, not a WCET. Do not simply add either value to the earlier 3423
cycle ISO16 envelope: the DTC path replaces a branch with different
costs. Need conditional full CFG including DTC branch and its checksum
and actual source/ROM opcode traces. Prior next compare 3839..3842
cycles provides the deadline target, not a certified margin.

## Integration gate
No hook/assembler patch yet. Verify incoming edges, address/cave
ownership, ABI, machine timing, stack and response byte layout using
current C4 image. Preserve guard, keep AIS and RPM rounding separate.
No CI until consolidated material change. No vehicle/engine approval.
