# C4 DTC cursor guard — isolated machine-code experiment

2026-12-03. No default C4 builder change, no firmware release, no CI requested.
C3 BIN fetched by exact repository path (60,928 bytes); reconstructed C4
using 22 old-byte-checked build_stack.py patch tuples and checksum repair.
C4 SHA is asserted by the new Python builder but not independently hashed
during this JS reconstruction. No Python/Node CLI execution or hardware test.

## Overlay

build_dtc_cursor_experiment.py (7d6bedc96f3e55c51ce00072b66a010002057771).
1F79 JMP 8A04 replaces BNE/TAB. Helper preserves B and uses existing
LDAB flags for continuation; first-page zero count exits with zero
payload, continuation cursor >= A0 clears 049A and exits, valid paths
jump to 1F7C or 1F91. 2022 JMP 8A1D replaces CPX/BCC/BRA;
helper tests X >= 0149, clears remaining through shared exit 8A17 or
returns to 1FEA. No additional stack or persistent RAM. 33 bytes in
8A04..8A24 of 38-byte former crank MAP filter region documented in
enhanced/docs/transient16.md. 89FF JSR DE4E / BRA 8A2A skips filler.
No raw absolute JSR/JMP into 8A04..8A29; two raw relative matches are
operands (89C9 inside F6 BC 26; 8A03 displacement of BRA).
Other raw word hits not fully classified; no comprehensive indirect
entry or indexed reader proof. AIS gap 6E3D..6E58 separate.
44 changed bytes including checksum repair; all 145 manifest ranges
and vector bytes unchanged, checksum 33 hex. Existing injector guard
code not edited. Default C4 and published BIN/XDF unchanged.

## Selected machine instruction tests

verify_dtc_cursor_experiment.mjs (98d295ff475ba956cda2e7622017abdeda8ed0ae).
Executed JS core on reconstructed C4 and private patched bytes:
195840 continuation fixtures (all 256 cursor, 255 nonzero remaining,
three bitmap patterns), zero index-oracle/guard disagreements,
maximum observed 1151 E cycles; 16277 stable pages (all single,
double, triple sets plus full mask set), zero code/cursor/remaining
disagreements, maximum observed 1399 cycles, added 11..38 cycles.
Local explicit data stack peak 4 bytes, no added stack from hooks.
Zero-count dense bitmap fixture exits in 58 cycles, no reads or codes.
Interpreter compares nonzero DTC words, not full raw packet/CCR;
checksum code not executed in selected page tests. Inconsistent
partial page compaction and inter-page changes remain separate.
Atomic producer patch NOT included.

## Conditional full TOC1 CFG with DTC summary

verify_toc1_dtc_summary_timing.mjs (7b4f17440cd83dead635f48c5b101a6cfddd0557).
Inherited CFG resolves ISO16/17 and PID targets, allows previously
excluded DTC dispatch and continuation, replaces DTC body at 1F62
with conservative source-level 2190-cycle summary (2150 prior estimate
+40 guard allowance), goes to actual checksum at 1F17. Rest of CFG
uses original nominal timing, shared wait and loop caps.
Executed JS core on patched bytes. Max E cycles including nominal
IRQ entry and RTI, by frame:

| Frame | ISO16 | ISO17 |
|---|---:|---:|
| None | 4261 | 4033 |
| Short | 4612 | 4384 |
| C | 4867 | 4639 |
| CCD | 4941 | 4713 |
| Register | 4915 | 4687 |

Next own compare 3839..3842 E cycles; largest conditional upper
estimate exceeds earliest match by 1102/874 cycles (551/437 us at
2 MHz). Even no-frame upper estimates exceed earliest match.
NOT a concrete overrun witness, measured WCET, or proof of physical
missed capture. Branch combinations may be infeasible and body bound
loose; min values in CFG not useful as DTC minima. Need tighter
state-aware DTC bound and concrete whole-handler instruction traces,
peripheral events/companion waits and IC3/TOF scheduling. Do not
integrate default C4 until timing, full packet, producer atomicity,
indirect-entry, stack and current-SHA regressions are qualified.

Reproduce locally from repository root:
python3 enhanced/engine-test/rev-c4-experiment/build_stack.py --bench-only --out build/c4-stack
python3 enhanced/engine-test/rev-c4-experiment/build_dtc_cursor_experiment.py --bench-only --out build/c4-dtc
node enhanced/engine-test/rev-c4-experiment/verify_dtc_cursor_experiment.mjs build/c4-stack/5007033-FCC-Enhanced-C4-STACK-EXPERIMENT-NOT-ENGINE-READY.bin build/c4-dtc/5007033-C4-DTC-CURSOR-EXPERIMENT-NOT-ENGINE-READY.bin
node enhanced/engine-test/rev-c4-experiment/verify_toc1_dtc_summary_timing.mjs build/c4-dtc/5007033-C4-DTC-CURSOR-EXPERIMENT-NOT-ENGINE-READY.bin

No published binary, no engine approval, no CI requested.
