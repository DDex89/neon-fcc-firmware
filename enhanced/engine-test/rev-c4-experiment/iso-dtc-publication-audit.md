# ISO/DRB DTC publication and stale-cursor reachability — 2026-12-03

## Scope
No CI, ROM, calibration, original src/, workflow or BIN/XDF changes.
Actual C3 ROM and current source examined. Reconstructed C4/C4+AIS
using 22+3 old-byte-checked patch tuples; nine relevant spans (3237
bytes) identical on all three images, no new SHA/build certification.
Selected new JS test executed on C3, saved Node wrapper not separately
launched. Not a whole ECU execution or physical reachability proof.

## External erase scenario qualification
ISO start 1B32 sets 049E.0 when selected input is low; 1B52..1B73
can clear the bit after timer expiry. Ordinary DRB SCI reception
in 4FD8..4FFC checks 049E.0 and skips new command reception when
set. This is not a blanket prohibition on every DRB action:
AltSerialComsRoutine and byte-mode helper run before this test,
and main DRBIIOuput_MM at 5061 dispatches already-latched D2
(DRBPointer1) when D5.4/.5 clear, without checking 049E.0.
Both external erase paths (5269 and 53AB->5419) clear command
pointer on entry and require stopped-engine overflow threshold
>50 hex, plus respective command/programming prerequisites.
No demonstrated ordinary simultaneous ISO multi-page and DRB
erase trajectory. Previous 39 injected erase witnesses remain
conditional, not a proven normal operation defect. Do not patch
based solely on them.

Separate automatic aging routine EDD0 clears bitmap 0135..0148
but not 010D or 0499/049A; ECBC (similarly named EraseErorrCodes)
clears freeze-frame only. The only raw absolute JSR/JMP to EDD0
is EA5E within OBD scheduler; raw adjacent word E9C5 occurrences
B377/B3AE/E91A/EA51/EDF8 agree with earlier dormant-scheduler audit.
No normal direct invocation established in 5007033. Raw reference
scan is not proof against computed entry or altered firmware.

## New ordinary publication window
Main injector driver fault routine 5E95..5F01 has CLI at 5EBF,
then selects descriptor from 5E8D table and calls 5B0A at 5ED2.
Four descriptors D58B/D57B/D6CB/D583, indices 21/19/61/20,
all enabled emission flags C3. Producer 5B9C..5BAA bytes:
F6 01 0D 5C 24 02 C6 FF F7 01 0D AA 00 A7 00.
At 5BA4 STAB 010D publishes count before ORAA 00,X at 5BA7
and STAA 00,X at 5BA9 publish bitmap. On the selected ordinary
non-saturated increment branch, two instruction boundaries allow
unmasked TOC1 entry with new count but old bitmap; two indexed
4-cycle instructions = 8 E cycles between store completions
(4 us at assumed 2 MHz). No CLI added or other code changed.
Caller and producer bytes checked. Need concrete full producer
trace (fault maturation, CCR and actual timer phase) and complete
ISO state reachability for physical proof.

TOC1 calls ISO dispatcher 1ABA at 1448. ISO state16 may validate
and build a service03 response inside this publication interval;
main resumes before next response page. If new bit is earlier
than the first page's last returned code, cursor already passed it.
This can omit a code in the current multi-page reply even after
bitmap update. This is a diagnostic consistency risk, not proof
of a fuel/ignition malfunction.

## Selected actual opcode test
verify_iso_dtc_publish_race.mjs, commit
579593312b3240b2b3408ae44c6a910901c5233b.
For each of four selected injector fault indices, enumerate all
C(44,3)=13244 triplets of other enabled emission descriptors.
Initialize count=4, only three bitmap bits set (interrupt
snapshot after count store); execute actual service03 first
page instructions; set pending bit (resume main); execute
continuation. Oracle: missing newly added code iff its index
is below the third already returned bit. All 52976 cases
match oracle; 51402 omit new code with empty second page,
1574 return all four. These are synthetic combinatorial counts,
not frequency/probability; not all fault combinations are
necessarily reachable together.

| New descriptor index | Cases | Omits new code | Returns all |
|---:|---:|---:|---:|
| 19 | 13244 | 13240 | 4 |
| 20 | 13244 | 13234 | 10 |
| 21 | 13244 | 13224 | 20 |
| 61 | 13244 | 11704 | 1540 |

Witness index21 (D58B), existing indices1/14/25:
expected 0340/1491/0201/0505. Page1 returns 0340/1491/0505,
cursor 19 hex, remaining 1. Main sets new index21 bit. Page2
returns no code, cursor A1, remaining 0. No out-of-bitmap read
in this witness. Different from prior injected erase case.

## Next decisions
Do not merge or patch yet. An enhanced-only fix to publish count
and bitmap coherently (preserve incoming I, do not unconditionally
CLI in shared IRQ callable routine) addresses this narrow race but
does not solve arbitrary bitmap changes between response pages.
A robust diagnostic snapshot/continuation bound or cancellation
must be evaluated independently, including RAM ABI, existing
enhanced code-space, stack/timing and response compatibility.
Keep ordinary engine operation and positive-gauge guard unchanged.
Full DTC/TOC1 timing and concrete full TOC1 traces remain open.
05293190AC bench AttributeError reported separately, predates user's
renames per report; no traceback or link to FCC established. No edits
to SBEC3/bench repository from this task. Batch CI only if needed.
