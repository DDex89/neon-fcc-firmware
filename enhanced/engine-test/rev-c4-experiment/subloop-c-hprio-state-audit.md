# SubLoop C I-state correlation and HPRIO — 2026-12-04

Research ID FCC-C4/5007033/C-HPRIO-01. Reconciled central registry
before work; CPU16 deltas do not supply HC11 addresses/flags.
Selected JS cores executed on reconstructed C3 + C4 stack + DTC
cursor + temperature sentinel + ISO Y reload. Old-byte checks,
checksum adjusted. No independent full-image SHA/Node CLI/Python
run, full CPU execution, hardware or CI. No firmware changes.

## Eliminate the false masked return from C
Previous foreground graph admitted I=1 at 93E3 from entry I=0.
Extracted witness: 93CA -> E23C ADC -> E256 CLI, 93D0 -> E435
charge limp-in -> E466 JSR 5FC3 -> 5FD7 -> FED8 -> FEED BEQ
FEEF bypass -> return E469 -> 93E3. Two impossible independent
branch choices: timer zero at 5FC7 then carry at 5FD2 for code1;
and mask80 at FEED. Actual C callers E3BA (LDAA #02 at E3B8),
E466 (LDAA #01 at E464). Signature checked whole 5FC3..5FDF,
FED8..FEF4, both call sites, E256 CLI and CONFIG2=80 gate93DE.

[audit_subloop_c_hprio_state.mjs](audit_subloop_c_hprio_state.mjs),
commit f4d0fb690963da67e0db37b50e68d1b64c384028, reuses existing foreground stack graph and
adds timer-argument constraints; rejects unexpected C caller.
8192 input cases (16 low-nibble codes x256 timer bytes x2 I states).
32 expiry cases; mask80 iff code8 and timer F8 (two I inputs).
For code1/2, 1024 fixtures; four expiry combinations, mask01/02,
zero unexpected I changes. The timer zero path cannot carry.
This is opcode-anchored arithmetic/branch modeling, not full
machine execution. Matching code retains I; mask80 intentionally
keeps I=1. No modification of the actual reset-error routine.
C graph 1475 states per initial I, exit I=0 in both cases,
zero unresolved transfers/stack issues in selected graph, peak11.
Other main/subloop roots unchanged: main entry0/1 -> exit0;
all A-H entry0 -> exit0. No-subloop and pacing 92A1..92C6
do not modify I. By induction selected ordinary passes remain I=0.
ADC completion, valid stack, idle diagnostics, prior graph
constraints and no asynchronous corruption are required.

## HPRIO writer review and existing device model
Source searches for HPRIO, 103C, 3C,X/Y identify three named
fixed-base writes, all X=REGS=1000:
- Normal Reset 8E08 STAB 3C,X with B=22, I=1.
- Trap common path 8DC7 STAB 3C,X with B=22, I=1.
- Main initialization 6745 STAB 3C,X with B=2B; entry I=0
  in selected normal passes, therefore PSEL write ignored.
Prior reset graph establishes I=0 at first main entry via ADC CLI.
Under documented HC11E PSEL write-only-while-I-set semantics,
PAI (PSEL2) remains promoted in these normal passes. OC1 (PSELB)
is not promoted by the ordinary Main write. Do not extrapolate to
arbitrary diagnostic writes, corrupted pointers, unexpected IRQ,
different firmware/calibration, MCU variant or abnormal boot.
Named direct/fixed-base source writer inventory only, not global
proof of every indexed write to peripheral range.

Existing ECU-Test-Bench tools/probe_fcc_audited_timing.mjs
irqDevice already gates writes103C on CCR.I, preserves upper mode
bits; pendingVector uses PSEL. Do not duplicate scheduler.
Existing deviceChecks tests masked write; add ordinary Main
write acceptance/readback and PSEL trace to exact-image replay
only if not covered by further bench work. No new dynamic run.
PAI-first is now primary selected normal scenario; OC1-first
retained as sensitivity/abnormal profile. Hardware readback and
actual timing remain unqualified.

## Next
Use central warm boot/shutdown reports as reference; check only
C4 delta and trap/retained BARO, reset masks and preservation.
Then exact-image adapter in ECU-Test-Bench, actual COP 55/AA
interleavings/expiry, stack and timing. Active DRB, global
RAM aliases, DTC atomic, full regression and hardware open.
No new optimization, CI, BIN/XDF, working ROM or OEM changes.
