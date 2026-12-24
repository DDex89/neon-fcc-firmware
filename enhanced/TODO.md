# FCC Enhanced — TODO

Short list of what is open and what waits for the owner: [TODO.md](../TODO.md). This file is the research log.

## OEM Bugfix (2026-12-24)

- [x] Separate build for all 17 originals with seven repairs, no new function, no calibration change: [oem-bugfix](oem-bugfix/README.md). Answers the open question below which race candidates become OEM Bugfix items: the two confirmed ones, `$00C9` and `$00B0`.
- [x] The simulator now follows the rule already written down here (HPRIO: PSEL can be written only with I = 1), which it did not before. Finding 3 and the C4 numbers were measured again.
- [x] Repairs moved into C4 (`build_fast_experiment.py`). C4 had solved the knock race and the I/O pointer of service `$03` itself; added were `$A4`, `$14 $4B`, the idle delay race and code 53.

## OEM Fast (2026-12-24)

- [x] Curves, maps, 16-bit scaling, five filters and two cylinder searches rewritten with proven equal results: [oem-fast](oem-fast/README.md). Main loop at 6000 rpm 20 instead of 35 ms, C4 25 instead of 44 ms.
- [x] 8.5 KB of OBD-II monitor code that 5007033 contains but never calls are the ROM reserve of C4 ([list](../docs/en/free_space.md#rom)). The first 265 bytes from `$9881` are in use.
- [ ] Watchdog pulse in the crank interrupt (35 us) and alternator pulse in the tick (45 us) are waiting loops. Measure on the hardware what they must be.

## C4 on the whole controller: atmospheric parity (2026-12-24)

- [x] C4 run from reset in the simulator with the checks of the original: 44 of 46, direct comparison 12 of 26 (numbers measured again after the HPRIO correction of the simulator). Causes found and repaired in the top layer: 46 of 46 and 26 of 26. [Report](engine-test/rev-c4-experiment/atmospheric-parity.md).
- [x] Settles these older entries for an engine without boost: distinguish atmospheric BARO from warm-reset manifold vacuum (original standstill reading restored), strict C2 command lockout as normal fuel strategy (limit is now 111.6 kPa absolute), missed commands (counted in the simulator), reconcile the fuel/WOT/spark seam (moved out of the atmospheric range).
- [x] Processor time: up to 5 points more than the original at 6500 rpm, main loop 95 instead of 48 ms. Solved by OEM Fast, see above.
- [ ] Before boost: BARO must not follow MAP upwards, a failed MAP sensor must cut the fuel, step of the boost axis at 124 kPa, real boost tables, usable knock threshold.

## O2 branch targets: Rev C to C3 withdrawn (2026-12-23)

- [x] Both P0 collisions ($4C68, $4D2F) confirmed in the published Rev C, C1, C2 and C3 bytes; READMEs marked do not run. First Alpha and both 255 kPa images checked: not affected.
- [x] Repair integrated as the top C4 source layer (22 bytes, no new ROM, RAM or stack) and compared with the original 5007033 as the oracle: 224,256 cases, no difference except carry, which the caller does not read. [Report](engine-test/rev-c4-experiment/o2-branch-targets-repair.md).
- [x] All images decoded for branches into overwritten code with [check_overlay_targets.py](tools/check_overlay_targets.py): only the two O2 windows and the known $8058/$8D03 returns; repaired C4 has none. Run it before any new BIN.

## Main release: 255 kPa absolute

Main B4CC profile is capped at 621 legacy pressure counts (254.70703125 kPa nominal, displayed as 255 kPa by standard Mode 01 PID 0B). 255 kPa is the diagnostic encoding limit, not an operating boost target. Sensor transfer function and independent protective cutoffs must be established before engine use. Keep original Mode 01 dispatch and supported-PID bitmap unchanged; no extended PID or custom scaled diagnostic in this release.

## Main verification

- [x] Static pass 1: corrected bit-mask semantics, reset initialization and legacy simulated MAP transfer. See [verification report](docs/verification_pass1.md).
- [x] Smoke assembly and automated ROM-diff/checksum validation; full build regression passed. See [CI verification](docs/verification_ci.md).
- [x] Execute selected actual ROM instructions on both 255 kPa builds; 28,230 cases passed. See [opcode verification](docs/verification_opcode.md).
- [ ] Full listing/control-flow audit, ISR timing/nesting and hardware bench validation. The current isolated interpreter is not a full ECU simulator.
- [ ] Instruction-level register/CCR, interrupt deadline, stack, fault/recovery and scanner tests.

- [x] Publish two hash-verified pre-alpha images for isolated ECU bench testing, with risks and test instructions in [test-binaries](test-binaries/README.md). No live-engine release.

## Engine validation preparation

- [x] Separate stock-scale ABI baseline assembled; 4,608 differential instruction comparisons passed: [engine-test](engine-test/README.md).
- [ ] Actual bench waveform, timing, stack and fault validation before any engine run.
- [ ] Obtain exact engine/ECU, MAP sensor and fuel-system data; develop separately calibrated 255 kPa candidate.

## Alpha six-point audit (2026-11-30)

- [x] Instrument and rerun 14,115 selected actual-ROM tests with instruction-cycle and isolated stack accounting; [audit results](docs/alpha_six_point_audit.md).
- [x] Reproduce O2 decision at boost with WOT clear and quantify 255/256 MAP table seam across 256 RPM coordinates.
- [x] Inventory 170 stock direct MAP references and identify knock threshold saturation and clipped legacy load consumers.
- [x] Verify original XDF write spans and finalizer mutations; add separate matched 145-entry Rev B XDF and manifest for unchanged published Alpha BIN.
- [ ] BLOCKER: explicit pressure-aware open-loop, adaptive update/consumption gating and state transition tests (do not globally force WOT).
- [ ] BLOCKER: reconcile fuel/WOT/spark/MAPFAC seam; validate effective final scheduled outputs across transition.
- [ ] BLOCKER: validate knock sensor background/threshold and detectability; OEM DLTKNK=254 plus background saturates to 255 for 5007033. Do not guess replacement thresholds.
- [ ] Resolve remaining indirect and derived MAP consumers, complete actual ISR timing and full-stack bound; hardware and TunerPro GUI verification outstanding.
- [ ] Generate and test a new separately identified Alpha candidate before replacing or promoting any published image.

## Alpha Rev C candidate (2026-11-30)

- [x] Publish a separate exact-hash 5007033 bench candidate with pressure-aware O2/adaptive gates, retard-only spark seam, WOT and effective MAPFAC transition, and saturated knock-threshold cut guard. [Rev C package](engine-test/rev-c/README.md).
- [x] Run 34,912 selected reference/candidate actual-opcode cases, verify matched XDF/manifest and finalizer after an edit; [CI](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46365842565).
- [ ] Complete whole-controller feedback-state/ISR validation, hysteresis and stale modifier analysis; do not treat selected entry-point tests as full control-loop verification.
- [ ] Validate actual knock detection, background and sensor calibration; saturation guard is only a protective lockout.
- [ ] Optimize added lookup costs; prove whole-ECU ISR deadlines and stack bound. Resolve remaining legacy MAP deltas and PTE transitions. No live-engine approval.

## Rev C1 (2026-11-30, withdrawn 2026-12-23)

- [x] Promote the independently regression-tested [Rev C1 package](engine-test/rev-c1/README.md) as the current 5007033 isolated-bench Alpha. Keep original Alpha and Rev C hashes as superseded references, not distribution candidates.
- [x] Optimize transition row interpolation; verify original rounding including extreme edited cells. Add pressure-aware feedback latch, non-WOT PTE floor and full-width signed crank MAP delta. No new RAM addresses allocated.
- [x] 56,303 selected actual-opcode reference/candidate cases passed; finalizer validates C1 seam invariants and matched BIN/manifest; [CI](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46367202391).
- [ ] Resolve stale published slow fuel-modifier state between main-loop and crank; audit indirect RAM aliases and remaining derived clipped MAP consumers.
- [ ] Complete full-controller ISR timing/nested stack analysis (C1 adds work to crank path despite faster main-loop interpolation); physical bench and TunerPro GUI verification outstanding.
- [ ] Characterize knock sensor/background and verify detection on hardware. Saturation lockout remains active; no assumed knock calibration. No engine approval.

## Deferred: 3-bar absolute and beyond

Standalone archived ASM: [Future Experiment — OBD16 extended](experiments/obd16_extended_future.asm). It is deliberately excluded from the main builder and CI; it is an alternative to code/obd16.asm, not a second include.

Previous experimental native OBD16 integration is preserved in Git at [4207ff7](https://github.com/DDex89/neon-fcc-firmware/tree/4207ff773d7398c40beeb7fd26b8b0de8c589e31/enhanced), including its dispatcher, PID 33/87 handlers, builder and documentation. This is a source checkpoint, not an assembled/validated release.

- [ ] Establish a verified 255 kPa baseline (assembly, ROM placement, instruction/CCR and stack tests, bench diagnostics).
- [ ] Add an explicit separate 300 kPa build profile; do not change the main profile. Validate the real sensor's ADC transfer curve, electrical limits and headroom; do not equate sensor saturation with a safe cutoff.
- [ ] Lift the main build cap only in the separate experimental configuration. Existing MAP16, 24-bit fuel arithmetic, pressure protection, boost axis, and Q11.5 history were designed with wider internal ranges; recheck actual arithmetic, table boundaries, diagnostic coherence, faults and protection against the chosen range. Recalibrate against real sensor/engine data; never reuse synthetic bench fixtures as engine calibration.
- [ ] Keep standard PID 0B in actual absolute kPa, saturating at 255. Never silently halve its value.
- [ ] Evaluate extended diagnostics only as a separate option: restore standards-based PID 87 and the required supported-PID pages if the existing scanner actually supports them. PID 33 may be useful for BARO if supported. Verify the previously experimental dispatcher and response length against actual ISO transport before enabling.
- [ ] Alternative for legacy dataloggers: explicitly named proprietary read-only channel, preferably via an existing logger's configurable SCI memory/channel definition (no new protocol unless needed). A one-byte absolute-pressure channel at 2 kPa/count would represent 0..510 kPa; logger must decode raw x 2 kPa. A two-byte raw MAP channel is preferable when supported. If using gauge pressure instead, define the signed/offset format and BARO validity explicitly. Do not repurpose an unrelated standard OBD PID or confuse absolute and gauge pressure. These channels are deferred, not enabled in main.
- [ ] For any range beyond 3 bar, omit added diagnostics from the main build; evaluate separate extended channels only on demand. No commitment to 5-bar calibration or engine operation.
- [ ] Test both modes with the actual scanner/datalogger and document limits, scaling, saturation and units. Check stock SCI and Mode 02 freeze frame separately (they remain legacy in the current main build).
- [ ] Keep CI manual: one main smoke build first; wide-range regression only when the separate extension is being developed.



## C1 integration audit — 2026-11-30

- [x] Add and execute stateful fuel/spark integration, actual TOC4 vector and selected reset paths; [report](docs/alpha_c1_integration_audit.md).
- [x] Sweep synthetic IRQ placements and explore actual-ROM call/stack graph; preserve reproduced defects as tests.
- [ ] BLOCKER: atomic and fresh fuel-factor generation. 325/744 mixed publication cases; stale correction remains consumed after O2 disable.
- [ ] BLOCKER: initial knock threshold not guaranteed valid before pressure gate; retain saturation lockout and characterize sensor.
- [ ] BLOCKER: distinguish atmospheric BARO from warm-reset manifold vacuum. Selected reset accepts 53.32–103.77 kPa.
- [ ] Resolve conditional CLI at $5FED on the statically explored TIC1 graph, TOC1 indexed jump $1AC4 and other indirect accesses; complete nested IRQ/stack/timing and actual ECU bench verification.


## C2 transactional bench experiment — 2026-11-30

- [x] Separate exact-C1 overlay; staged stack publication, dirty/ready bits, guarded normal injection command sites, threshold initialization/reordered call, retained reset BARO containment and incoming IRQ mask preservation. [C2 package](engine-test/rev-c2/README.md).
- [x] 56,303 numerical and 9,983 selected stateful cases passed. 0/752 mixed generation placements, 805 dirty discards among 807 actual MAP-change IRQ fixtures. [CI](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46410573225).
- [ ] Do not promote the strict C2 command lockout as the normal fuel strategy: develop non-disruptive coherent snapshot and validated fallback/pressure-regime semantics; assess ordinary vacuum transients and missed commands, all actuator paths, timing and stack (40 observed bytes).
- [ ] Real atmospheric/reset validity and knock sensor/background characterization remain open. Complete nested IRQ and indirect RAM analysis. C1 stays current bench-only, with prior documented blockers.


## C3 coherent vacuum snapshot — 2026-11-30

- [x] Publish separate [Rev C3 bench candidate](engine-test/rev-c3/README.md); coherent sampled vacuum MAP and atomic commit; normal vacuum MAP changes no longer invalidate ready. 56,303 numerical and 6,906 stateful cases passed, including 5,292 synthetic vacuum IRQ placements with no mixed publication or blocked normal command, and 840 BARO excursion/recovery placements. [CI](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46448816255).
- [x] Provisional $046A allocation: no pre-existing direct/local-index alias resolved, six expected C3 direct references. 1,097 indexed accesses remain unresolved.
- [ ] Establish full snapshot freshness/other input concurrency, complete indirect RAM and nested stack/timing analysis, repeated main/crank event cadence, physical reset/BARO validity and knock detection. C3 retains positive-gauge command lockout; no boost-capable release promotion or engine approval.


### C3 follow-up: RPM coherence and selected repeated crank cadence (2026-11-30)

- [x] Exact C3 ROM opcode inspection: three independent LDAA $7A reads at $776C (BARRPM), $7790 (AIRRPM), $77FE (PEFTBL); crank RPM word store STD $7A at $8565. Separate atomic factor publication does not make the input reads coherent.
- [x] Executed selected modifier opcodes from the published 60,928-byte C3 image in a separate instruction interpreter, with synthetic RPM word changes at the second and third read sites: 30/30 mixed RPM input traces across 15 fixtures, 0/30 third published tuples (different from both stable endpoints). Stock BARRPM and PEFTBL are single-point constant tables, so this test does not establish a numerical fueling error with the original calibration. Do not extrapolate to edited tables.
- [x] Added [verify_rpm_cadence.py](engine-test/rev-c3/verify_rpm_cadence.py), covering the reproducible RPM finding with the repository emulator and adding a repeated selected-event test on retained RAM. The latter schedules 48 groups of three synthetic IRQs with actual MAP conversion/guard code, plus explicit vacuum recovery passes. **Repository Python test not executed in this follow-up; no CI run.** It is not a full main-loop/crank ISR or timing model.
- [ ] Run the new Python regression against the exact C3 BIN; include nonconstant calibration fixtures and independently trace the source/consumer of RPMRescaledfor3D ($97), raw RPM word ($7A/$7B), time and transient correction fields, and the temperature sub-loop before choosing a snapshot ABI. Avoid allocating another provisional RAM byte until indexed alias analysis is extended. Keep stock calibration and published C3 binary unchanged.
- [ ] Implement real vector dispatch, interrupt masks/priority, timer/ADC and external command register semantics in the stateful emulator; exercise contiguous crank/cam/main-loop event sequences before proving timing or promoting C4. Preserve positive-gauge lockout and manual-only CI meanwhile.

Manual invocation:

```sh
python3 enhanced/engine-test/rev-c3/verify_rpm_cadence.py enhanced/engine-test/rev-c3/5007033-FCC-Enhanced-Alpha-RevC3-BENCH.bin
```


#### C3 follow-up results

- [x] Executed equivalent selected-opcode cadence checks in a separate JavaScript interpreter against the published C3 ROM: 96 modifier passes, 144 synthetic IRQs, 208 permitted/80 blocked fresh command writes, 48 successful recoveries. Selected stack observed 31 bytes (not a worst-case bound).
- [x] Artificial nonconstant BARRPM/PEFTBL fixture exposes numerical RPM-generation defect: 76/96 third tuples, including a slow factor 235 vs coherent 246/271. Extended repository Python regression; its own execution remains pending.
- [x] Reject $046B for snapshot storage: actual OBD cache reads/writes at $FDDA/$FDFB. OEM FASTDAX table also exposes $046A indirectly to DRB reads; investigate original semantics rather than declaring free RAM.
- [ ] Full indirect writer and nested IRQ analysis; select snapshot ABI only after this. Main-loop temperature producers are distinct from crank-synchronous MAP/RPM; do not assume they require independent new RAM.
- [ ] Full vector/peripheral/time model, BARO validity, knock calibration, and boost fuel path remain release blockers. No C4 BIN/XDF, no CI invocation.

See [C3 follow-up audit](engine-test/rev-c3/followup-audit.md).


### C4 source-only stack snapshot experiment — 2026-11-30

- [x] Resolve concrete OEM indirect diagnostic write at $5303 via DRB_UseRAM2ForSpecialProgramRoutine: X=$0438 + unsigned byte, reaches $046A/$046B and nominal stack. Main-loop service path, not evidence of an ordinary asynchronous writer.
- [x] Prototype stack-owned clipped MAP and RPM high byte, sampled under IRQ mask. Remove all six direct references to provisional $046A and retain OBD $046B. Explicit frame cleanup on commit/discard. Exact C3 overlay source in [rev-c4-experiment](engine-test/rev-c4-experiment/README.md); 123 changed bytes including checksum, no calibration edits.
- [x] Execute selected actual opcode checks in independent JS interpreter: 1,280 stable C3 comparisons, 96/96 edited RPM transition coherence, 5,544 unmasked IRQ placements (3,698 commits, 1,846 discards, two post-commit invalidations), 144 retained-RAM events, 48 recoveries, SP restored and $046A sentinel preserved. Largest selected stack 42 bytes.
- [ ] Execute new repository Python regression independently; complete full vector dispatch, dynamic calls, nested stack and timing proof. C2 FaultMask preserves incoming I; prior C1 CLI finding alone does not establish actual nested IRQ in C4. The 59-byte nominal stack region is not a proven bound.
- [ ] Full 16-bit pressure / full RPM word / $97 generation and other asynchronous inputs, BARO trust, physical knock calibration, all output paths, and real hardware remain open. Positive-gauge command lockout unchanged. No new distributed BIN/XDF; manual-only CI unchanged and not invoked. Do not promote to released C4.



### Critical inherited early-return defect — 2026-12-01

- [x] Compare actual C1/C2/C3 ROM bytes: C2 patch NOP-filled live OEM RTS at $8058/$8D03; five external absolute JMP predecessors confirmed, plus conditional branches. Mark C2/C3 historical images **DO NOT EXECUTE**. No historical BIN/XDF edits.
- [x] Restore both RTS in the source-only C4 experiment (125 changed bytes vs C3, checksum $33, 145 calibration ranges and interrupt vectors unchanged; corrected SHA-256 f11359929c023378acb88e1abd5ffcea7fb5738f71c182473b66bcbf1286b0f4).
- [x] Execute selected command-suffix model on actual ROM bytes: 8,064 corrected cases, 6,480 C3 missing-return paths reproduced, 66 permitted / 7,998 blocked, balanced stack. Add repository Python regression including the five direct JMP paths. Python execution remains pending.
- [x] Bounded static exploration: 3,330 TIC1 states, 28-byte isolated abstract depth, no resolved CLI after RTS restoration and I-preserving FaultMask summary; TOC1 1,895 states, 22-byte depth, two unresolved indexed jumps; main 18,174 states, 18-byte depth with unresolved calls/jumps and unknown CCR. Not a whole-system/nesting bound.
- [x] Selected masked capture/commit cycle-model audit: 80 capture combinations, +18 cycles (76..112), commit/discard +9 (29/36/67). No complete WCET or physical timing claim.
- [ ] Full Python regression on corrected SHA, whole overlay incoming-edge inventory (relative/indexed/indirect), remaining indirect targets, actual vectors and nesting/timing, BARO validity, physical knock calibration, and all output paths. Preserve bench-only positive-gauge lockout and manual-only CI. No new published BIN/XDF or engine approval.
- See [extended control-flow audit](engine-test/rev-c4-experiment/control-flow-audit.md). Historical stack-only test counts are not a full rerun against corrected SHA.



### C4 fault-mask and BARO reset audit — 2026-12-01

- [x] Reproduce inherited C3 CheckRegime multi-bit BRSET #$A0 defect. Correct either-fault invalidation using BRCLR + BRA in existing padding; preserve entry addresses, guard, vectors and all calibration ranges. Current source-only SHA-256 d60a63c301c489f19cfb78ab09c0bba8d978b885b3c0bd4a61091d1adb1b0612; 147 changed bytes vs C3 including checksum $33.
- [x] Execute 90,112 selected actual-opcode fault cases per image: previous 16,000 invalidation errors and 6,400 synthetic fault-clear stale commands; corrected 0/0. Immediate live-fault command remains blocked in both. Repository verify_faults.py added; independent Python execution pending.
- [x] Execute 15,360 selected actual reset-helper combinations: all raw ADC values, three retained signatures, four trap states, five initial flag states. Zero deviations; accepted cold ADC 52..100 (49 codes), warm signature and recorded trap reject trust. verify_baro.py added; independent Python execution pending.
- [x] Verify current SHA/checksum, raw absolute incoming-interior edges across 12 C3 and 17 C4 windows. Current 11 interior targets match expected helper entries; no raw absolute edge into new CheckRegime interior. Relative/indexed/indirect coverage still open.
- [ ] Qualify physical BARO acquisition using stationary/stabilized pressure or independent sensor; cold marker alone cannot prove atmosphere after power loss while rotating. Fallback must stay untrusted. Review TST $0466 in inherited pressure/feedback/knock readers against explicit bit-0 validity; no ordinary-reachability proof yet.
- [ ] Rerun entire regression against latest SHA, including updated timing and static stack, full actual ISR scheduling, all command paths, and physical hardware. Prior stack/RTS/timing results refer to earlier experimental SHA. No CI, new published BIN/XDF, or positive-gauge command authorization.
- See [fault/BARO audit](engine-test/rev-c4-experiment/fault-baro-audit.md).


### C4 knock recovery and $0466 state audit — 2026-12-01

- [x] Reproduce inherited $C9 lost update in main recovery at $AD20-$AD26 versus TIC1 store at $897C; example 10+5-1 must be 14 but old code yields 9. Patch C4 experiment only, $B516 helper masks IRQ around original recovery. 2,760 stable comparisons; old 8,208 nonserial results in 10,992 positions, new 0 in 19,320. Python verify_knock_recovery.py added, independent execution pending.
- [x] Verify source-only SHA cf20d0a7264a5eba99de209e10a249dbf21c9cfb76bed75efd0dc93b51e9eb0f, 164 bytes changed, no calibration/vector/guard changes, checksum $33. Added two transient stack bytes; estimated 10/15 masked cycles. No distributed BIN/XDF or CI.
- [x] Inventory 16 raw $0466 direct/base references. Limited fixed-point state model finds no nonzero-invalid state; TST vs bit-0 disagrees in 127 arbitrary byte values, zero modeled states. No speculative patch. Indirect writes and actual runtime reachability still open.
- [ ] Audit separate $CA/$CB publication and $8E TOC4 sample generation, ADC ownership and background filter; real knock calibration, full corrected-SHA Python regression and complete IRQ/timing validation still required. See [knock/state audit](engine-test/rev-c4-experiment/knock-state-audit.md).

### C4 OEM ADC ownership audit — 2026-12-01

- [x] Preserve original FCC src/ and historical ROMs unchanged; all OEM bugfixes and Enhanced modifications remain overlays under enhanced/. Keep classifications separate; standalone OEM bugfix package is future work, not released.
- [x] Reproduce original MAP diagnostic ADC ownership race at $5F99 (caller $936F, early ADCTL=$10 at $5F3D) versus TOC4 ADCTL=$03 at $AE26. Example MAP=100, AN3=0/250 incorrectly classified low/high in old suffix. Corrected C4 only: fresh masked AN0 read helper $B520; original early scan retained. 51 nominal masked E cycles, 2 extra stack bytes, no new RAM.
- [x] Execute exact selected-opcode ADC regression (65,536 AN0/AN3 pairs; C3 322,560 placements/65,536 wrong owner/11,850 wrong classification; current C4 453,632 placements/0/0). Stable 256 raw codes equal. Reproducible core in verify_adc_ownership.mjs; CLI wrapper not independently executed. Full diagnostic maturation and hardware ADC timing remain open.
- [x] Verify current SHA 40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e; 183 bytes changed, 145 calibration areas, vectors and guard unchanged, checksum $33. No new BIN/XDF or CI.
- [ ] Qualify complete ADC ownership and timing across TOC1/TIC1/TOC4, compare-event deadlines/wrap, sample freshness and association, $CA/$CB publication semantics. No paired atomicity defect proven for distinct phase consumers. Full current-SHA regression and physical calibration pending. [ADC/knock audit](engine-test/rev-c4-experiment/adc-knock-audit.md).

### OEM main-loop/ISR race inventory (Claude, src/ unchanged) — 2026-12-01

- [x] `tools/isr_races.py` on the original 5007033 code: 58 static candidates (53 RAM, 5 I/O registers), validated by rediscovering the $C9 lost update ($AD20/$AD25 vs TIC1 $897C). Same LDAA/DECA/STAA pattern found for CrankActivityTimer ($F88C/$F892 vs reloads $7930 PAI, $7A87 TIC1) and Timer_CountdownFromStartRunForAisFeedback ($B14A/$B16C vs $83C8); also StartInjectionStep ($9225/$9229 vs $7DCD, $8CA9). See [docs/en/isr_races.md](../docs/en/isr_races.md). Static only: no executed test, I/O ownership (ADCTL) not modelled.
- [ ] Review the remaining candidates (fault list and OBD status RMW in routines shared by main and TOC1, VehicleSpeed ownership, KeyOnOrEngineRunningTime pair) and decide which become OEM Bugfix items for enhanced/ (not for src/).

### TOC4 scheduling audit — 2026-12-01

- [x] Execute all 65,536 timer-period inputs through selected actual schedule/ScaleYbyA instructions; zero modulo arithmetic mismatches. Verify normal reset /4 prescaler, PAI promotion, IC1 > OC1 > OC4; distinguish service mode.
- [x] Conditional W1C model at $844E-$8453: 140 boundary cases, 25 strict matches erased, 50 later, 40 already past, 25 ambiguous. Actual runtime reachability not established. No speculative scheduling patch.
- [x] Confirm $8944 consumes an earlier $8E sample on masked phase-3 route; all 65,536 raw sample/threshold combinations checked. Actual age/association and external analog window unknown.
- [ ] Model full capture/compare and IRQ scheduling including PAI, TOC1, TIC1, TOC4, prescaler phase, counter wrap, pending flags, cranking/reset and ADC ownership. Decide correction only after establishing event-generation contract and reachability.
- [ ] Complete independent full current-SHA regression. C4 SHA remains 40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e; 183 changed bytes; no new BIN or CI.

[Detailed TOC4 audit](engine-test/rev-c4-experiment/toc4-timing-audit.md)

### Continuous IRQ cadence and stock knock calibration audit — 2026-12-01

- [x] Run 1,512 continuous sensitivity fixtures, 12 groups each, 100–6600 rpm, varied cam offset/speed/counter phase. Three synthetic service-duration profiles, not measured WCET. Short/long each 5,544 conditional previous-generation consumers; overload 110 older and 916 missing samples, 660 old pending compare clears, 514 IC1 overwrites. No new compare lost in the six-cycle window in these fixtures. Repeat OC4 samples at low speed tracked separately (952/profile; 798 conditional consumers/profile); default KNKRPM excludes these low speeds.
- [x] Verify OEM calibration gate: KNARPM=$FD, KNARPX=$FE gives zero eligible uint8 RPM codes for background acquisition. Single-point DLTKNK=$FE saturates threshold with any nonzero background. KNKMAP=$FE excludes all 23,870 tested default vacuum MAP/BARO count pairs. Distinguish inherited calibration restrictions from implementation defects; do not guess physical settings.
- [ ] Measure actual ISR durations, model actual phase dispatch/resync and IC3/TOF/coil interrupts, ADC and external knock front-end. Qualify sensor/background and scheduling before changing TOC4/calibration. Full current-SHA regression open.
- No ROM change: C4 SHA 40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e; 183 changed bytes. Original src/, BIN/XDF unchanged, no CI.

[Cadence and calibration audit](engine-test/rev-c4-experiment/cadence-knock-cal-audit.md)

### OEM activity timer race and RPM coordinate — 2026-12-01

- [x] Reproduce $014E lost refresh (main $F88C, PAI $7930, TIC1 $7A87). Move existing SEI before countdown in C4 only. 256 stable comparisons, 2,556 selected refresh placements/image, 1,524 old nonserial results, zero new. Additional masked time 7/13 E cycles; no total-cycle, ROM-space or stack increase.
- [x] Execute $B4BB RPM scale and $FA9D lookup for every 16-bit RPM with both carry states (131,072 cases). CLRB clears carry: actual input truncates, never takes overflow branch; counterfactual rounding changes 23,808 output coordinates by up to six. Keep original calibration semantics.
- [ ] Recheck OEM RPM coordinate rounding at $B4BB ($B4BD ROLB / $B4BE CLRB / $B4BF ADCA #0): independently verify HC11 CCR semantics and actual ROM on both OEM variants and Enhanced, compare truncation versus saturating round-to-nearest across RPMSCL and dependent fuel/spark tables, quantify calibration/ABI impact, and decide whether an optional Enhanced-only correction is justified. Preserve stock behavior until approved; do not modify src/ or original ROMs.
- [x] Identify direct normal temperature and fuel factor producers; no ordinary temperature ISR writer established. $97, $95, $9E are separately published; full indirect timer and generation audit remains open.
- [ ] Re-run all independent current-SHA regressions, actual whole-ECU timing and stack bounds. ADC test expected SHA updated, prior selected ADC results not a full latest-image rerun.
- Current C4 SHA 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda; 193 changed bytes, checksum $33, all calibration ranges, vectors and injector guard unchanged. Original src/, BIN/XDF immutable; no new BIN or CI.

[Detailed RPM/activity audit](engine-test/rev-c4-experiment/rpm-activity-audit.md)

### AIS start delay / flag publication audit — 2026-12-01

- [x] Reproduce conditional OEM B0/71.5 lost update at $B14A–$B172 versus start-to-run refresh $83BE–$83C9 (reload $44). Zero-timer path can set $71.5 after IRQ reload. Private masked-prefix experiment: 18,432 stable cases; old 58,546 nonserial / 171,066 placements; candidate 0 / 263,298. No integrated ROM change.
- [ ] Qualify candidate before adding to C4 builder: verify reachable start transitions, full CCR, indexed/relative entries and ownership of freed $6E3D–$6E58 region, IRQ timing/stack and latest full regressions. No new RAM/stack; estimated max masked 65 E cycles, max additional 16 E cycles; not measured WCET.
- [x] Identify $B1 and $B2 as separate time and main-loop counters, deliberately reset together by STD; static torn-word label alone is not proof of defect. Investigate cross-generation consumers separately.
- [ ] Trace indexed timer writers $94/$A6 and related state; verify PTE/latency/RPM generation relationships.
- Current C4 unchanged (193 bytes; SHA 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda). No CI or BIN/XDF publication.

[AIS audit](engine-test/rev-c4-experiment/ais-start-delay-audit.md)

### AIS qualification follow-up — 2026-12-01

- [x] Selected actual main prefix and complete start-transition decision suffix $83AF–$83E1: 64,512 stable ABI comparisons including 46,080 all-incoming-CCR fixtures; 3,888 gate fixtures (648 eligible for reload). Old 1,736 nonserial / 33,456 placements, candidate 0 / 53,328. BSET/BCLR NZV modeled per HC11 datasheet, all other CCR bits preserved by these instructions. Abstract frame restoration, not full vector execution. Reset clears $B0 and initializes $71=$92; real gate requires overflow=0, period HB<$60, $71.7 set. No full hardware occurrence claim.
- [x] Reconstruct exact current C4 and verify unchanged test spans; scan patched ranges for absolute/relative branches, raw words and 128 aligned CCD pointers. All raw hits classified as intended caller/internal branches or operand/calibration/misaligned table artifacts. No annotated entry into helper gap. Full indirect flow still open.
- [x] Add separate opt-in source-only C4+AIS builder (default build_stack.py unchanged). Candidate SHA d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722, 36 differing bytes vs current C4 (includes checksum correction), 228 vs C3, checksum $33, all 145 calibration ranges, vectors and injector guard unchanged. Exact reconstruction executed in independent JS; Python builder/Node CLI not independently run. No BIN/XDF committed, no CI.
- [ ] Before merging overlay into default C4: full latest-image regressions, indexed-control-flow and peripheral timing/stack qualification. Selected prefix max mask 65 E cycles, additional execution <=16 E cycles; no new RAM or stack. Not a measured WCET.

[Opt-in AIS audit](engine-test/rev-c4-experiment/ais-start-delay-audit.md)

### Enrichment ownership and adaptive counter wrap — 2026-12-01

- [x] Establish $94 as service enrichment coefficient, not a periodic countdown. 16,384 mode/old-state cases and 262,144 fixed-point cases (0/32/64/255, last synthetic) passed. Stock values 32/64 imply +12.5%/+25% before rounding/saturation; $A7 is separate O2 inhibit counter. $A6 is PTE fraction/state, $AC is event counter. Propose Enhanced-only semantic alias review, do not rename OEM source.
- [x] Identify diagnostic indirect write to direct-page RAM through $52DF/$530B; $94/$A6/$95/$97/$9E addressable in this service path. Not an ordinary ISR writer. Full indirect resolution and service isolation audit still open.
- [x] Document distinct PTE/latency/RPM and slow-factor publication domains. C4 READY is not whole-engine generation validity. No evidence yet justifying blanket IRQ mask or changing OEM slow/fast schedule.
- [x] Audit $B8 clamp $4D83 vs INC $88B8, actual caps 8/9. 2,031 selected IRQ positions; six nonserial only at FF rollover. No patch; prove reachable FF under ordinary adaptive paths before classifying as operational defect.
- [ ] Complete indirect writer and B8 reachability audit; qualify cross-domain publication contract and latest-image regression. Preserve open independent RPM rounding recheck and separate AIS overlay.
- No ROM changes; 12 relevant instruction/calibration spans (263 bytes) confirmed unchanged under both C4 and C4+AIS patch lists. No CI or BIN/XDF publication.

[Enrichment ownership audit](engine-test/rev-c4-experiment/enrich-ownership-audit.md)

### B8/BC event-counter reachability — 2026-12-01

- [x] Trace B8 maintenance (conditional subtraction 8/9, clamp 8/9, reset), including Enhanced feedback clears; classify seven apparent overlapping B7 word writes as operand artifacts, not actual writes. Arbitrary indirect/service writes excluded from normal model.
- [x] Execute exhaustive reachable-state closure: B8 with <=8 events between maintenance decisions has maximum 17 and cannot reach FF; with <=3, maximum 12. Nine or more events permit model rollover. The previous six conditional clamp races are excluded only under the bounded-service assumption, not disproved on hardware.
- [x] Trace BC increment $88BB, masked subtraction $4C09 and resets. Normal SECRMP event intervals 5/6/7/8: <=5 events per epoch implies no wrap, <=3 gives max 10. Special monitor intervals 1/2/6/8 permit model wrap at two events per epoch (252 epochs). Monitor eligibility/duration not established.
- [ ] Verify actual maximum maintenance gap including main overrun, IRQ backlog and resync; verify secondary-air/EGR/catalyst/O2 monitor dispatch and duration before deciding on BC/B8 rollover policy. No speculative patch or whole-ECU timing claim.
- Default C4 and optional C4+AIS unchanged; no CI or published BIN/XDF. Selected model core executed; CLI wrapper not independently run.

[Counter reachability audit](engine-test/rev-c4-experiment/event-counter-bounds-audit.md)

### OBD special ramp availability — 2026-12-01

- [x] Verify monitor descriptor table and scheduler references on exact C3 and reconstructed C4/C4+AIS. Five raw E9C5 words are operands/table bounds; ten monitor entry words occur only in the descriptor table. Consistent with dormant B4CC scheduler; arbitrary computed/interior entries remain unproved.
- [x] Correct monitor identity: $010E O2 response, $0111 catalyst, $0112 secondary air, $0115 EGR flow. Secondary air descriptor disabled and CONFIG2=$80 causes immediate return. Other descriptor enables do not establish a live caller.
- [x] Verify initialization clears all test-active bits (2,560 abstract cases per image); disabled descriptors do not explicitly clear retained bit7. With active bits clear, 65,536 flag combinations/image yield 16,384 normal SECRMP and 49,152 reset decisions. Exact byte signatures; Boolean abstraction, not full instruction simulation.
- [ ] Qualify actual main service gap (BC <=5 events, B8 <=8), indirect control flow and RAM/service isolation. Special BC rollover is not demonstrated on normal B4CC path. No patch, no CI, no published BIN/XDF; RPM rounding TODO and separate AIS overlay remain open.

[OBD gate audit](engine-test/rev-c4-experiment/obd-monitor-gates-audit.md)

### Selected timing envelopes — 2026-12-01

- [x] Walk selected actual C3/C4/C4+AIS machine-code paths using HC11 timing table, both forward branch outcomes, bounded seven-iteration ADC loops. C4 max masked capture 112 E cycles, complete activity block 87, commit suffix 65, ADC 51, knock 15. TOC4 ISR 42/84 body cycles, guard suffix 65 unchanged. Optional AIS conservative envelope 68 cycles versus earlier concrete fixture 65 (may include infeasible path). No whole-ECU WCET claim.
- [x] Note existing timing_verify.py missing BSR and prefixed CPY coverage; leave shared tool untouched. Separate selected verifier saved, JS core executed; Node exact-image CLI not independently run.
- [ ] Complete actual TIC1/TOC1 and main call/loop/indirect flow bounds, interrupt arbitration, ADC/peripheral waits, E-clock and maintenance gap qualification. BC<=5 and B8<=8 event premises remain conditional. Full latest-image regression and AIS integration remain open.
- No ROM or calibration change; C4 193 and C4+AIS 228 differing bytes vs C3; no CI or BIN/XDF publication.

[Selected timing report](engine-test/rev-c4-experiment/selected-timing-audit.md)

### TIC1 phase graph and loop qualification — 2026-12-01

- [x] Trace four exact C4/C4+AIS phase graphs from $798E with explicit dispatcher and interpolation targets, known nonlocal $8D7B PULX unwind. Vector contextual states 894/493/500/2310, unique PCs 865/493/500/1637, cyclic components 8/4/4/19. No unresolved targets within selected structural model; not execution, timing or full stack proof.
- [x] Phase 3 selected mask invariant: 4,096 builder cases, 15 masks, 3,840 mask/skip-count fixtures. Both scans <=4 and model outer loop <=4 with nonzero 4-bit mask. Zero-input scan would not terminate; normal reachability not shown. Confirm all indirect FD writers before stronger claim. No firmware patch.
- [x] FaultMask saved-I semantics: 65,536 CCR/B combinations, 32,768 incoming-masked preserve I; syntactic CLI FEEF not feasible with saved I=1. Selected semantics abstraction only.
- [ ] Complete timing decoder and dispatcher cycle bound (dedicated trials stopped on missing ASLB/RORA timing coverage); bound all contextual table/error-bit loops, stack pushes and peripheral/IRQ delivery. Then whole-phase WCET and main maintenance gap; exact-image full executable regression pending.
- C4 and C4+AIS unchanged. No CI or BIN/XDF publication. Node wrappers not independently launched.

[TIC1 phase audit](engine-test/rev-c4-experiment/tic1-phase-audit.md)

### Bounded TIC1 timing and relative stack — 2026-12-01

- [x] Finish common dispatcher decoder: 66–318 E cycles no phase including RTI; 141–333 before indexed JSR, plus call 7 / RTI 12. Resolve nine contextual lookup sources (counts 1–5), fixed scan counts and conditional mask-loop bounds; 3,840 outer fixtures confirm <=3 outer backedges and <=6 combined scan backedges (timing model conservatively allows 12).
- [x] Conditional bounded CFG longest paths P0/P1/P2/P3 = 2813/1479/1484/8080 cycles, vector body through RTI, excluding hardware entry and arbitration. Relative stack incl 9-byte frame = 16/16/16/28; no conflicting depths or outstanding stack at modeled RTI. C4 and C4+AIS identical. All conditional branches otherwise included, explicit manual loop/entry premises; not measured or actual-path WCET. Envelopes exceed nominal 6600 RPM inter-edge intervals; does not establish deadline failure or safe RPM.
- [ ] Refine path feasibility using actual state/calibration and concrete traces; qualify capture/compare deadlines, TOC1/PAI/IC3 and other IRQs, complete main service gaps and stack high water. Full latest-image regression and separate AIS overlay qualification remain open.
- No ROM modifications, no CI or BIN/XDF publication. JS core executed; Node wrappers not independently launched.

[TIC1 bounded timing audit](engine-test/rev-c4-experiment/tic1-bounded-timing-audit.md)

### TIC1 calibrated path refinement — 2026-12-01

- [x] Reproduce prior conditional baseline and prune six branches from immutable actual calibration (CCDCFG4, CONFIG, TPSFL1/2, RPMFC1/2). Fixed-cal P3 envelope 7926 cycles versus 8080. Further conditional RPM/MAP snapshots (not physical engine-state execution) give P3 7424/7424/7395/7290 for cranking/idle/running/high RPM. P0 2684/2684/2684/2795; P1/P2 unchanged 1479/1484. All prior loop premises retained; RPM band assumed at each selected read, MAP<=254 at knock gate. No proven deadline miss or measured WCET.
- [x] Confirm cutout state $69.2 and CCDFlags5.5 cannot be inferred from RPM alone; ordinary cutout/CCD producer logic must be considered. Preserve both branches for now.
- [ ] Qualify actual cutout/service/CCD and start/run state transitions and concrete opcode traces, then full interrupt deadlines and main maintenance gaps. No firmware patch, no CI/BIN/XDF, separate AIS overlay and RPM rounding TODO unchanged. Node CLI not independently launched.

[Calibrated timing audit](engine-test/rev-c4-experiment/tic1-mode-timing-audit.md)

### Independent CI and cutout timing refinement — 2026-12-01

- [x] Run isolated branch GitHub Actions [46711437517](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46711437517): both actual Python builders succeed, 30 selected regression invocations, zero failures. Read full job log. Exact C4/C4+AIS identities and 145 calibration areas preserved. Four Python regressions use default C4, Node tests use selected explicit images; not full combined ECU execution. Older CLI-not-run notes superseded for tests in this CI snapshot.
- [x] Trace $69.2/.3 state producers and CCD default path. $71BF clears .2 only; operation-level closure admits 00/04/08/0C. Do not infer cutout state from RPM alone. CCD clear and constant selected cut bits at each read are explicit premises, not global invariants.
- [x] Execute conditional timing refinement on both images, 26 profiles x 4 phases each. High-RPM snapshot, CCD clear, $69&0C=00: P0/P1/P2/P3 = 2522/1206/1211/6211 cycles. Other cut combinations retained separately. No actual deadline proof. New verifier added after CI snapshot, JS core executed separately; not part of 30-run CI.
- [ ] Concrete state/phase opcode traces; remaining interrupt deadlines, main maintenance gap, full stack/ADC qualification and optional AIS integration. Include new verifier in subsequent CI. RPM rounding TODO remains open. No firmware or OEM source changes; no published BIN/XDF.

[CI and cutout timing report](engine-test/rev-c4-experiment/ci-cutout-timing-audit.md)

### Concrete TIC1 P1/P2 traces — 2026-12-02

- [x] Execute independent actual-opcode direct and vector suites on exact C4/C4+AIS in isolated CI [46822376010](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46822376010): 1280 direct + 1280 vector fixtures, zero exceptions, all vector IRQ frames restored and ROM unchanged. Both images match. Local selected CPU extensions only; no full peripheral model or synchronized engine trajectory.
- [x] At 6600 rpm, ideal-entry-inclusive vector max P1/P2 1008/1047 cycles, cut=00 707/847, relative stack 16 bytes incl IRQ frame. One synthetic P2/6600 fixture per image exceeds nominal 20-degree interval (cut=0C/start=true); physical reachability and actual missed capture not established. No safe RPM claim.
- [ ] Trace P0/P3, prove start/cut/sync fixture reachability, add ADC/timer/W1C/pending IRQ semantics, qualify actual capture/compare deadlines and main maintenance gap. Keep C4+AIS opt-in; RPM rounding review remains open. New cutout JS verifier not in these CI runs. No ROM/OEM/calibration change or published BIN/XDF.

[P1/P2 trace report](engine-test/rev-c4-experiment/tic1-p12-trace-audit.md)

### Concrete TIC1 P0/P3 traces — 2026-12-02

- [x] Final isolated CI [46823337858](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46823337858): 5120 P0/P3 vector fixtures on exact C4/C4+AIS, zero failures, frame/ROM intact; P1/P2 suites rerun successfully. First CI failed due to test oracle rejecting OEM command 02; corrected phase-specific assertion and expanded cylinder fixtures. No firmware changes.
- [x] At 6600 rpm, P0 max 1174 cycles, P3 max 4307, cut=00 P3 3817. Relative stack 16/28 bytes including IRQ frame. All sampled P0/6600 exceed nominal 20-degree interval; no P3 sampled overrun. Not actual capture loss or hardware deadline proof. P3 960 guard entries across both images, 480 final 04, zero positive-gauge final 04; P0 guard not reached by these fixtures.
- [ ] Qualify actual capture-read/flag-clear timing and pending IRQ schedule across four phases, PAI/TOC1 and other sources, compare deadlines and state reachability. Flat peripheral model and assumed E-clock remain limitations. Full main gap and stack high water, AIS integration and RPM rounding review still open. No OEM/calibration change, BIN/XDF publication or main workflow changes.

[P0/P3 trace report](engine-test/rev-c4-experiment/tic1-p03-trace-audit.md)

### TIC1 capture backlog and paired-edge sensitivity — 2026-12-02

- [x] Verify unchanged entry prefix on C3/C4/C4+AIS: read TIC1, read TIC3, W1C IC1F/IC3F at selected instruction-end offsets 20/30/40 E cycles including nominal IRQ entry. Separate unread overwrite, W1C loss, wrong falling/rising pair, and harmless completion beyond next edge.
- [x] Execute 4,032 synthetic queue scenarios at 5500/6600 rpm, 387,072 IC1 events. At 6600, IC1-only all-cut maxima: 96/96 reads, 72 completions after next edge, no loss/pair mismatch. With moderate synthetic other IRQ costs, no IC1 loss but wrong TIC3 pair in 138/146 of 336 cut=00/all-cut-max scenarios. Heavy synthetic profile produces both loss mechanisms; not physical probabilities or proven operational defects.
- [x] Verify 524,288 modular subtraction cases for later falling edge: a mismatched pair can yield near-FFFF interval. Real falling-edge geometry, IC3 enable, read-phase collisions, PAI phase effects and subsequent branch reachability remain open.
- [ ] Establish actual IC3/PAI/TOC1 costs, dynamic timer and compare deadlines, full stateful phase sequence and main maintenance gaps. Do not patch based solely on synthetic stress. Preserve separate AIS experiment and RPM rounding review.
- No new CI; minimize CI use, reserve for material changes or consolidated regression. No ROM/OEM/calibration changes or published BIN/XDF. JS core executed, new Node wrapper not separately launched.

[Capture queue audit](engine-test/rev-c4-experiment/tic1-capture-queue-audit.md)

### PAI and TOC1 rearm refinement — 2026-12-02

- [x] Standing local-first CI policy: [CI_POLICY.md](CI_POLICY.md). Accumulate changes, local tests first, consolidated CI only when needed; no automatic minor-change CI.
- [x] Execute 131,072 selected actual PAI opcode fixtures on C3, 20 paths, 66–150 E cycles incl ideal entry/RTI. PA7 sampled at +31, PA2 at +48 on matched high; PAI itself does not change PACTL. Full hardware state/entry latency not modeled.
- [x] Verify TOC1 prefix and 262,144 rearm arithmetic fixtures: next match 3839–3842 E cycles after ISR entry at /4 prescale. Full ISR cost and mask re-enable not yet qualified.
- [x] Rerun 4032 capture-queue scenarios with PAI 150 cycles and TCNT-based OC1 rearm. At 6600 moderate normal: wrong-pair scenarios 97/336 vs prior 138/336; zero IC1 losses. OC1 cost and falling-edge width remain synthetic. No real-engine failure probability or firmware improvement claimed.
- [ ] Bound TOC1 tail, dynamic IC3/TOF and PAI effects; measure actual HC11 pin polarity/width and qualify full scheduling. No new CI, firmware/calibration changes or published BIN/XDF. JS cores executed; saved Node wrappers not independently launched.

[PAI/TOC1 audit](engine-test/rev-c4-experiment/pai-toc1-rearm-audit.md)

### TOC1 normal/service timing — 2026-12-02

- [x] Conditional normal TOC1 CFG from vector to RTI: ISO offset 0, DRB disabled, heater active bits clear. Fixed 18/4-iteration delays; link waits share A countdown after second byte. C3/reconstructed C4/C4+AIS identical, max with MAP test: no frame 1444, short 1795, C 2050, CCD 2124, register 2098 E cycles including nominal entry. Normal envelope below next own compare 3839–3842 cycles; not actual execution or deadline proof.
- [x] Verify ready-immediate case (short 1678, CCD 1890 max) and selected ISO offsets 0–15 with DRB/heater alternatives on C3; max 2306. Full ISO 16/17 request/response, PID pointers, DTC/buffer loops remain open. Frame C precedes the IC1F check, unlike CCD/register selection.
- [x] Stress previous queue using 1678/2124 conditional TOC1 upper envelopes at every service (4032 scenarios). Artificial losses arise even at 5500; not proof of physical failure or observed service costs. Need realistic concrete TOC1 traces and stateful IRQ/peripheral simulation.
- [ ] ISO offsets 16/17, actual opcode traces and companion-ready timing, IC3/TOF and main gap qualification, stack/hardware checks; preserve AIS opt-in and guard. Zero CI; no ROM, OEM, calibration, workflow or BIN/XDF changes. Follow local-first batched CI policy.

[TOC1 audit](engine-test/rev-c4-experiment/toc1-normal-service-timing-audit.md)

### ISO validation and DTC pagination — 2026-12-02

- [x] Execute 1,835,008 selected ISO validator fixtures on C3, 6,440 accepted, zero oracle mismatches. RX checksum <=6 iterations with valid pointer; PID1 16/PID2 10 allowed with CONFIG2=80; actual PID2 includes 0D. No arbitrary pointer/indirect writer proof.
- [x] Execute 18,310 stable DTC bitmap fixtures / 32,676 pages, correct codes and pagination; observed body max 1582 cycles before checksum, local data stack 4 bytes. 46 mask positions versus 45 enabled emission descriptors. Not exhaustive WCET.
- [x] Reproduce conditional stale cursor: 39 fixtures (7..45 initial codes), inject erase between pages; third page reads beyond DTC bitmap. EraseErrorCodes does not clear 0499/049A. Actual concurrent erase/ISO reachability not established. No firmware patch; qualify producers before enhanced-only guard decision.
- [x] Conditional TOC1 ISO16 without DTC response / ISO17 without continuation: max 3423/2284 cycles, actual PID targets and valid buffer bounds. Full DTC/continuation and concrete TOC1 traces still open.
- [ ] Prove erase/aging/DRB interleaving and full DTC bounds, actual TOC1 traces, IC3/TOF, full scheduling and main gap. Preserve guard, separate AIS and RPM rounding TODO. No CI, ROM/calibration/OEM changes or published BIN/XDF. JS cores executed on C3, Node wrappers not independently launched.

[ISO/DTC audit](engine-test/rev-c4-experiment/iso-dtc-pagination-audit.md)

### ISO/DRB DTC publication and reachability — 2026-12-03

- [x] Qualify external erase witness: ordinary DRB reception checks ISO flag 049E.0; DRB dispatch of already-latched commands does not. EDD0 automatic aging clears bitmap but belongs to dormant OBD scheduler in selected ROM; no normal concurrent erase trajectory established. Prior stale cursor witnesses remain conditional.
- [x] Identify unmasked main injector fault caller 5EBF CLI / 5ED2 JSR 5B0A, and DTC count store 5BA4 before bitmap store 5BA9 (8 E cycles between completions). Selected TOC1 service03 snapshot in gap can omit newly inserted code behind cursor. Actual DTC page instructions, 52976 selected cases, 51402 omission/1574 all codes, zero oracle mismatches. Not observed failure probability or full engine reachability. Nine relevant spans unchanged C3/C4/C4+AIS (3237 bytes).
- [ ] Prove full producer/ISO trajectory and evaluate enhanced-only coherent count/bitmap publication and independent continuation bounds; preserve incoming I and existing guard. No patch yet. Full DTC timing and actual complete TOC1 traces remain open. Local-first CI, zero new runs. No OEM/calibration/ROM changes or published BIN/XDF.
- Separate incoming bench observation: 05293190AC AttributeError reportedly predates renames; traceback absent, FCC relevance not established. Do not mix with FCC audit.

[DTC publication audit](engine-test/rev-c4-experiment/iso-dtc-publication-audit.md)

### Enhanced-only DTC guard design — 2026-12-03

- [x] Source-level atomic publication candidate and 4,194,304 abstract fixtures: [audit](engine-test/rev-c4-experiment/iso-dtc-atomic-candidate-audit.md). No binary patch, full CCR/timing/stack verification open.
- [x] Source-level continuation entry / bitmap exhaustion / zero-count guard: 195,840 cursor fixtures, 20,358 stable sets / 49,053 pages, 40 injected erase scenarios; zero model index-oracle or guard violations. No physical reachability claim or ROM execution. [Audit](engine-test/rev-c4-experiment/iso-dtc-cursor-guard-audit.md) · [Model](engine-test/rev-c4-experiment/model_iso_dtc_cursor_guard.mjs).
- [x] Conditional structural source bound: <=10 groups, <=32 scanned bits, <=3 codes/page; <=16 pages under stated cursor invariants. Loose nominal source body estimate <=2150 E cycles, excluding guard hook/checksum/rest of TOC1; not WCET.
- [ ] Verify machine-level guard integration, full payload layout (exhaustion bypasses compaction), complete DTC-specific TOC1 CFG/deadlines, IRQ/stack, then IC3/TOF and main gap. No firmware/calibration/OEM/CI changes or published BIN/XDF. Preserve positive-gauge guard; AIS and RPM rounding separate.

### DTC cursor machine experiment and full TOC1 summary — 2026-12-03

- [x] Separate opt-in cursor builder, 44 changed bytes vs reconstructed C4; 195840 selected actual opcode continuation fixtures, 16277 stable pages, zero tested disagreements; 145 calibration ranges/vectors unchanged. No extra stack/RAM, observed +11..38 cycles. [Audit](engine-test/rev-c4-experiment/dtc-cursor-machine-audit.md).
- [x] Conditional TOC1 CFG including DTC summary (2190 E cycles), max ISO16/17 4941/4713 vs next compare 3839..3842. Not a concrete overrun or WCET proof; timing cannot be qualified by this envelope.
- [ ] Tighten DTC bound with state-aware paths, whole TOC1 opcode traces and companion waits, packet layout/checksum, producer atomic patch and indirect entry/stack review; full current-image regression. No default C4 merge, no CI requested, no BIN/XDF or OEM/calibration changes. AIS/RPM rounding separate; preserve existing guard.

### Service03 timing refinement — 2026-12-03

- [x] Group-decomposed selected actual opcode timing for opt-in cursor experiment: 152349 segments, 57 cached states, eight maximal classes replayed exactly. First/continuation max 1625/1844 E cycles, with synthetic bitmap/count and nominal instruction timing assumptions. [Audit](engine-test/rev-c4-experiment/toc1-service03-refined-timing-audit.md) · [Verifier](engine-test/rev-c4-experiment/verify_dtc_group_timing.mjs).
- [x] Constrain TOC1 CFG to successful service03 validation, exact RX/TX checksum loop lengths and dispatch/continuation branches. No-frame max 3626/3687; CCD max 4306/4367 with wait, 4072/4133 ready-immediate, vs earliest next compare 3839. Conditional envelopes only, no concrete overrun established. [Verifier](engine-test/rev-c4-experiment/verify_toc1_service03_timing.mjs).
- [ ] Correlate actual TOC1 state, companion frame eligibility and capture flags, execute whole-handler instruction traces including peripheral timing and stack, qualify IC3/TOF and main gap. Producer atomicity, packet layout, indirect entry, full current-image regressions and hardware checks open. No default C4 merge; no firmware/calibration/OEM changes, no CI requested, no BIN/XDF. Guard unchanged; AIS/RPM rounding separate.

### TOC1 correlated CCD profile — 2026-12-03

- [x] Correlate heater/DRB, initial request and handshake, B4 alternator/AIS phase, frame priority and IC1F gate in selected pending-CCD profile. 32 CFG profiles with PC witnesses. CCD wait max 3897/3958, ready 3663/3724, short wait 3553/3614 E cycles (ISO16/17). Residual selected envelope +58/+119 vs earliest compare 3839; broader excluded profiles unresolved. [Audit](engine-test/rev-c4-experiment/toc1-correlated-ccd-audit.md).
- [x] Synthetic 5500/6000/6600 rpm crank phase sweep: clear IC1F at gate not impossible even at 6600; after-gate edge also possible. Not actual full execution or loss probability. [Model](engine-test/rev-c4-experiment/model_toc1_ccd_capture_gate.mjs).
- [ ] Concrete whole-handler register/peripheral/stack execution, remaining predicate and frame C/special-mode reachability, IC3/TOF and capture scheduling, atomic producer/packet and latest regression. No merge, no ROM/OEM/calibration changes or CI requested, no BIN/XDF; preserve guard, AIS/RPM separate.

### Frame C / IC3 / TOF — 2026-12-03

- [x] Selected Frame C new/pending correlated CFG, 32 profiles, no IC1F gate on selected paths. New C max 3865/3926 E cycles wait, 3631/3692 ready; pending C 3818/3879 wait. Conditional timing not concrete whole-handler or WCET proof.
- [x] 655360 selected actual IC3/TOF opcode fixtures, zero oracle mismatches; 61..67 / 42..48 E cycles incl nominal entry/RTI. IC3 does not clear IC3F; repeated pending service possible. TOF threshold TCNT<$3F00. Conditional 0478 borrow underflow 65536 pairs if producer count zero; normal trajectory unproved. [Audit](engine-test/rev-c4-experiment/frame-c-ic3-tof-audit.md) · [Verifier](engine-test/rev-c4-experiment/verify_ic3_tof_handlers.mjs).
- [ ] Dynamic IC3F/IC3I, TOF/TOI and repeated-service scheduling, timer wrap, destructive 0478 shift, TIC1 W1C/PAI/OC1 priority and full main gap. Concrete TOC1 state/peripheral traces, Frame C recurrence, DTC producer and packet, latest regression. No firmware/OEM/calibration change, no CI requested, no published BIN/XDF; guard retained, AIS/RPM separate.

### Dynamic IC3/TOF schedule — 2026-12-03

- [x] 1440 integrated event-model scenarios / 69120 rises with dynamic IC3 repeat/TOF flags, TCNT wrap, PAI/IC1/OC1/OC4 priority subset and main-available cycles. Control no IC1 loss; stress losses conditional; no TOF dispatch in high-RPM grid. [Audit](engine-test/rev-c4-experiment/dynamic-ic3-tof-schedule-audit.md) · [Model](engine-test/rev-c4-experiment/model_dynamic_ic3_tof_schedule.mjs).
- [x] Isolated paired-wrap timing sweep 648 cases, 466 correct, 97 FF underflow, 85 other wrong count; all 108 unblocked correct. Opaque blocking and initial state synthetic; actual long-period path reachability unproved. [Model](engine-test/rev-c4-experiment/model_ic3_wrap_pair.mjs).
- [ ] Derive actual phase/mask/consumer offsets, resync and long-period gating, OC3/OC5/IC2/PAOV, concrete TOC1, actual main/COP budget. DTC atomic producer, packet, latest full regressions and hardware validation open. No firmware/OEM/calibration change, CI requested or BIN/XDF; guard retained, AIS/RPM separate.

### OC3/OC5, IC2, PAOV and local TIC1 mask timing — 2026-12-03

- [x] 589824 selected OC3/OC5/PAOV machine fixtures, zero oracle mismatches; coil 46..151 cycles, PAOV 40..46, compare write +104..132. 25600 compare deadline arithmetic cases pass; late-write effect conditional on no later reschedule. [Audit](engine-test/rev-c4-experiment/coil-ic2-paov-mask-timing-audit.md).
- [x] IC2 CONFIG2=80 CFG, 14581 abstract paths, max 512 E cycles incl entry/RTI, W1C up to +500; no concrete full-handler or hardware timing proof.
- [x] Local P1/P3/P0/preamble mask and W1C offsets extracted; relative to local segment only, not full vector timing.
- [ ] Integrate hardware compare/masks, IC2/PAOV event rates, actual vector mask offsets and phase state; derive main/COP budget and full timing qualification. DTC producer/packet and current regression open. No firmware/OEM/calibration changes, no CI requested, no BIN/XDF; guard retained, AIS/RPM separate.

### Integrated IRQ budget / COP / main pacing — 2026-12-03

- [x] Correct HPRIO interpretation: 22 reset promotes PAI; InitPeripheralRegisters (every MainSubLoop, not service-only) writes 2B promoting OC1, PSEL write requires I=1. IC3 default above OC1/OC4; prior dynamic ordering inaccurate. Actual write-state still open. COP CR=01 minimum 131072 E cycles, P0 conditional watchdog service HB>AC. [Audit](engine-test/rev-c4-experiment/irq-budget-cop-main-audit.md).
- [x] 65536 main pacing arithmetic cases, 32512 late aliases for 129..255 high-byte increments; up to 128 increments extra wait, not full trajectory. COP helper byte anchors and selected timing. [Verifier](engine-test/rev-c4-experiment/verify_main_pacing_cop.mjs).
- [x] 288 integrated stress cases / 55296 rises, corrected two priority profiles and synthetic aux workload; model P0 kicks can continue in main starvation. No actual COP reset/margin or real CPU budget established. [Model](engine-test/rev-c4-experiment/model_irq_budget_cop.mjs).
- [ ] Concrete main/subloop checkpoint paths, mask and HPRIO I-state, real P0 kick offsets/reentrancy and compare/aux scheduling, external watchdog hardware, full current regression. No firmware/OEM/calibration changes, CI requested or BIN/XDF; guard retained, AIS/RPM separate.

### Main / subloop CFG and checkpoints — 2026-12-03

- [x] Direct-call CFG inventory on reconstructed C4+DTC: main 14/55 closed; A 3/5, B 3/5, C 3/9, D 4/4, E 2/2, F 3/16, G 4/5, H 5/5. Closed root D/E/H 186..230 /133..170 /213..257 E cycles. No whole-main bound. [Audit](engine-test/rev-c4-experiment/main-subloop-checkpoint-audit.md).
- [x] 256 scheduler masks and 4096 pass sequence, correct LSB selection and request cadence, no coalescence in seeded normal sequence. Main COP AA +144 cycles from 92D9, HPRIO +51; selected local SEI/CLI windows extracted (max 127 E cycles among these, not global). [Verifier](engine-test/rev-c4-experiment/verify_main_checkpoint_masks.mjs).
- [ ] Qualify common loops 5BE0/5BFA/FAB0, ADC waits, B47A interpolation and AIS/CCD/DRB targets; rerun roots, actual I-state, complete mask and COP gaps, hardware and latest full regression. No firmware/OEM/calibration changes, CI requested or BIN/XDF; guard retained, AIS/RPM separate.

### Shared main helpers / conditional closure

- [x] 5BDD fault-history loops each <=8, 99 structural paths 101..483 E cycles; FA9D count-dependent timing (zero count underflow envelope), 160 raw immediate ROM pointer patterns count 1..10; RAM 0101 pattern unqualified. B437 three indirect interpolation calls resolved, 333..363 E cycles. Fixed ADC delays and conditional healthy CCF bound E258 <=198 body /191 mask cycles. [Audit](engine-test/rev-c4-experiment/main-shared-helper-audit.md).
- [x] Conditional C4+DTC CFG rerun: main 32/55 closed, A4/5 B5/5 C7/9 D4/4 E2/2 F13/16 G5/5 H5/5. ROM-local sensitivity B325..4506, G227..1201 cycles; not WCET or full execution. [Verifier](engine-test/rev-c4-experiment/audit_main_subloop_bounded_cfg.mjs).
- [ ] Prove table pointer/count provenance incl RAM and alternate entry, ADC readiness; resolve A 45F9 CCD, C 5FD9, F 248D/24F7/6508/6530, remaining main 23 calls, whole main mask/COP timing. No firmware/OEM/calibration changes, no CI requested, no BIN/XDF; guard retained; AIS/RPM separate.

### Remaining subloop dispatch / bounds — 2026-12-04

- [x] CCD 128 TX/16 RX slots, 65536 TX arithmetic fixtures; resolve 45F9/4615. 5FD7 error reset loop up to 256 iterations (A=0 conditional), C4 tail included. 6508/6530 fixed 18 iterations; selected diagnostic mask 266..278 E cycles from SEI end to CLI end. [Audit](engine-test/rev-c4-experiment/main-subloop-dispatch-bounds-audit.md).
- [x] 2480 threshold scan: four iterations only with valid sentinel condition, RAM[0000] is trap cause byte, 262144 selected inputs, 130505 cross group if sentinel comparison fails; actual reachability open. 24E4 disabled under CONFIG2=80.
- [x] Conditional CFG: all eight subloop roots bounded under assumptions, Main 34/55; F envelope dominated by unresolved FA9D zero count. [Verifier](engine-test/rev-c4-experiment/audit_main_subloop_dispatch_cfg.mjs).
- [ ] Resolve remaining 21 main calls, table provenance, TrapCause sentinel and error timer producer reachability, full mask/COP timing and current regression. No firmware/OEM/calibration changes, CI or BIN/XDF; AIS/RPM separate.

### Main priority loops / nested dispatch — 2026-12-04

- [x] Bound 3306/4C78/4C8B/4DBE/5EB5/752E/B3EA/B528, resolve top-level AC/fan/AIS tables; conditional main 42/55. Resolve nested AC/fan/AIS dispatches, main 45/55 (81.8%). [Audit](engine-test/rev-c4-experiment/main-priority-nested-dispatch-audit.md).
- [ ] Priority: remaining 10 calls 931E/9330/9333/9351/935D/9385/938E/9391/9394/939A. Separate healthy SCI/ADC, normal run, shutdown, diagnostics and flash service conditions; prove alternate FAB0 entry and fault-scan scratch preservation.
- [ ] **Mandatory user-requested follow-up after priority main work: SubLoop F** — resolve E3C3/E477 table pointer/count provenance and other FA9D calls; verify 2480 RAM[0000] sentinel/sensor reachability, recalculate normal and conditional worst-case F timing and IRQ mask/COP gaps. Do not accept 2241080 E cycle generic envelope as operating time or mark F qualified. Then full Main/COP/dynamic timing and latest static regression.
- No firmware/OEM/calibration changes, CI or BIN/XDF; guard retained, AIS/RPM separate.

### Main mode separation / F refinement — 2026-12-04

- [x] Resolve FA9D tail paths; separate key-on FB10 return and healthy SCI TDRE bound; conditional main 47/55, key-on 49/55. Cruise, fault-bit scan and link tables resolved under scratch/pointer assumptions; key-on 52/55. [Audit](engine-test/rev-c4-experiment/main-mode-f-closure-audit.md).
- [x] Selected key-on / no-active-DRB pass: 55/55 direct-call structural closure; 6514..30161742 E cycle envelope (generic FA9D maxima, NOT normal WCET). 4FDB 75..112, 552D 11, 5061 21 cycles; active diagnostic/shutdown modes remain open. [Verifier](engine-test/rev-c4-experiment/audit_main_idle_drb_cfg.mjs).
- [x] Mandatory F numerical refinement: E3D5/E422/E487/E4E4 X provenance E1FF (7) or E21A (4), nonzero counts; F 994..13196 cycles (0.497..6.598ms), conditional. No firmware speedup claim.
- [ ] Complete F qualification: TrapCause sentinel and sensor/trap state reachability, masks/COP and remaining pointer assumptions. Main refine nine dominant table-dependent roots, active DRB and shutdown, real I-state and COP gaps, integrated scheduler, DTC atomic/packet and full latest-image regression. No firmware/OEM/calibration changes, CI or BIN/XDF; C4 guard retained; AIS/RPM separate.

### Main table provenance / COP CPU intervals — 2026-12-04

- [x] Refine 27 FA9D calls + DDA7 tail, 10752 selected input/table index fixtures, all nonzero sizes and ordered axes; no generic FA9D fallback reported in selected idle-DRB CFG. Main 55/55, 6514..93895 E cycles (3.257..46.9475ms), conditional structural envelope, not WCET. [Audit](engine-test/rev-c4-experiment/main-table-provenance-cop-budget-audit.md).
- [x] COP CPU intervals: first AA to second 2956..46165 cycles, second to main RTS 3414..47586, second to H AA max 47890 (incl dispatcher). No interrupt latency/pacing or real reset prediction. [Verifier](engine-test/rev-c4-experiment/audit_main_cop_cpu_budget.mjs).
- [ ] Refine B3EA/3D table dimensions, correlated paths and error-scan limits, full F TrapCause/trap/mask qualification (mandatory); then dynamic IRQ/main/COP/pacing, active DRB/shutdown, DTC atomic/packet and latest regression. No firmware/OEM/calibration changes or CI/BIN/XDF; guard retained, AIS/RPM separate.

### Axis-based 3D / COP refinement / F trap sentinel — 2026-12-04

- [x] B3CA 3 call sites / 4 tables 9x9, max 8 back edges, 262144 arithmetic cases no mismatch; 4416 one-past ROM reads at zero fraction, no output effect in model. Main conditional 6514..76039 E cycles, COP first-to-second 2956..40213; second-to-main-RTS 3414..35682. Not elapsed IRQ-inclusive WCET. [Audit](engine-test/rev-c4-experiment/main-3d-cop-f-trap-sentinel-audit.md).
- [x] F sentinel conditional defect: trap byte survives common reset; 2480 dereferences 0000 and can scan into code. Single IRQ cause80 cold ADC196 -> temp127, group0, 17 iterations flagC4 instead of 4 flag00. 18432 selected calibrated sensor/trap fixtures, 262144 synthetic byte/group cases. No full reset/hardware reachability proof. [Verifier](engine-test/rev-c4-experiment/verify_subloop_f_trap_sentinel.mjs).
- [ ] Priority: isolated null-pointer terminator candidate review, preserve trap log; test 2480/24E4 (24E4 inactive CONFIG2=80), reset/F timing, all flags; F remains conditional. Refine AIS/fault paths and real I-state/IRQ/COP/pacing, active DRB/shutdown, DTC atomic and current regression. No firmware/OEM/calibration changes or CI/BIN/XDF; guard retained, AIS/RPM separate.

### Temperature sentinel experiment — 2026-12-04

- [x] Table-only candidate: eight null terminators point at own ROM zero; 17 changed bytes vs C4+DTC incl checksum, all 145 manifest entries and vectors unchanged. Independent SHA-256 matches expected C3/C4; candidate 7ad64a152073fbb62fd5013cf31b3364c9e2d48e202a53ab40e2ca53ea9a0578. No code cave, RAM, stack or cycle overhead. [Builder](engine-test/rev-c4-experiment/build_temp_sentinel_experiment.py), [audit](engine-test/rev-c4-experiment/temp-sentinel-candidate-audit.md).
- [x] 655360 selected paired fixtures across both enabled routines; no output/iteration mismatches, no RAM00 dereference; 2480 64..142 E, 24E4 70..148 E. Y differs at terminal; three known direct callers verified no Y read before overwrite in selected CFG. F 994..13196 E previous conditional bound unchanged, TrapCause=0 premise removed for candidate; full new-image CFG, IRQ ABI and reset hardware trace remain open.
- [ ] Refine AIS/fault timing and scratch state, actual Main/IRQ/COP/pacing, active DRB/shutdown, DTC atomic/packet and full candidate regression including separate AIS option. No firmware/OEM/calibration changes or CI/BIN/XDF; guard retained, no engine approval.

### AIS / fault carry correlation — 2026-12-04

- [x] AIS 30 direct record call sites / 20 records, 27 immediate BCS pairs, correlate getter target and carry outcome; 3514 525..5201 E vs prior upper8626. Fault 5C2F descriptor-specific 11..3627 E vs8228; mask89 producer-only sensitivity2191 E, not proof of exclusive writers. [Audit](engine-test/rev-c4-experiment/main-ais-fault-correlated-audit.md).
- [x] Fault outer-loop 65536 mask/carry, 256 countdown, 4080 arrival fixtures, zero mismatch; 278528 local mask windows 8 E; handler durations stubbed, Temp3/4 preservation open. [Verifier](engine-test/rev-c4-experiment/verify_main_fault_scan_correlated.mjs).
- [x] Re-run selected main CFG on C4+DTC and C4+DTC+sentinel, identical timing rows; 55/55 main 6514..68013 E, first AA to second 2956..36788, second to RTS3414..31081. F 994..13196 E, sentinel fallthrough 130505->0 on candidate. No IRQ-inclusive WCET or full regression.
- [ ] Actual I-state and scratch lifetime, including 5C2F Temp3/4, nested IRQ/P0 COP interleavings, elapsed Main/F pacing/COP; active DRB/shutdown, DTC atomic and latest full regression. Keep guard, separate AIS/RPM, no working ROM/OEM/calibration changes or CI/BIN/XDF.

### IRQ scratch / reset I-state — 2026-12-04

- [x] Inventory 10 normal vectors and 4 TIC1 phases on sentinel candidate; no direct F4..F8 writes in explored graph, CrankFaultRequests direct writers 7DAC/8921/8926 mask89. Indexed writes and 1AC4/B47A/B490/B4A1 remain open. [Audit](engine-test/rev-c4-experiment/irq-scratch-reset-i-audit.md).
- [x] Reset call/return I-state 1909 states: E2B6 CLI before 92BD; first main entry I=0 in selected normal path. Reset HPRIO22, main HPRIO2B write at6745 with I=0 cannot update PSEL under HC11E documented rules; PAI priority remains conditional on MCU variant/no intervening writer. Actual readback/subsequent pass proof open. P0 tail FEE0/FEEF I-aware; no nesting claim.
- [ ] Resolve indexed write aliases and remaining IRQ dispatch, prove Temp3/4 preservation, subsequent Main I-state and HPRIO, COP/heartbeat interleaving incl P0 and dynamic elapsed scheduler. Active DRB/shutdown, DTC atomic, full regression and bench remain open. No working ROM/OEM/calibration changes or CI/BIN/XDF; AIS/RPM separate.

### IRQ dispatch / small handler alias — 2026-12-04

- [x] ISO 1AC4 18 states, 323 selected (PC,state) combinations, all next states0..17; 29 direct 0486 writers in state machine, no direct writes in Validate/Build. Reset clear includes0486 if SP04FF. 238 invalid state values (18 aliases,220 beyond table), no reachability claim. [Audit](engine-test/rev-c4-experiment/irq-dispatch-small-alias-audit.md).
- [x] Include service1/2 PID table targets and B47A/B490/B4A1 signed/unsigned targets; all ten normal IRQ graphs no open transfer with conditional target sets. OC1 1862 nodes/81 indexed sites, TIC1 2584/124. Validation-to-use and stack provenance still open.
- [x] Eight small IRQs: 14/14 indexed writes resolve to peripheral addresses, no overlap F4..F8/005B/0486. [Verifier](engine-test/rev-c4-experiment/audit_small_irq_index_alias.mjs).
- [ ] Large IRQ index/stack alias (205 graph sites), full scratch/ISO state lifetime, subsequent I/HPRIO, P0 COP/heartbeat and elapsed dynamic IRQ/Main/F pacing. Active DRB/shutdown, DTC atomic, full regression and bench open. No working ROM/OEM/calibration/CI/BIN/XDF changes; AIS/RPM separate.

### Large IRQ index provenance / ISO DTC Y lifetime — 2026-12-04

- [x] Conservative index interval + callee may-write summaries: 161/205 selected large IRQ indexed sites qualified; bounded erase loops 5465/5470 add2 =>163/205 (OC1 47/81, TIC1 116/124), no protected overlap among qualified sites. [Audit](engine-test/rev-c4-experiment/large-irq-index-iso-y-audit.md).
- [x] New conditional ISO service03 Y lifetime witness: DTC response leaves Y=ToggleBits ROM, returns through1448 to AIS using Y as0400; 46 selected single-bit DTC fixtures (26 ROM-bit-set /20 clear), examples 0136 mask02 code0340 -> YD9E3, 0138 mask02 code0403 -> YD9E5. [Verifier](engine-test/rev-c4-experiment/verify_iso_dtc_y_lifetime.mjs). Not full CPU/physical reachability, no ROM corruption claim or patch.
- [ ] Priority: full diagnostic Y/ABI trace, evaluate isolated preserve/reload candidate, remaining 42 large index sites incl 8 TIC1 stack/pointer writes and ISO buffer bounds; prove Temp3/4 and subsequent I/HPRIO, COP/heartbeat and elapsed scheduler. Active DRB/shutdown, DTC atomic/full regression/bench open; no production ROM/OEM/calibration, CI/BIN/XDF or AIS/RPM changes.

### ISO Y reload / local stack / buffer bounds — 2026-12-04

- [x] Isolated Y reload: JMP1448->FEF5, JSR1ABA, LDY0400, JMP144B. 10 cave bytes/13 changed incl checksum, +10 E, no extra stack or RAM. Caller NZV dead until first overwrite; 32 additional OC1 index sites resolve. Exact-base builder not independently launched, cave and full ABI/stack qualification open. [Builder](engine-test/rev-c4-experiment/build_iso_y_reload_experiment.py), [audit](engine-test/rev-c4-experiment/iso-y-reload-stack-buffer-audit.md).
- [x] Seven local TIC1 stack writes qualified subject to frame integrity, 391 SP fixtures; TIC1 123/124. 8041 cylinder pointer remains: 10/256 raw FB inputs map to valid 4 entries; 246 outside, no actual reachability claim. [Verifier](engine-test/rev-c4-experiment/verify_tic1_local_stack_alias.mjs).
- [x] Candidate OC1 81/81 conditional: 77 interval sites +2 erase loops +1F2B checksum (35 immediate loads, 34 branch predecessors) +1D8B RX (048E..0494 invariant). Combined204/205; small IRQ14/14. [Buffer verifier](engine-test/rev-c4-experiment/verify_iso_buffer_pointer_bounds.mjs).
- [ ] Resolve phase-local FB/8041, full stack high-water, cave/optional-overlay/ISO ABI regression, subsequent I/HPRIO, COP/heartbeat and elapsed IRQ/Main/F scheduler, active DRB/shutdown and DTC atomicity. No working ROM/OEM/calibration/CI/BIN/XDF changes, AIS/RPM separate, no engine approval.

### Cylinder pointer / stack / foreground I-state — 2026-12-04

- [x] 8041: 7F35 dominates8020 in selected TIC1 graph; 65536 counter/pattern fixtures, successful FB1/2/4/8, zero invalid destination, max4 comparisons. Raw counter>=64 can compare beyond table; actual counter reachability still open. Large indexed205/205, small14/14 conditional on selected graph, no nesting and frame/alias invariants. [Audit](engine-test/rev-c4-experiment/cylinder-pointer-stack-i-state-audit.md).
- [x] Normal IRQ stack: account 8D7B explicit PULX return discard, FED8 saved-I guard. 5576 selected masked states, no imbalance/CLI/TAP; peaks TIC1 28, OC1 22, IC2 11, other7 9 bytes incl hardware frame. Main20, F11, selected total main+TIC1 48/60 bytes (12 spare), F+TIC1 39/60 (21 spare), conditional upper envelope not measured high-water. [IRQ verifier](engine-test/rev-c4-experiment/audit_irq_masked_stack_cfg.mjs), [Main verifier](engine-test/rev-c4-experiment/audit_main_stack_i_state.mjs).
- [ ] Priority: C exits I=0 or1 in structural graph; qualify I=1 path and subsequent HPRIO acceptance, then COP/heartbeat interleavings and elapsed Main/F scheduler, full active DRB/reset/stack/alias regression, DTC atomic, bench. No working ROM/OEM/calibration/CI/BIN/XDF changes; separate AIS/RPM and Y reload, no engine approval.

## Current execution order — reconciled 2026-12-04

This section takes precedence over historical next-step entries above; completed historical evidence is retained. Consult [canonical register](https://github.com/DDex89/ECU-Test-Bench/blob/main/RESEARCH_REGISTER.md) (private bench repository) and [FCC references](../RESEARCH_REFERENCES.md) before starting a subsystem. Pin exact ROM/revision and only run new work for an uncovered condition or changed bytes.

- [x] Reconcile six repos and register current FCC candidate 219/219 selected indexed writes, stack/I-state and independent Enhanced-255 DRB evidence. No new execution or firmware changes in this sync.
- [x] P0 static (selected normal C4 paths): C timer codes1/2 exclude mask80; 8192 total/1024 C input cases, C exit I=0 for both inputs, A-H preserve I=0. Normal Reset/Trap HPRIO22 and Main2B with I=0; PAI remains promoted under HC11E rule. Global diagnostic/indirect writer and hardware readback remain open. [Audit](engine-test/rev-c4-experiment/subloop-c-hprio-state-audit.md).
- [ ] P0 reset/shutdown: import existing bench cold/warm/save/rekey/corruption results; compare exact C4 deltas and remaining retained RAM/EEPROM, reset/trap and mask transitions.
- [ ] P0 integration: reuse ECU-Test-Bench binary CPU, engineProbe and irqDevice. Pin exact C4 and separate overlay hashes, disable unintended Enhanced-255 overlays and FDIV override; qualify device semantics and log actual stack, PC, masks, COP/heartbeat and compare/capture deadlines. One dynamic evidence owner, no parallel simulator.
- [ ] P1 open coverage: active DRB/ISO (generic RAM access, shared scratch, DTC atomicity), counter/phase lifetime and actual 8041 selection, cave/ABI and full cross-overlay regression; distinguish selected static coverage from hardware/whole-ROM acceptance.
- [ ] P2 optimization only after dependency map reviewed, one candidate at a time. No firmware changes, CI, BIN/XDF publication or hardware until separately authorized; positive-gauge guard remains, AIS/RPM separate, 8000 RPM active fuel unqualified.

### C/HPRIO reconciliation — 2026-12-04

- [x] Selected false C masked return eliminated by actual 5FC3 timer arguments; 1475 graph states per input I, 11-byte peak unchanged. Existing Test-Bench irqDevice already gates PSEL writes on I; reuse for dynamic validation. PAI-first primary normal profile, OC1-first sensitivity. No new firmware or CI. Next P0 reset/shutdown exact C4 delta, then shared SIL/COP.

### Reset delta integration — 2026-12-04

- [x] Reuse existing source reset/retention audit, previous Enhanced-255 SIL and C4 BARO helper suite; new C4+DTC vs sentinel+ISO-Y actual selected boot replay in ECU-Test-Bench: 132 cases/image, 11 vectors, all boot, 44 warm/4 trusted BARO, no oracle mismatch. All 12 IRQ Trap fixtures 01FD=C4->00. [Primary report](https://github.com/DDex89/ECU-Test-Bench/blob/5e7a3514b10fb711a74630028a6153cd349bf67d/profiles/FCC_C4_RESET_DELTA.md) (private bench repository).
- [ ] P0 remaining: exact C4 key-off/rekey retained RAM round trip, qualified O2 shutdown/ADC/link path, EEPROM writer domain, physical reset/atmosphere, full strict dynamic IRQ/COP replay. No firmware or OEM changes, CI, binary publication or hardware.

### Shutdown/EEPROM common evidence — 2026-12-04

- [x] Selected shutdown round trip: 8 scopedRAM +24 FDIV sensitivity conditional runs complete, 4458 retained checksum; 16 strict/ADC-only attempts stop at6175, no strict qualification. Composite exact SHA 81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13 independently matched. [Canonical Test-Bench report](https://github.com/DDex89/ECU-Test-Bench/blob/89b949f891f377222af9b2cb4536bb4ab61cd37a/profiles/FCC_C4_SHUTDOWN_DELTA.md) (private bench repository), existing research ID FCC-C4/5007033/SHUTDOWN-EEPROM-02.
- [x] Selected composite EEPROM writer:106496 cases/607488 checks, no mismatch, all B600..B6FF offsets; synthetic commit on enable. Countdown3->1, continuation holds3, odd pass skip. Retain separate DRB producer cases; do not add overlapping coverage counts.
- [ ] P0 next: qualified O2 heater/rekey (ADC/Link/TOC2), EEPROM failure/partial-write/power-loss, actual MAP producer and strict IRQ/COP integration. No new ROM, CI or hardware.

### Qualified O2 rekey — 2026-12-04

- [x] Selected heater rekey: 4/4 actual instruction paths reach Main, retained checksum matches, ADC/TOC2 model no early reads/aborts; confirms97D2->FB8B->RESET. Seeded qualified entry/counter, explicit ACK input, no accepted IRQ or COP expiry. [Canonical bench report](https://github.com/DDex89/ECU-Test-Bench/blob/450e76baf9829a6e75ca5de486bad64e7a9c6e01/profiles/FCC_C4_HEATER_REKEY.md) (private bench repository), FCC-C4/5007033/O2-REKEY-01.
- [ ] Remaining O2 state3/4/5 natural progression, rekey during waits, ADC stall/COP; next EEPROM failure/partial-write and strict integrated MAP/IRQ/COP. No firmware, CI, hardware.

### EEPROM failure / reset queue follow-up — 2026-12-04

- [x] [Bench failure audit](https://github.com/DDex89/ECU-Test-Bench/blob/a2d5061810e4131785a7ae8cf9ba66e5bb21b01d/profiles/FCC_EEPROM_FAILURE_AUDIT.md) (private bench repository): 48 selected C3 writer/fault fixtures, 72 interrupted-writer/reset fixtures. Shared DTC slot/59.2 dependency, 66 pending requests cleared by reset. No physical EEPROM timing or whole-composite proof.
- [ ] Remaining EEPROM: slot reclamation, multi-byte producers, composite fault-helper and active diagnostics, physical brownout. O2 heater state3/4/5 and rekey remain with existing agent; do not duplicate. Coordinate strict MAP/IRQ/COP integration. No firmware, CI or hardware.

### FCC-HC11/5007033/DTC-EEPROM-LIFECYCLE-01 — 2026-12-04

[Primary bench evidence](https://github.com/DDex89/ECU-Test-Bench/blob/8711139c166ef74e4c4543eec1b779401acacec7/profiles/FCC_DTC_EEPROM_LIFECYCLE.md) (private bench repository): 4608 slot-aging cases /13824 assertions; 15 conditional writer/aging sequences; 4 erase fixtures; two real handler chronologies confirm asymmetric Link53→EEPROM63 suppression. Eight multi-byte failure fixtures show continuation after abandon; 65536 pair-reader cases accept only 4A B5. EMR normalized instructions equal across four stock families. No O2 overlap. Conditional aging sequences eventually abandon without replenishment; no elapsed or physical wear claim. Successful marker counter reset and invalidation are not transaction-atomic. O2 heater progression remains separately owned (new commits b9b75c5/df912fc/54639c1). Next EMR ring consistency in scheduled families, continuation ownership and active diagnostic aliases; no firmware changes, CI or hardware.

## Active node rule — 2026-12-04

One active functional node until scoped software/SIL closure; only critical blocking dependencies can change priority. Record other dependencies for later. Independent additional audits allowed; reconcile conflicting/overlapping evidence in common registry before closure. Physical qualification separate; no claim of completed hardware. Current active node **O2**; overrides earlier EEPROM-next ordering. EEPROM parallel failure audit acknowledged, further EEPROM deferred.

- [x] O2 heater state progression 10 selected cases; admission/baseline/heating/cooling129044 suffix cases, no mismatch; OBD init512. Both descriptors enabled, source scheduler dormant. [Canonical report](https://github.com/DDex89/ECU-Test-Bench/blob/ee6db2523743b934a18a4260b64c1853defc6465/profiles/FCC_C4_HEATER_STATES.md) (private bench repository), FCC-C4/5007033/O2-HEATER-STATES-01.
- [ ] O2 remaining: full retained heater status save/warm init and DTC visibility, normal producers, response/downstream/feedback inventory; accepted OC1 scratch/ADC/Link/TOC2, rekey during waits, stuck ADC/COP, natural full duration and overall timeout; reconcile independent O2 audit. Close O2 before EEPROM except critical dependency. No firmware/CI/hardware.

### O2 retained result and ISO publication — 2026-12-04

- [x] 24 selected heater save/reset/init scenarios all reach Main; active result C0/D0, C8/D9 or80/90 retained, inactive reenabled80; fault bytes0135..0148 zero through first Main. 1920 PID01 and131072 PID14/15 direct response cases match data/checksum; shared AF trim. [Canonical report](https://github.com/DDex89/ECU-Test-Bench/blob/d768de6628d361e7ff884e77c225d9038a47930d/profiles/FCC_C4_O2_RETENTION_ISO.md) (private bench repository), FCC-C4/5007033/O2-RETENTION-ISO-01.
- [ ] Active O2: accepted OC1 ADC/scratch/Link/TOC2, rekey during waits/stuck ADC/COP, natural timing; live O2 feedback/adaptive/fault producers and dormant monitor distinction, active diagnostic transport/read/clear. EEPROM deferred until O2 closure. No firmware/CI/hardware.

### FCC-HC11/5007033/O2-FEEDBACK-01 — 2026-12-04

[Primary bench evidence](https://github.com/DDex89/ECU-Test-Bench/blob/406bd3e8d049aa4e2f9e14622edbb56c8c92d486/profiles/FCC_O2_FEEDBACK_AUDIT.md) (private bench repository): 262144 signed O2 update cases across normal/negative inhibit/diagnostic override/invalid BARO; zero mismatch. Actual C3 write guard included. Normal ADC, closed loop, adaptive fuel and idle spark dependency map; B559 two table pointers differ; other factory families call OBD scheduler absent B4CC. EE.0 shared with active legacy O2 diagnostic. Independent feedback slice within active O2 node. Heater dynamics, retained status and ISO PID publication remain with existing agent, no overlap with their commits ea66e54/1032bb73. EEPROM/EMR deferred under current sequential closure rule. No firmware/CI/hardware. Next coordinate normal feedback/adaptive proof and remaining O2 node closure.

### O2 accepted OC1 and stalled ADC — 2026-12-04

- [x] Selected direct O2 sample interleaving:56/56 incl8 controls,1248 accepted OC1, zero protected scratch/register/ADC mismatch. CCF stall:8 cases over4 poll sites, no COP service after stall for >163840 E; actual expiry not modeled. [Canonical report](https://github.com/DDex89/ECU-Test-Bench/blob/a810d047642240884db4e6063ad2586c888852ba/profiles/FCC_C4_O2_OC1_ADC.md) (private bench repository), FCC-C4/5007033/O2-OC1-ADC-01.
- [ ] Active O2: full qualified lifecycle accepted OC1, Link stuck-high/rekey during waits, actual COP expiry/reset and natural duration; reuse C3 O2-FEEDBACK-01 and check composite delta/adaptive pressure/timer ownership, active/dormant diagnostics. EEPROM deferred; no firmware/CI/hardware.

### FCC-HC11/5007033/O2-ADAPTIVE-02 — 2026-12-04

[Primary bench evidence](https://github.com/DDex89/ECU-Test-Bench/blob/0c712baea7050c0e71d6c9b6050551e20cb3daf8/profiles/FCC_O2_ADAPTIVE_AUDIT.md) (private bench repository): 458752 selector cases/1835008 checks, 143360 other write cases/430080 checks, zero mismatch. P0: BCS 4D06 lands at overwritten CLI 4D2F (JMP operand 79, ROL A600); 6 images reproduce, 238 below-timer C3 fixtures stop at ROM write with I set. 242 forced out-of-range pointers write outside adaptive area; natural corruption unproved. **P0 experimental revision blocker; no engine approval.** Correct path must preserve CLI and cell readback; no correction applied. ROM-write-ignore callback blocked by existing emulator protection, physical outcome unverified. O2 IRQ/ADC work separately registered by other agent (a810d04, 9fbf64d); EEPROM deferred. No firmware, calibration, CI or hardware changes.

### FCC-HC11/5007033/O2-LIVE-TARGETS-03 — 2026-12-04

[Primary bench evidence](https://github.com/DDex89/ECU-Test-Bench/blob/87ebbc98f332b061154ef8f4db536eb6b9d232be/profiles/FCC_O2_LIVE_TARGETS_AUDIT.md) (private bench repository): P0 second live target 4C68: BMI4C43/BHI4C64 jump to JMP operand8F (XGDX), execute unintended ramp routine, AF unchanged but A/B/X changed; six images reproduce. Four composed selector→update paths reproduce 4D2F, four corrected memory fixtures return. 5880 adaptive +65281 feedback reject comparison cases,142322 checks, zero mismatch. 51 selected hook windows/1042 annotated pointer words screened, seven interior labels, four live collisions (8058/8D03 already fixed C4), three internal labels qualified locally. **Both O2 live targets remain P0 in working images.** In-memory repair is not a release candidate: E14E is diagnostic table space, cave ownership not qualified; no BIN emitted. Existing O2-FEEDBACK-01 only checked AF, not registers. [Isolated regression wrapper](https://github.com/DDex89/ECU-Test-Bench/blob/b1f617638266e6521a78570d25a3587accd0a518/tools/probe_fcc_o2_live_targets.mjs) (private bench repository) saved, standalone CLI not independently launched. No working firmware/calibration changes, CI or hardware. Reconcile with existing O2 heater/IRQ agent, no duplicate tests, EEPROM deferred.

### FCC-HC11/5007033/O2-NO-CAVE-04 — 2026-12-04

[Primary bench evidence](https://github.com/DDex89/ECU-Test-Bench/blob/28239c3305ff472ee4ab0bfdcaad45a5eddf96e9/profiles/FCC_O2_NO_CAVE_AUDIT.md) (private bench repository): No new cave: rewrite existing 4D06..4D1C using signed overflow result sign, CLI then BCS 4D30; preserve 4C44/4C65 RTS redirects. 22 changed bytes incl checksum, no manifest/vector overlap. 114688 full ABI/RAM comparisons,2400 redirect comparisons,22400 composite source-oracle fixtures,224 accepted/rejected TOF pairs,324896 assertions zero mismatch. No E14E usage. Both P0 defects remain in original working images; no-cave variant verified in memory only. [Saved regression](https://github.com/DDex89/ECU-Test-Bench/blob/3a98487e8b67ea44d26aba73d234e4509ba55b66/tools/probe_fcc_o2_no_cave.mjs) (private bench repository) wrapper not independently launched. No working ROM/calibration/CI/hardware changes. Independent CCD/DRB and heater evidence preserved; EEPROM deferred.

### Spark resource priority — owner decision 2026-12-04

- [ ] **? Snapshot Commit/Discard compaction — is it necessary at all?** Optional, deferred. Only 2 additional ROM bytes, costs +3 E in masked Commit; four local return-boundary admission differences in [IRQ-19](https://github.com/DDex89/ECU-Test-Bench/blob/0b6b2218503a0670165f07543422b1d9a0915fcd/profiles/FCC_C4_SPARK_COMPACTION_IRQ.md) (private bench repository). Revisit only if actual qualified placement cannot fit without those bytes and deadline evidence warrants it. Do not block Spark on this optional optimization.
- [ ] Continue qualification with StartFuel, FeedbackGuard and layout-only Row0, original Snapshot cleanup retained. Candidate extra code bytes 16; no qualified allocation yet. Continuous caller/IRQ and compare timing, then resource lifetime and Spark validity. Stock-first separate; no firmware/calibration/CI/hardware changes.

### Phase0 timing decision — 2026-12-04

- [ ] **? StartFuel five-byte compaction — necessary?** Deferred pending actual placement necessity and timing qualification. Selected adjacent TIC1/OC1 cases show up to1132 E modeled force-output shift despite the local -10 E speedup. Do not include in preferred candidate. [PHASE0-22](https://github.com/DDex89/ECU-Test-Bench/blob/e108f6f50cae4d6e88261405d2144190b4759d8d/profiles/FCC_C4_SPARK_COMPACTION_PHASE0.md) (private bench repository).
- [ ] Prefer FeedbackGuard and layout-only Row0. Retain original StartFuel and Snapshot. This supersedes the preceding three-change preference; only 11 newly recovered bytes, 37 across three candidate runs (plus original single DFFF byte); no allocation yet. Qualify resource ownership, wider integrated timing, then independent Spark validity and publication. Snapshot question-mark TODO remains deferred. Stock-first separate.

## Deferred calibration reference documentation — owner decision, 2026-12-05

**Priority: deferred documentation backlog, not a gate for ongoing functional research.** Complete the active O2/Spark investigation and unresolved evidence gaps first; preserve the existing stock-first sequence. Do not repeat completed document searches without new sources.

- [x] Baseline completeness audit: [460-row EN/RU reference audit](https://github.com/DDex89/ECU-Test-Bench/blob/d2e033dfc2f4c89780936452ba93e671b67301dc/profiles/FCC_CALIBRATION_REFERENCE_COMPLETENESS_49.md) (private bench repository): 252 absent descriptions, 208 present descriptions copied between EN/RU, untranslated long names and descriptions, no explicit per-description source markers under the selected heuristic.
- [x] Baseline XDF/documentation inventory: [81-position review](https://github.com/DDex89/ECU-Test-Bench/blob/d1713005936a252bea20e63c10643dcebc47969c/profiles/FCC_C3_DOCUMENTATION_REVIEW_49.json) (private bench repository), [revision history](https://github.com/DDex89/ECU-Test-Bench/blob/6a827dbe01747e85e6dd81320852ffeecd0f0e17/profiles/FCC_C3_DOCUMENTATION_HISTORY_49.md) (private bench repository). 34 XDF blank descriptions; 57 raw labels; 10 overlap. 20 exact reference pairs with descriptions, 2 incomplete, 59 no exact hit.
- [ ] Complete full reference audit by functional block; establish provenance for existing 208 descriptions, fill 252 missing descriptions only from substantiated evidence, explicitly mark unresolved entries.
- [ ] Complete documentation of the 81 XDF review candidates, including units, meanings, data types and consistency of descriptions, without guessing or changing calibration values.
- [ ] Translate verified long names and descriptions in RU reference, retain exact symbols and preserve traceability; verify EN/RU consistency and review the final documentation.
- [ ] Maintain documented distinction between metadata consistency, source evidence, functional qualification and physical validation.

Active research remains prioritized: close outstanding functional and evidence gaps; RAM-OWNERSHIP-49 remains 30/42 with 12 outstanding rows and no qualified additional ROM. Emulator qualification proceeds separately. No new allocation, production firmware, ASM, FLASH, XDF, calibration, CI or hardware changes authorized by this documentation item.

## Deferred B4C2 physical part-number provenance — owner decision, 2026-12-05

- [ ] When an actual ECU labeled 5269646 becomes available, independently document its physical part number and read-only image identity; compare against the owner-supplied archive labeled 5289646 and the existing 5269646 manifest. If an ECU labeled 5289646 becomes available, perform the same provenance comparison. Determine whether these are distinct part numbers or whether the third-party archive/manifest labeling is mistaken. Preserve archive/member names as supplied (5289646), and keep the manifest association with 5269646 explicitly separate from verified physical hardware identity. Existing size/SHA-256 match remains valid; neither labeling hypothesis is established by that match alone. Low priority, opportunistic hardware audit; does not invalidate F01 reference-content acceptance or block ongoing research. No firmware or calibration modifications.

Evidence: [F01 reference intake](https://github.com/DDex89/ECU-Test-Bench/blob/8f80581cd5a9615937a7889e131fc8a0526358cb/profiles/FCC_STOCK_F01_REFERENCE_INTAKE.md) (private bench repository).

- [ ] Compare the calibration content of independently identified 5269646 and 5289646 images byte-for-byte when both become available. Use the current qualified repository definitions to distinguish calibration differences from code, identification fields, checksums and read errors; keep the original images unchanged. Acceptance: at least one reproducible, genuine calibration difference establishes distinct calibration variants; identical calibration content alone does not establish identical physical hardware or part-number provenance. Retain this as a deferred, non-blocking audit.
