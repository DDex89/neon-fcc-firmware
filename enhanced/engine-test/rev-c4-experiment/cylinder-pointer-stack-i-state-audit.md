# Cylinder pointer, IRQ and foreground stack / I-state — 2026-12-04

Scope: selected JS cores executed on fetched C3 with old-byte checked
C4, DTC, temperature sentinel and ISO Y reload overlays; checksum
adjusted. No independent image hash, standalone Python/Node CLI,
full CPU/peripheral execution, hardware or CI. No executable working
firmware/OEM/calibration edits. Conditional target sets and prior
idle-DRB/key-on branch assumptions retained.

## Last index write 8041

verify_tic1_cylinder_pointer_provenance.mjs
(67e14a0e60c05a5af1dd905843b16ba216d16ae4).
2584-node selected TIC1 graph: cut at 7F35 leaves 2440 nodes and
8020 unreachable. 7F35 loads FB=1, X=822D+RAM0449, B=10;
comparison loop 7F45, on mismatch CLC/ROL FB, ABX, CPX826D/BLO.
Successful match exits at7F56. The 104-node suffix to8020 or
known exits has no call/indirect transfer or FB write.
65536 counter/pattern fixtures; 352 matches, 65184 no match.
Successful FB values1/2/4/8 counts256/48/32/16, max4 comparisons,
zero invalid pointer offsets after maskFE and special8->6.
0430/0428/0424/042C destination words, no protected overlap.
49152 comparisons outside 822D..826C for raw counters>=64;
not a physical reachability/probability claim. Even those inputs
cannot generate invalid 8041 address in this selected model.
CrankEventCounter normal evolution/selection accuracy still open;
do not equate all out-of-range raw inputs with corruption.
Assumes no nested IRQ or other asynchronous FB writers, fixed
ROM and selected call graph. This resolves last selected explicit
indexed write; large IRQ205/205 (OC1 81, TIC1 124), small IRQ14/14.
Whole-program alias/stack safety still conditional.

## Normal IRQ stack

audit_irq_stack_depth_cfg.mjs
(cd3c91f212c769b4251d0fd842165e511b00b362).
Tracks call/return context and depth incl 9-byte hardware frame,
push/pop/INS/DES, both branch paths, conditional dispatch sets.
Three apparent RTS mismatches traced to intentional nonlocal return:
8D7B PULX / JMP 8C87 discards 8D1F return address (8BF6,8C37,
8C6D). audit_irq_stack_nonlocal_return_cfg.mjs
(d095f9d844a053cadaaa5da8a899ea6cf2a58523) qualifies discarded
frame by actual caller JSR bytes and depth, zero residual errors.
audit_irq_masked_stack_cfg.mjs
(cdc1e743833632db4c4deaa22871af747463d37f) restricts FEE8 using
FED8 saved I bit (IRQ entry I=1; TPA/PSHA/SEI, PULA/BITA10/BNE),
all selected normal paths no CLI/TAP with this condition. No
arbitrary CCR/stack corruption, unexpected vector or reset model.
| IRQ | states (masked) | peak bytes incl hardware |
|---|---:|---:|
| PAI |48|9|
| PAOV |6|9|
| TOF |8|9|
| OC5 |37|9|
| OC4 |15|9|
| OC3 |37|9|
| OC1 |1889|22|
| IC3 |10|9|
| IC2 |180|11|
| TIC1 |3346|28|
5576 states total; structural bounds, not measured execution.
OC1/TIC1 peak B4F0; Y reload no extra local peak. All selected
RTI returns at original nine-byte hardware frame, no unresolved
stack imbalance. No proof of actual memory bus or frame contents.

## Main/Subloop stack

audit_main_subloop_stack_depth_cfg.mjs
(ffb9d43adeada8de6e69d30330b6e02a390ab680).
Includes caller 2-byte return, conditional idle DRB and previously
resolved dispatch tables, all other branches overapproximated;
loops joined by exact PC/depth/call-context state. Main dispatcher
9280 BSR, scan PSHA/PULA balanced before indirect JSR; no retained
scan byte at subloop entry. Stack base SP04FF, designated bytes
04C4..04FF (60 bytes), no abnormal boot or DRB downloaded code.
| root | states | peak bytes |
|---|---:|---:|
| Main 92D9 |30637|20|
| A 93A1|507|11|
| B 93B1|1124|16|
| C 93C1|902|11|
| D 93E4|52|4|
| E 93F1|29|4|
| F 93F8|2436|11|
| G 9429|376|8|
| H 9439|49|4|
All selected returning paths have balanced stack. Peak main at B47A.
audit_main_stack_i_state.mjs
(b9cc60a72cb0973f4b96894015e1738f33e16fda)
adds entry/exit I and saved-I guard, no unresolved issues. Main
unmasked peak20, F unmasked peak11. Under nonnested normal IRQ
and selected main paths, conservative sum main20+TIC1 28=48
bytes, SP04CF, 12 bytes remaining (20% of60). Main+OC1 42,
18 remaining; F+TIC1 39,21 remaining. Not correlated actual
high-water, not guaranteed headroom for other diagnostic modes,
reset/trap, future patches or arbitrary state. No change to stack.

## Subsequent HPRIO state

Main root entry I=0/1 returns I=0 in both cases, HPRIO6745
write sees original entry I (before CLI92DC). From I=0:
A/B/D/E/F/G/H return I=0 only; C returns I=0 or1 in structural
graph (not yet proven feasible). No-subloop and pacing don't
change I. Thus first normal pass after reset I=0 (prior evidence),
but cannot assert PAI remains promoted forever: C might leave
I=1 and next Main write2B could be accepted, then CLI clears I.
Need trace precise C branch and actual HPRIO writer state,
verify MCU hardware and readback. Continue both priority profiles
until that is closed. No elapsed IRQ/COP timing or 8000rpm approval.

## Next
Trace C I=1 witness/feasibility, HPRIO writers, complete stack
and scratch/alias invariants across active diagnostic and reset
paths. Then P0 COP/heartbeat interleavings and elapsed Main/F
pacing model, DTC atomic publication, complete latest-image
regression and bench qualification. ISO Y reload still isolated,
cave/ABI coexistence open. No changes to working ROM/OEM/cal,
no CI or published BIN/XDF, AIS/RPM separate.
