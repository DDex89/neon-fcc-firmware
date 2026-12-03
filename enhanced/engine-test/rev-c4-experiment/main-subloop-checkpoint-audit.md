# Main / subloop CFG, dispatch and COP checkpoints — 2026-12-03

Scope: JS cores executed in analysis, no independent Node CLI or CI,
no hardware/full CPU execution. Main direct-call CFG evaluated on C3
with old-byte-checked C4 and DTC cursor overlays and checksum adjusted.
No independently computed SHA. Dispatch and local masks tested on
fetched C3 machine bytes, outside recorded patch areas.
No firmware, original source or calibration modification.

## Direct-call coverage
audit_main_subloop_cfg.mjs (852dddf67d6ccd3b91327bdbbb409db6f33ad73e).
Conservative acyclic direct-call CFG summaries, both conditional
branches except CONFIG2=80 subloop C branch at 93DE, fixed COP helper
105 cycles. Calls with unknown indirect target, loops, decoder or
state issues have no finite bound. Timings use existing nominal cycle
table, not measured. No asynchronous delivery, register-state
correlation, full stack/return validation or hardware waits.
Top-level call inventory includes the optional C call even when
CONFIG2 bit5 is clear; "closed" means closed acyclic CFG, not complete
register execution. Local skeleton cost includes all listed opcodes
even optional ones; it is inventory, not a guaranteed minimum.
| Root | Closed/direct calls | Local skeleton cycles | Closed root min/max E cycles |
|---|---:|---:|---:|
| MainSubLoop 92D9 |14/55|386|unresolved|
| A 93A1 |3/5|35|unresolved|
| B 93B1 |3/5|35|unresolved|
| C 93C1 |3/9|68|unresolved|
| D 93E4 |4/4|29|186/230|
| E 93F1 |2/2|17|133/170|
| F 93F8 |3/16|101|unresolved|
| G 9429 |4/5|35|unresolved|
| H 9439 |5/5|35|213/257|
Root costs include RTS, exclude caller JSR and dispatch. D/E/H
bounds cover direct branch graphs only. Main has 33 SEI /41 CLI
distinct sites in explored direct-call graph (not all dynamic,
not exhaustive). Includes shutdown branch and error handling.
Recurring blockers: 5BE0/5BFA descriptor search, FAB0 table scan,
B47A indexed interpolation, E230/E26C/E24B ADC loops, AIS, CCD,
DRB dispatches and shutdown paths. Prioritize these rather than
assign arbitrary caps to every loop.

## Scheduler
verify_main_dispatch.mjs (a44e096df4e1d5128823004afd815cba287c01fa).
Execute selected opcodes 9282..929F, JSR target treated as opaque
return, all 256 request masks, verify selected least-significant
set bit, clear only that bit, balanced local scratch stack. Actual
table starts 92C9, base operand 92C7 with 1-based index. 92C7 is
a BRA, not first table entry. No pending request 180 cycles;
A..H 57/78/99/120/141/162/183/204 cycles incl indexed JSR, excluding
subloop body. The request generator at F895 uses (old XOR new)&new
OR into 0150, new=(old+1)&FF. Simulate 4096 completed passes,
initial counter/request zero: each request served same pass, no
coalescence, 16 no-request passes, zero pending at end. A..H
2048/1024/512/256/128/64/32/16 services, gaps 2^1..2^8 passes.
Wall periods depend on completed main passes, not a separate
timer. No proof of asynchronous mutations or delayed/nonreturning
subloops. Nominal 10.752ms per pass: 21.504ms..2.752512s.

## COP prefix and local masks
verify_main_checkpoint_masks.mjs (582d82c9ed5f84fc9b88a5587d95321c5dd1ba7c).
Actual C3 selected acyclic paths, nominal instruction-end timings.
Main entry 92D9 to HPRIO write 6745 +51 E cycles, COP55 92E0 +140,
COPAA 92E3 +144, external heartbeat write 92EB +154.
InitPeripheralRegisters body 125 cycles incl RTS. No entry I-state
qualification; HPRIO PSEL write accepted only with I=1. First and
later pass potentially differ. No ISR latency or peripheral model.
Measured from end of SEI to end of matching CLI in local CFG:
| Pair | E cycles |
|---|---:|
|92EE..92FC (two overflow helpers)|88..127|
|9375..937B (warm signature)|9|
|F895..F8C1 (request generation)|34..72|
|ACCD..ACD7 (subloop E)|15..17|
|AE10..AE1B (subloop H)|15..17|
|F8E9..F909 (DRB)|10..50|
|F90B..F966 (DRB)|8..118|
|F96B..F98F (DRB)|8..53|
Local branches are overapproximated; not full-program largest
mask window. This does not include IRQ entry/exit, bus phase,
CLI latency, or pre-existing masked state.
Second main COP call 9348; starts all eight subloops. Conditional
P0 service remains separate. Full intervals between COP checkpoints
cannot be calculated from this partial closure.

## Next
Resolve common table and fault-descriptor loops with actual
bounds, ADC readiness and dispatch targets, then rerun all roots.
Trace actual I-state across reset/main, complete mask windows,
COP interleavings, full main timing. No change to watchdog, guards,
priority or scheduling; C4 experimental only; AIS/RPM separate.
