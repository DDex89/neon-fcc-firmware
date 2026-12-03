# Shared main-loop helpers and conditional CFG closure

Scope: selected JS cores executed on fetched C3 with old-byte-checked C4
and DTC cursor overlays; checksum adjusted, no independently computed
SHA, no Node CLI run, no CI, no hardware. No firmware change.

## Fault-history helper 5BDD

verify_main_shared_helpers.mjs (d638f013c8cbd98b50190bcdf327d24ecc40f4c1).
5BE0 scans X=001B..0022, at most 8 comparisons. 5BFA shifts X down
0022..001B, at most 8 iterations; Y-copy section for first three.
99 structural paths with X/Y-correlated bounds, 101..483 nominal E
cycles including RTS, excluding caller. Not full register execution,
not the ISO descriptor scan or packet publisher. No concurrency proof.

## Lookup helpers

FA9D 2D: Y loaded from unsigned count byte; DEY before exit test.
Prefix 24, endpoint tail 16, continuing iteration 17, interpolating
tail 66 E cycles. Count 1:40..47; 10:40..240; 255:40..4405.
Zero count and input exceeding first breakpoint can underflow Y to
FFFF; arithmetic upper envelope 65536 iterations /1114182 cycles
(557.091ms at 2MHz) assuming register progress and no external
interference; not a demonstrated execution or corruption scenario.
Raw immediate LDX + JSR FA9D pattern inventory: 161 occurrences,
160 ROM pointers, all nonzero counts 1..10; 1 RAM pointer 0101
at 7785. Pattern inventory does not prove instruction alignment,
reachability or all incoming paths; indirect and RAM-backed table
counts remain unqualified. Do not patch count-zero behavior yet.

B437: explicitly selected helpers B4A8/B4AC from header sign flag;
stack-held pointer reused for B47A/B490/B4A1. 256 overapproximated
branch paths (including independent helper selections, not all
correlated), 333..363 E cycles. No table dimension/edge safety proof
or full arithmetic regression. Other entry paths to B47A unresolved.

## ADC

NXP M68HC11E rev5.1 figure 3-3, p59:
https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf
E-clock ADC 32 E cycles per result, CCF after fourth=128. OPTION B9
selects ADPU=1, CSEL=0. Healthy, stable ADC assumed; actual ASIC,
clock, bus access phase and power-up not measured.
| Entry | Loop | Iterations | Body cycles | SEI-end to CLI-end | First read instruction-end after ADCTL write |
|---|---|---:|---:|---:|---:|
|E229|E230|14|124|117|105|
|E23C|E24B|10|109|102|77|
|E258|E26C|20 conservative polls|198 upper|191 upper|145 upper|
|E27C|E28F|10|117|110|77|
|E29C|E2AB|10|104 prefix|102|77|
Fixed-delay loops use INCA/CMPA/BCS 7 E cycles. E29C falls through
E2B7, not RTS. For E258 polling at 7 E cycles, 20 checks cover 128
cycles plus sample-phase margin, assuming conversion completes in
nominal time. No software timeout: if CCF never sets, no finite
bound from code alone, mask held. Do not confuse fixed-delay
ADRs read with CCF. E229 reads ADR2/3 after nominal 64/96; others
ADR1/2 after 32/64. No analog settling qualification.

## Rerun

audit_main_subloop_bounded_cfg.mjs (72963654524ac68bcb39b966129851414b22fcc6).
Two conditional CFG variants: general FA9D count-zero envelope;
ROM-local refinement when immediate LDX bytes directly precede JSR,
assuming that instruction executed and selected ROM count is valid.
The latter is a sensitivity bound, not validated incoming edge
provenance. E258 healthy ADC bound 65..198 (lower is one poll, not
physically guaranteed). Reused local nominal opcode table. Results:
| Root | Old closed/total | New closed/total | ROM-local conditional E cycles |
|---|---:|---:|---:|
|Main|14/55|32/55|open|
|A|3/5|4/5|open|
|B|3/5|5/5|325..4506|
|C|3/9|7/9|open|
|D|4/4|4/4|186..230|
|E|2/2|2/2|133..170|
|F|3/16|13/16|open|
|G|4/5|5/5|227..1201|
|H|5/5|5/5|213..257|

General variant B max 2232645, G max 4457479 E cycles, dominated by
unqualified zero-count envelope, not realistic measured CPU time.
Closed means structural under listed assumptions, not WCET or actual
execution. Main 23 direct calls remain open; A CCD indexed call 45F9;
C loop 5FD9; F loops 248D,24F7,6508,6530. Other Main blockers include
AIS/DRB dispatches, shutdown recursion, other lookup entry paths
and fault loops. Need prove actual table provenance, qualify remaining
loops and indirect targets, rerun complete main, mask and COP model.
No firmware, priority, watchdog or calibration changes; guard retained;
AIS/RPM separate; no BIN/XDF, no CI.
