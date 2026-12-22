# FCC O2/Adaptive live-target collisions and isolated control-flow regression — 2026-12-04

Research ID FCC-HC11/5007033/O2-LIVE-TARGETS-03. Follow-up to [O2-ADAPTIVE-02](FCC_O2_ADAPTIVE_AUDIT.md). FCC pre-audit revision a2f85e47d967e9a296fee8c83167ae7dc4d22922. Existing HC11 CPU blob 3241b45cd916e8f2bf5071e557d1d1a8d2634ccc. No heater/OC1/ADC/Link duplication, EEPROM deferred. Read-only firmware investigation.

## Second inherited live entry: 4C68

OEM 12_o2_closed_loop.asm: 4C66 STAA AF; 4C68 RTS. RevC/C1 hook overwrites 97 AF 39 with JMP O2Write; C1 onward 7E DF 8F. Two still-live relative branches BMI 4C43 (2B 23) and BHI 4C64 (22 02) target 4C68. The first rejects a negative new trim while 73.2 set; the second rejects excessive secondary-air trim against 04B2 and CCE8. Both now execute operand 8F as XGDX, fall through into DetermineRampCellFromRPMandMAP at 4C69, and return after 4CA8 instead of RTS. Not just an arithmetic defect: AF stays unchanged, but A/B/X may change. Prior O2-FEEDBACK-01 only asserted AF and therefore did not detect the collision. Do not reclassify its numeric results as ABI verification.

Actual source-reference Alpha (published provisional Alpha 248750deaa471a466f95bb2b6dc68ac8573b293ca7693311614812809f9094f9, relevant suffix matches OEM source; not whole OEM image) versus C3, initial X=1234,Y=4321:
- negative inhibit AF=FF, delta=FF: Alpha A=FE B=80 X=1234; C3 A=DD B=DD X=FE96; AF unchanged FF, returns in both cases.
- secondary-air inhibit AF=0, delta=7F, 0112.2 set, 04B2=0: Alpha A=7F B=7F X=1234; C3 A=01 B=01 X=7F95; AF unchanged 0. Actual trace reaches 4C68->4C69->4C6D->4C71->4C73->4C9F->4CA4->4CA5->4CA7->4CA8. No claim of downstream engine error from register changes alone.

Both branches and hook bytes identical in C1/C2/C3 (fetched), C4/C4+DTC/latest composite (reconstructed in memory using exact original byte checks, same previously verified image identities). All six negative-inhibit witnesses execute erroneous path and return A=B=DD, X=FE96. ROM sums33. RevC builder shows same overwritten span; RevC BIN not executed. P0 control-flow/ABI defect; whole caller liveness and hardware timing open.

## 4D2F normal predecessor composed witness

On unmodified composite, selected sequential actual calls 4D8B then 4CA9: prior cell0 or13, throttle open or closed, RPM70, MAP155, idle target23, valid BARO200/MAP16=180, PW0113, AF1, no inhibition. Selector changes cell to5 or7 and resets B8 from FF to0. Set selected cell42; immediately execute update with short timer. All four original paths reproduce ROM write A600, I=1, no BA publication. This demonstrates the producer's own timer reset can reach defective branch, with supplied admissible state; not a continuous full Main/IRQ trajectory. No arbitrary pointer corruption required.

## Isolated control-flow repair experiment, not a candidate BIN

Repair direction for 4C68: both rejecting branches redirected to existing standalone RTS at 4C1E. No change to normal O2Write pressure guard. 4D06 original BCS/STA B8/CLI block replaced in test memory with JMP to a small split helper; carry-set performs CLI and jumps 4D30 (readback), carry-clear stores B8, CLI and jumps 4D0B (normal update calculation). The guarded store at DF79 is unchanged. No additional stack pushes for helper.
**Placement warning:** E14E chosen only for isolated CPU test memory; it is FF-filled but belongs to LE140 diagnostic/data table in src/cal/5007033.asm. No release allocation approved; filling it could change table semantics. A blank-byte test and absence of overlap with 145 manifest entries do NOT prove safe cave ownership. Do not create an engine/bench BIN from this fixture. Select independently proven space or redesign without cave before any actual integration.

In-memory delta: 20 different bytes including FF50 checksum, sum33, no overlap with named calibration manifest. Existing exact C3 source and selected Alpha reference. [Standalone reproduction wrapper](../tools/probe_fcc_o2_live_targets.mjs), b1f617638266e6521a78570d25a3587accd0a518, accepts two hash-pinned input files, never writes a BIN. JS test core executed in session; saved Node CLI not independently launched.
- 5880 adaptive comparison cases: all14 cells x two throttle states x every timer0 through threshold+1 (8/9 thresholds) x five old cell values (00,7F,80,FF,2A) x four AF values (00,80,7F,FF). Compare cell/BA/B8/AF, successful return, SP and I=0 against Alpha. Zero mismatch. Not complete A/B/X/Y/CCR equivalence for all adaptive paths; full guarded/redirect/IRQ cases open.
- 65281 rejected feedback comparison cases: exhaustive prior/delta pairs filtered by rejecting conditions (32896 negative,32385 secondary; CCE8=0, 04B2=0). Compare AF and full A/B/X/Y/SP/PC/CCR with Alpha. Zero mismatch.
- 142322 assertions total on above paired matrices, zero mismatch. Additional four composed composite fixture traces after repair all return I=0, SP04FF, BA=42.
- No IRQ accepted during tests; no physical ROM bus behavior modeled, no whole-ROM executable qualification.

## Preliminary patch-window incoming-target inventory

Read C1/C2/C3 builders, C4 stack/DTC/ISO-Y patch tuples and source labels. Screened 51 selected overwritten hook windows (not every assembled cave/data span). Seven actual interior OEM labels after correcting 5FEF boundary: 4C68,4D2F,8058,8D03,5FEE,F88F,F895. Screened 1042 annotated pointer-word locations against selected composite window interiors; no target there. Not complete relative decoder or all computed targets. Source-specific disposition:
- 4C68 and 4D2F are live defective relative edges as above; no integrated fix.
- 8058/8D03 are known live RTS collisions already restored by C4; reuse control-flow-audit.md evidence.
- 5FEE original internal branch comes from 5FDF block itself, replaced by FaultMask JMP FED8; no other symbolic caller found; not universal indirect closure.
- F88F/F895 internal labels of IncrementLoopCounters. C4 moves SEI to F88C and branch from F890 to F896 (bytes 27 04); original internal branch moved with it, no other symbolic caller found. Do not flag solely because old labels are inside patch.
- 5FEF first byte of next function is outside exact 16-byte hook ending at 5FEF exclusive; unchanged. Initial coarse scan used length17, corrected using actual builder old byte count.
No new claims for unlabelled code entries, raw word false positives, relocations, unresolved computed jumps, or cave ownership. Continue source/decoded incoming-edge inventory and exact composite ABI before any new build. Current O2 remains open, P0 repair verification conditional only. No working firmware/calibration, CI, hardware or distributed binary changes.
