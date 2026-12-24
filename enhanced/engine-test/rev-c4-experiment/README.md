# FCC Enhanced — C4 stack snapshot experiment (source only)

**Bench research, not a released firmware. No engine approval. No positive-gauge injection commands. C3 BIN and XDF remain unchanged.**

**2026-12-24, build only the top layer:** `build_fast_experiment.py`, SHA-256 `c5bb970db16b872e205dba66d4b5adf03113c0b02558cec9a6b0d6d41ce7cd0b`. It adds the repairs of OEM Bugfix that C4 did not have yet and the faster arithmetic of [OEM Fast](../../oem-fast/README.md#enhanced-c4), results unchanged. Its input is the layer below.

**2026-12-24, atmospheric parity:** `build_atmospheric_experiment.py`, SHA-256 `f381482d401310097ada64886e3d6bdc5ac3d2a8837c94691d94be6dc965bff7`. The first run of the whole controller showed that everything below it starts the engine only once after a battery disconnect, needs 160 instead of 48 ms per main loop pass at 6500 rpm and cuts the fuel at full throttle after a descent; the layer makes C4 behave like the original up to 111.6 kPa. See [atmospheric parity](atmospheric-parity.md). It replaces the reset, BARO and fault-cut rules described further down.

**2026-12-23, lower layers:** `build_stack.py` and every layer up to ISO-Y inherit the Rev C branch-target defect ($4D06 -> $4D2F, $4C43/$4C64 -> $4C68). Use `build_o2_targets_experiment.py`, SHA-256 `5a264d8427b8815a311e08375385076e68827976ef7a91518e443f7a26ea6cc1`. The lower builders are kept because the earlier tests pin their hashes. See [the repair report](o2-branch-targets-repair.md).

**2026-12-01 update:** a critical inherited defect in C2/C3 erased live RTS targets at $8058/$8D03. The corrected C4 builder restores both; see [extended control-flow audit](control-flow-audit.md) for 8,064 executed suffix cases, exact corrected SHA, static stack and masked timing results. The historical C2/C3 images must not be executed in normal connected bench operation. The original stack-only experiment is superseded.

**Latest 2026-12-01 correction:** CheckRegime inherited a multi-bit BRSET bug from C3. Either fault now invalidates the publication; 90,112 selected state cases and 15,360 BARO reset cases are documented in [fault/BARO audit](fault-baro-audit.md). Then-current source-only SHA-256 was `d60a63c301c489f19cfb78ab09c0bba8d978b885b3c0bd4a61091d1adb1b0612` (147 bytes changed versus C3). The earlier stack-only and stack+RTS SHA results are historical, not a full regression of this revision.

**Latest knock recovery audit:** the OEM main-loop decrement of $C9 could overwrite an intervening crank increment. Corrected with a short IRQ-masked helper; 19,320 selected IRQ placements, zero nonserial results. Then-current reconstructed SHA-256 `cf20d0a7264a5eba99de209e10a249dbf21c9cfb76bed75efd0dc93b51e9eb0f`, 164 changed bytes versus C3. See [knock/state audit](knock-state-audit.md). Earlier SHA values and test suites are historical.

**Previous 2026-12-01 ADC audit:** OEM MAP diagnostic ADR1 can be overwritten by TOC4 knock sampling. A fresh IRQ-masked AN0 acquisition is added at the actual diagnostic read. Selected model: 11,850 wrong classifications before, zero after. Then-current SHA-256 `40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e` (183 changed bytes). [ADC/knock audit](adc-knock-audit.md). Keep OEM `src/` immutable; fixes are Enhanced-only overlays. All earlier SHA values are historical.

**Current source-only C4 identity:** `2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda` (193 changed bytes versus C3). Includes OEM crank activity lost-update fix; all previous SHA references below are historical. See [RPM/activity audit](rpm-activity-audit.md).

## Why replace the C3 global snapshot

C3 uses provisional $046A for its MAP sample. $046B is already
ObdMapKpa. The OEM DRB FASTDAX table also references both bytes.
A concrete indirect writer exists in stock source:
DRB_UseRAM2ForSpecialProgramRoutine ($52E4) sets X=$0438 and
branches to $5303; that routine adds the unsigned DRBPointer2 byte
and stores DRBPointer3 at 0,X. Its address domain is $0438-$0537,
including $046A (offset $32), $046B and the nominal stack.
DRBIIOuput_MM dispatches it through DRBFunctionTable, from the main
loop; this is a diagnostic operation, not evidence of an ordinary
asynchronous writer during modifier computation. Special RAM
program execution remains outside normal operating assumptions.
Do not claim a globally collision-free RAM map.

The experimental overlay removes the C3 MAP store and all six
direct references to that snapshot byte (one store, five reads).
Instead, mask normal IRQ and push clipped MAP ($8B) and RPM high
byte ($7A), then reuse the original C3 regime check. The caller is
the main-loop modifier; the two frame bytes are owned by that call
only. Retain atomic publication and existing dirty/ready logic.
No additional global RAM. Do not confuse RPM high-byte coherence
with a full RPM word or coherent $97 coordinate; do not confuse
clipped MAP with a 16-bit boost snapshot.

## Exact stack ABI

Capture entry $FE0A:
```asm
        sei
        ldaa    <$8B
        psha
        ldaa    <$7A
        psha
        pshx
        pshb
        jmp     >$DFE3
```
C3 restores B/X and reenables interrupts on its original main-only
path. Before staged base and other temporaries, TSX points to
RPM, then MAP, then the original caller return word. At every
lookup, account for return address and intervening pushes:

| Main or helper PC | Input | Offset from TSX |
|---|---|---:|
| $76F5 -> $FFC0 | MAP cold-load | 3 |
| $775F -> $FFC7 | MAP BARO factor | 6 |
| $7783 -> $FFCE | MAP air factor | 6 |
| $776C/$7790/$77FE -> $FE16/$FE1D/$FE24 | RPM | 5 |
| $77F0/$781B -> $FF49 | BARO minus MAP | 5 |
| $B572 -> $FF2E | MAPFAC, two temporary bytes | 11 |
| $B587/$DC91 -> $FF34 | MAPFAC, one temporary byte | 10 |

MAPFAC stubs save X before TSX, use the clipped sample only if
flags & $21 == $01, otherwise return live MAP16 for diagnostic
arithmetic. Each original caller immediately compares D, so
condition-code differences from the new selector are dead there.
The vacuum stub clobbers X; both original callers reload X before
using it. The lookup stubs restore their original table X.

Success path $FF6D -> $FE2B: set READY, remove the two snapshot
bytes, CLI, RTS. Discard $FF72 -> $FE32: remove the two staged
base and two snapshot bytes, CLI, RTS. No return address overwrite.
The single selected direct main entry is $935A -> $76A1.
Raw absolute JSR/JMP scan found only $7825 -> $B570 and only
$B5D7 -> $DC8D, and precisely the three known MAPFAC selector
calls. This is not a complete indirect-call proof.

The overlay uses 46 bytes of the exact $FE0A-$FE3F FF padding
between existing OBD and spark helpers, plus existing C3 stubs
and verified hook sites. Source builder checks C3 SHA-256 and
each old byte; the original stack-only experiment differed by 123 bytes, and the corrected experiment by 125 bytes including checksum; all 145
manifest calibration entries are unchanged. Original image
length 60,928 bytes and checksum $33 retained.

## Executed selected-opcode checks (original stack-only image)

Executed the patched image derived from the committed builder
against exact C3 using a separate JavaScript instruction model
of the same selected HC11 opcode subset. The repository Python
regression is provided for independent reproduction but has not
itself been executed in this follow-up. The following historical
counts precede the two RTS restorations; see the extended audit
for tests of the corrected image.

| Check | Result |
|---|---:|
| Stable numeric/flags equivalence C3, including synthetic edited tables | 1,280 PASS |
| Previously vulnerable artificial RPM transitions | 96/96 coherent |
| Individual unmasked IRQ placements with actual MAP conversion and synthetic RPM stores | 5,544 PASS |
| Published snapshot matching the captured MAP/RPM | 3,698 |
| Discarded transaction retaining prior publication | 1,846 |
| Post-commit invalidation of ready without undoing the commit | 2 |
| Retained-RAM selected cadence passes | 96 |
| Synthetic events in retained-RAM cadence | 144 |
| Permitted / blocked fresh command writes | 208 / 80 |
| Explicit vacuum recoveries | 48 PASS |
| Largest selected stack use | 42 bytes |

All checked calls returned to SP=$04FF and preserved the sentinel
at $046A. No mixed tuple observed in these tested cases. The first
IRQ sweep had an incorrect test oracle: it treated dirty/ready
after commit as proof the transaction was discarded. At $FE31,
an IRQ can invalidate a completed publication without reverting
its data. The corrected test records reaching the success RTS;
the full sweep passed on the same overlay, without code changes.

## Interrupt stack status

Reset initializes SP=$04FF. Prior audit identifies the nominal
$04C5-$04FF region (59 bytes). The observed 42-byte depth leaves
17 bytes relative to that nominal region in these fixtures only.
A second 9-byte hardware frame alone is not a proof that nested
handlers fit; their own calls and pushes must be included.

Earlier C1 analysis identified possible CLI through the fault
helper at $5FED. C2 replaced this helper with FaultMask at $FED8,
which preserves the incoming I bit; the replacement is inherited.
That removes the previously identified unmasking mechanism on
the tested masked-entry path, not a full nested-vector proof.
The current experiment adds two stack bytes and new indexed
reads of that stack frame; unresolved dynamic targets, trap
paths, nested interrupts and timing remain release blockers.

## Reproduce locally (no CI)

```sh
python3 enhanced/engine-test/rev-c4-experiment/verify_stack.py
python3 enhanced/engine-test/rev-c4-experiment/verify_faults.py
python3 enhanced/engine-test/rev-c4-experiment/verify_baro.py
python3 enhanced/engine-test/rev-c4-experiment/verify_knock_recovery.py
python3 enhanced/engine-test/rev-c4-experiment/build_stack.py --bench-only --out build/c4-stack-experiment
node enhanced/engine-test/rev-c4-experiment/verify_adc_ownership.mjs \
  enhanced/engine-test/rev-c3/5007033-FCC-Enhanced-Alpha-RevC3-BENCH.bin \
  build/c4-stack-experiment/5007033-FCC-Enhanced-C4-STACK-EXPERIMENT-NOT-ENGINE-READY.bin
```

The build command produces an explicitly named isolated-bench
experimental BIN locally. No BIN or XDF is distributed here.
No C4 release, no replacement of C3 or Alpha C1. No change to
positive-gauge command lockout. Still required: whole interrupt
and main-loop scheduling, full indirect-writer and stack analysis,
actual timing, full RPM/MAP16 and other asynchronous inputs,
valid BARO and physical knock calibration, and hardware validation.

### TOC4 scheduling audit — 2026-12-01

- [x] Execute all 65,536 timer-period inputs through selected actual schedule/ScaleYbyA instructions; zero modulo arithmetic mismatches. Verify normal reset /4 prescaler, PAI promotion, IC1 > OC1 > OC4; distinguish service mode.
- [x] Conditional W1C model at $844E-$8453: 140 boundary cases, 25 strict matches erased, 50 later, 40 already past, 25 ambiguous. Actual runtime reachability not established. No speculative scheduling patch.
- [x] Confirm $8944 consumes an earlier $8E sample on masked phase-3 route; all 65,536 raw sample/threshold combinations checked. Actual age/association and external analog window unknown.
- [ ] Model full capture/compare and IRQ scheduling including PAI, TOC1, TIC1, TOC4, prescaler phase, counter wrap, pending flags, cranking/reset and ADC ownership. Decide correction only after establishing event-generation contract and reachability.
- [ ] Complete independent full current-SHA regression. C4 SHA remains 40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e; 183 changed bytes; no new BIN or CI.

[Detailed TOC4 audit](toc4-timing-audit.md) · [Reproducer](verify_toc4_schedule.mjs)

### Continuous IRQ cadence and stock knock calibration audit — 2026-12-01

- [x] Run 1,512 continuous sensitivity fixtures, 12 groups each, 100–6600 rpm, varied cam offset/speed/counter phase. Three synthetic service-duration profiles, not measured WCET. Short/long each 5,544 conditional previous-generation consumers; overload 110 older and 916 missing samples, 660 old pending compare clears, 514 IC1 overwrites. No new compare lost in the six-cycle window in these fixtures. Repeat OC4 samples at low speed tracked separately (952/profile; 798 conditional consumers/profile); default KNKRPM excludes these low speeds.
- [x] Verify OEM calibration gate: KNARPM=$FD, KNARPX=$FE gives zero eligible uint8 RPM codes for background acquisition. Single-point DLTKNK=$FE saturates threshold with any nonzero background. KNKMAP=$FE excludes all 23,870 tested default vacuum MAP/BARO count pairs. Distinguish inherited calibration restrictions from implementation defects; do not guess physical settings.
- [ ] Measure actual ISR durations, model actual phase dispatch/resync and IC3/TOF/coil interrupts, ADC and external knock front-end. Qualify sensor/background and scheduling before changing TOC4/calibration. Full current-SHA regression open.
- No ROM change: C4 SHA 40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e; 183 changed bytes. Original src/, BIN/XDF unchanged, no CI.

[Cadence and calibration audit](cadence-knock-cal-audit.md) · [Cadence model](model_irq_cadence.mjs) · [Calibration gate test](verify_knock_cal_gates.mjs)

### OEM activity timer race and RPM coordinate — 2026-12-01

- [x] Reproduce $014E lost refresh (main $F88C, PAI $7930, TIC1 $7A87). Move existing SEI before countdown in C4 only. 256 stable comparisons, 2,556 selected refresh placements/image, 1,524 old nonserial results, zero new. Additional masked time 7/13 E cycles; no total-cycle, ROM-space or stack increase.
- [x] Execute $B4BB RPM scale and $FA9D lookup for every 16-bit RPM with both carry states (131,072 cases). CLRB clears carry: actual input truncates, never takes overflow branch; counterfactual rounding changes 23,808 output coordinates by up to six. Keep original calibration semantics.
- [x] Identify direct normal temperature and fuel factor producers; no ordinary temperature ISR writer established. $97, $95, $9E are separately published; full indirect timer and generation audit remains open.
- [ ] Re-run all independent current-SHA regressions, actual whole-ECU timing and stack bounds. ADC test expected SHA updated, prior selected ADC results not a full latest-image rerun.
- Current C4 SHA 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda; 193 changed bytes, checksum $33, all calibration ranges, vectors and injector guard unchanged. Original src/, BIN/XDF immutable; no new BIN or CI.

[Detailed RPM/activity audit](rpm-activity-audit.md) · [Activity test](verify_crank_activity.mjs) · [RPM test](verify_rpm_coordinate.mjs)

### AIS start delay / flag publication audit — 2026-12-01

- [x] Reproduce conditional OEM B0/71.5 lost update at $B14A–$B172 versus start-to-run refresh $83BE–$83C9 (reload $44). Zero-timer path can set $71.5 after IRQ reload. Private masked-prefix experiment: 18,432 stable cases; old 58,546 nonserial / 171,066 placements; candidate 0 / 263,298. No integrated ROM change.
- [ ] Qualify candidate before adding to C4 builder: verify reachable start transitions, full CCR, indexed/relative entries and ownership of freed $6E3D–$6E58 region, IRQ timing/stack and latest full regressions. No new RAM/stack; estimated max masked 65 E cycles, max additional 16 E cycles; not measured WCET.
- [x] Identify $B1 and $B2 as separate time and main-loop counters, deliberately reset together by STD; static torn-word label alone is not proof of defect. Investigate cross-generation consumers separately.
- [ ] Trace indexed timer writers $94/$A6 and related state; verify PTE/latency/RPM generation relationships.
- Current C4 unchanged (193 bytes; SHA 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda). No CI or BIN/XDF publication.

[AIS audit](ais-start-delay-audit.md) · [Private candidate regression](verify_ais_start_delay.mjs)

### AIS qualification follow-up — 2026-12-01

- [x] Selected actual main prefix and complete start-transition decision suffix $83AF–$83E1: 64,512 stable ABI comparisons including 46,080 all-incoming-CCR fixtures; 3,888 gate fixtures (648 eligible for reload). Old 1,736 nonserial / 33,456 placements, candidate 0 / 53,328. BSET/BCLR NZV modeled per HC11 datasheet, all other CCR bits preserved by these instructions. Abstract frame restoration, not full vector execution. Reset clears $B0 and initializes $71=$92; real gate requires overflow=0, period HB<$60, $71.7 set. No full hardware occurrence claim.
- [x] Reconstruct exact current C4 and verify unchanged test spans; scan patched ranges for absolute/relative branches, raw words and 128 aligned CCD pointers. All raw hits classified as intended caller/internal branches or operand/calibration/misaligned table artifacts. No annotated entry into helper gap. Full indirect flow still open.
- [x] Add separate opt-in source-only C4+AIS builder (default build_stack.py unchanged). Candidate SHA d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722, 36 differing bytes vs current C4 (includes checksum correction), 228 vs C3, checksum $33, all 145 calibration ranges, vectors and injector guard unchanged. Exact reconstruction executed in independent JS; Python builder/Node CLI not independently run. No BIN/XDF committed, no CI.
- [ ] Before merging overlay into default C4: full latest-image regressions, indexed-control-flow and peripheral timing/stack qualification. Selected prefix max mask 65 E cycles, additional execution <=16 E cycles; no new RAM or stack. Not a measured WCET.

[Opt-in builder](build_ais_experiment.py) · [Qualified selected regression](verify_ais_start_qualified.mjs) · [Audit](ais-start-delay-audit.md)

### Enrichment ownership and adaptive counter wrap — 2026-12-01

- [x] Establish $94 as service enrichment coefficient, not a periodic countdown. 16,384 mode/old-state cases and 262,144 fixed-point cases (0/32/64/255, last synthetic) passed. Stock values 32/64 imply +12.5%/+25% before rounding/saturation; $A7 is separate O2 inhibit counter. $A6 is PTE fraction/state, $AC is event counter. Propose Enhanced-only semantic alias review, do not rename OEM source.
- [x] Identify diagnostic indirect write to direct-page RAM through $52DF/$530B; $94/$A6/$95/$97/$9E addressable in this service path. Not an ordinary ISR writer. Full indirect resolution and service isolation audit still open.
- [x] Document distinct PTE/latency/RPM and slow-factor publication domains. C4 READY is not whole-engine generation validity. No evidence yet justifying blanket IRQ mask or changing OEM slow/fast schedule.
- [x] Audit $B8 clamp $4D83 vs INC $88B8, actual caps 8/9. 2,031 selected IRQ positions; six nonserial only at FF rollover. No patch; prove reachable FF under ordinary adaptive paths before classifying as operational defect.
- [ ] Complete indirect writer and B8 reachability audit; qualify cross-domain publication contract and latest-image regression. Preserve open independent RPM rounding recheck and separate AIS overlay.
- No ROM changes; 12 relevant instruction/calibration spans (263 bytes) confirmed unchanged under both C4 and C4+AIS patch lists. No CI or BIN/XDF publication.

[Enrichment ownership audit](enrich-ownership-audit.md) · [Selected regression](verify_enrich_ownership.mjs)

### B8/BC event-counter reachability — 2026-12-01

- [x] Trace B8 maintenance (conditional subtraction 8/9, clamp 8/9, reset), including Enhanced feedback clears; classify seven apparent overlapping B7 word writes as operand artifacts, not actual writes. Arbitrary indirect/service writes excluded from normal model.
- [x] Execute exhaustive reachable-state closure: B8 with <=8 events between maintenance decisions has maximum 17 and cannot reach FF; with <=3, maximum 12. Nine or more events permit model rollover. The previous six conditional clamp races are excluded only under the bounded-service assumption, not disproved on hardware.
- [x] Trace BC increment $88BB, masked subtraction $4C09 and resets. Normal SECRMP event intervals 5/6/7/8: <=5 events per epoch implies no wrap, <=3 gives max 10. Special monitor intervals 1/2/6/8 permit model wrap at two events per epoch (252 epochs). Monitor eligibility/duration not established.
- [ ] Verify actual maximum maintenance gap including main overrun, IRQ backlog and resync; verify secondary-air/EGR/catalyst/O2 monitor dispatch and duration before deciding on BC/B8 rollover policy. No speculative patch or whole-ECU timing claim.
- Default C4 and optional C4+AIS unchanged; no CI or published BIN/XDF. Selected model core executed; CLI wrapper not independently run.

[Counter reachability audit](event-counter-bounds-audit.md) · [Executable model](verify_event_counter_bounds.mjs)

### OBD special ramp availability — 2026-12-01

- [x] Verify monitor descriptor table and scheduler references on exact C3 and reconstructed C4/C4+AIS. Five raw E9C5 words are operands/table bounds; ten monitor entry words occur only in the descriptor table. Consistent with dormant B4CC scheduler; arbitrary computed/interior entries remain unproved.
- [x] Correct monitor identity: $010E O2 response, $0111 catalyst, $0112 secondary air, $0115 EGR flow. Secondary air descriptor disabled and CONFIG2=$80 causes immediate return. Other descriptor enables do not establish a live caller.
- [x] Verify initialization clears all test-active bits (2,560 abstract cases per image); disabled descriptors do not explicitly clear retained bit7. With active bits clear, 65,536 flag combinations/image yield 16,384 normal SECRMP and 49,152 reset decisions. Exact byte signatures; Boolean abstraction, not full instruction simulation.
- [ ] Qualify actual main service gap (BC <=5 events, B8 <=8), indirect control flow and RAM/service isolation. Special BC rollover is not demonstrated on normal B4CC path. No patch, no CI, no published BIN/XDF; RPM rounding TODO and separate AIS overlay remain open.

[OBD gate audit](obd-monitor-gates-audit.md) · [Reproducer](verify_obd_monitor_gates.mjs)

### Selected timing envelopes — 2026-12-01

- [x] Walk selected actual C3/C4/C4+AIS machine-code paths using HC11 timing table, both forward branch outcomes, bounded seven-iteration ADC loops. C4 max masked capture 112 E cycles, complete activity block 87, commit suffix 65, ADC 51, knock 15. TOC4 ISR 42/84 body cycles, guard suffix 65 unchanged. Optional AIS conservative envelope 68 cycles versus earlier concrete fixture 65 (may include infeasible path). No whole-ECU WCET claim.
- [x] Note existing timing_verify.py missing BSR and prefixed CPY coverage; leave shared tool untouched. Separate selected verifier saved, JS core executed; Node exact-image CLI not independently run.
- [ ] Complete actual TIC1/TOC1 and main call/loop/indirect flow bounds, interrupt arbitration, ADC/peripheral waits, E-clock and maintenance gap qualification. BC<=5 and B8<=8 event premises remain conditional. Full latest-image regression and AIS integration remain open.
- No ROM or calibration change; C4 193 and C4+AIS 228 differing bytes vs C3; no CI or BIN/XDF publication.

[Selected timing report](selected-timing-audit.md) · [Verifier](verify_selected_timing.mjs)

### TIC1 phase graph and loop qualification — 2026-12-01

- [x] Trace four exact C4/C4+AIS phase graphs from $798E with explicit dispatcher and interpolation targets, known nonlocal $8D7B PULX unwind. Vector contextual states 894/493/500/2310, unique PCs 865/493/500/1637, cyclic components 8/4/4/19. No unresolved targets within selected structural model; not execution, timing or full stack proof.
- [x] Phase 3 selected mask invariant: 4,096 builder cases, 15 masks, 3,840 mask/skip-count fixtures. Both scans <=4 and model outer loop <=4 with nonzero 4-bit mask. Zero-input scan would not terminate; normal reachability not shown. Confirm all indirect FD writers before stronger claim. No firmware patch.
- [x] FaultMask saved-I semantics: 65,536 CCR/B combinations, 32,768 incoming-masked preserve I; syntactic CLI FEEF not feasible with saved I=1. Selected semantics abstraction only.
- [ ] Complete timing decoder and dispatcher cycle bound (dedicated trials stopped on missing ASLB/RORA timing coverage); bound all contextual table/error-bit loops, stack pushes and peripheral/IRQ delivery. Then whole-phase WCET and main maintenance gap; exact-image full executable regression pending.
- C4 and C4+AIS unchanged. No CI or BIN/XDF publication. Node wrappers not independently launched.

[TIC1 phase audit](tic1-phase-audit.md) · [CFG](verify_tic1_cfg.mjs) · [Mask loops](verify_tic1_mask_loops.mjs) · [FaultMask I](verify_faultmask_i.mjs)

### Bounded TIC1 timing and relative stack — 2026-12-01

- [x] Finish common dispatcher decoder: 66–318 E cycles no phase including RTI; 141–333 before indexed JSR, plus call 7 / RTI 12. Resolve nine contextual lookup sources (counts 1–5), fixed scan counts and conditional mask-loop bounds; 3,840 outer fixtures confirm <=3 outer backedges and <=6 combined scan backedges (timing model conservatively allows 12).
- [x] Conditional bounded CFG longest paths P0/P1/P2/P3 = 2813/1479/1484/8080 cycles, vector body through RTI, excluding hardware entry and arbitration. Relative stack incl 9-byte frame = 16/16/16/28; no conflicting depths or outstanding stack at modeled RTI. C4 and C4+AIS identical. All conditional branches otherwise included, explicit manual loop/entry premises; not measured or actual-path WCET. Envelopes exceed nominal 6600 RPM inter-edge intervals; does not establish deadline failure or safe RPM.
- [ ] Refine path feasibility using actual state/calibration and concrete traces; qualify capture/compare deadlines, TOC1/PAI/IC3 and other IRQs, complete main service gaps and stack high water. Full latest-image regression and separate AIS overlay qualification remain open.
- No ROM modifications, no CI or BIN/XDF publication. JS core executed; Node wrappers not independently launched.

[TIC1 bounded timing audit](tic1-bounded-timing-audit.md) · [Dispatcher](verify_tic1_preamble.mjs) · [Bounded timing](verify_tic1_bounded_timing.mjs)

### TIC1 calibrated path refinement — 2026-12-01

- [x] Reproduce prior conditional baseline and prune six branches from immutable actual calibration (CCDCFG4, CONFIG, TPSFL1/2, RPMFC1/2). Fixed-cal P3 envelope 7926 cycles versus 8080. Further conditional RPM/MAP snapshots (not physical engine-state execution) give P3 7424/7424/7395/7290 for cranking/idle/running/high RPM. P0 2684/2684/2684/2795; P1/P2 unchanged 1479/1484. All prior loop premises retained; RPM band assumed at each selected read, MAP<=254 at knock gate. No proven deadline miss or measured WCET.
- [x] Confirm cutout state $69.2 and CCDFlags5.5 cannot be inferred from RPM alone; ordinary cutout/CCD producer logic must be considered. Preserve both branches for now.
- [ ] Qualify actual cutout/service/CCD and start/run state transitions and concrete opcode traces, then full interrupt deadlines and main maintenance gaps. No firmware patch, no CI/BIN/XDF, separate AIS overlay and RPM rounding TODO unchanged. Node CLI not independently launched.

[Calibrated timing audit](tic1-mode-timing-audit.md) · [Verifier](verify_tic1_mode_timing.mjs)

### Independent CI and cutout timing refinement — 2026-12-01

- [x] Run isolated branch GitHub Actions [46711437517](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46711437517): both actual Python builders succeed, 30 selected regression invocations, zero failures. Read full job log. Exact C4/C4+AIS identities and 145 calibration areas preserved. Four Python regressions use default C4, Node tests use selected explicit images; not full combined ECU execution. Older CLI-not-run notes superseded for tests in this CI snapshot.
- [x] Trace $69.2/.3 state producers and CCD default path. $71BF clears .2 only; operation-level closure admits 00/04/08/0C. Do not infer cutout state from RPM alone. CCD clear and constant selected cut bits at each read are explicit premises, not global invariants.
- [x] Execute conditional timing refinement on both images, 26 profiles x 4 phases each. High-RPM snapshot, CCD clear, $69&0C=00: P0/P1/P2/P3 = 2522/1206/1211/6211 cycles. Other cut combinations retained separately. No actual deadline proof. New verifier added after CI snapshot, JS core executed separately; not part of 30-run CI.
- [ ] Concrete state/phase opcode traces; remaining interrupt deadlines, main maintenance gap, full stack/ADC qualification and optional AIS integration. Include new verifier in subsequent CI. RPM rounding TODO remains open. No firmware or OEM source changes; no published BIN/XDF.

[CI and cutout timing report](ci-cutout-timing-audit.md) · [New verifier](verify_tic1_cutout_timing.mjs)

### Concrete TIC1 P1/P2 traces — 2026-12-02

- [x] Execute independent actual-opcode direct and vector suites on exact C4/C4+AIS in isolated CI [46822376010](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46822376010): 1280 direct + 1280 vector fixtures, zero exceptions, all vector IRQ frames restored and ROM unchanged. Both images match. Local selected CPU extensions only; no full peripheral model or synchronized engine trajectory.
- [x] At 6600 rpm, ideal-entry-inclusive vector max P1/P2 1008/1047 cycles, cut=00 707/847, relative stack 16 bytes incl IRQ frame. One synthetic P2/6600 fixture per image exceeds nominal 20-degree interval (cut=0C/start=true); physical reachability and actual missed capture not established. No safe RPM claim.
- [ ] Trace P0/P3, prove start/cut/sync fixture reachability, add ADC/timer/W1C/pending IRQ semantics, qualify actual capture/compare deadlines and main maintenance gap. Keep C4+AIS opt-in; RPM rounding review remains open. New cutout JS verifier not in these CI runs. No ROM/OEM/calibration change or published BIN/XDF.

[P1/P2 trace report](tic1-p12-trace-audit.md) · [Direct](trace_tic1_p12.py) · [Vector](trace_tic1_vector_p12.py)

### Concrete TIC1 P0/P3 traces — 2026-12-02

- [x] Final isolated CI [46823337858](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46823337858): 5120 P0/P3 vector fixtures on exact C4/C4+AIS, zero failures, frame/ROM intact; P1/P2 suites rerun successfully. First CI failed due to test oracle rejecting OEM command 02; corrected phase-specific assertion and expanded cylinder fixtures. No firmware changes.
- [x] At 6600 rpm, P0 max 1174 cycles, P3 max 4307, cut=00 P3 3817. Relative stack 16/28 bytes including IRQ frame. All sampled P0/6600 exceed nominal 20-degree interval; no P3 sampled overrun. Not actual capture loss or hardware deadline proof. P3 960 guard entries across both images, 480 final 04, zero positive-gauge final 04; P0 guard not reached by these fixtures.
- [ ] Qualify actual capture-read/flag-clear timing and pending IRQ schedule across four phases, PAI/TOC1 and other sources, compare deadlines and state reachability. Flat peripheral model and assumed E-clock remain limitations. Full main gap and stack high water, AIS integration and RPM rounding review still open. No OEM/calibration change, BIN/XDF publication or main workflow changes.

[P0/P3 trace report](tic1-p03-trace-audit.md) · [Verifier](trace_tic1_vector_p03.py)

### TIC1 capture backlog and paired-edge sensitivity — 2026-12-02

- [x] Verify unchanged entry prefix on C3/C4/C4+AIS: read TIC1, read TIC3, W1C IC1F/IC3F at selected instruction-end offsets 20/30/40 E cycles including nominal IRQ entry. Separate unread overwrite, W1C loss, wrong falling/rising pair, and harmless completion beyond next edge.
- [x] Execute 4,032 synthetic queue scenarios at 5500/6600 rpm, 387,072 IC1 events. At 6600, IC1-only all-cut maxima: 96/96 reads, 72 completions after next edge, no loss/pair mismatch. With moderate synthetic other IRQ costs, no IC1 loss but wrong TIC3 pair in 138/146 of 336 cut=00/all-cut-max scenarios. Heavy synthetic profile produces both loss mechanisms; not physical probabilities or proven operational defects.
- [x] Verify 524,288 modular subtraction cases for later falling edge: a mismatched pair can yield near-FFFF interval. Real falling-edge geometry, IC3 enable, read-phase collisions, PAI phase effects and subsequent branch reachability remain open.
- [ ] Establish actual IC3/PAI/TOC1 costs, dynamic timer and compare deadlines, full stateful phase sequence and main maintenance gaps. Do not patch based solely on synthetic stress. Preserve separate AIS experiment and RPM rounding review.
- No new CI; minimize CI use, reserve for material changes or consolidated regression. No ROM/OEM/calibration changes or published BIN/XDF. JS core executed, new Node wrapper not separately launched.

[Capture queue audit](tic1-capture-queue-audit.md) · [Queue model](model_tic1_capture_queue.mjs)

### PAI and TOC1 rearm refinement — 2026-12-02

- [x] Standing local-first CI policy: [CI_POLICY.md](../../CI_POLICY.md). Accumulate changes, local tests first, consolidated CI only when needed; no automatic minor-change CI.
- [x] Execute 131,072 selected actual PAI opcode fixtures on C3, 20 paths, 66–150 E cycles incl ideal entry/RTI. PA7 sampled at +31, PA2 at +48 on matched high; PAI itself does not change PACTL. Full hardware state/entry latency not modeled.
- [x] Verify TOC1 prefix and 262,144 rearm arithmetic fixtures: next match 3839–3842 E cycles after ISR entry at /4 prescale. Full ISR cost and mask re-enable not yet qualified.
- [x] Rerun 4032 capture-queue scenarios with PAI 150 cycles and TCNT-based OC1 rearm. At 6600 moderate normal: wrong-pair scenarios 97/336 vs prior 138/336; zero IC1 losses. OC1 cost and falling-edge width remain synthetic. No real-engine failure probability or firmware improvement claimed.
- [ ] Bound TOC1 tail, dynamic IC3/TOF and PAI effects; measure actual HC11 pin polarity/width and qualify full scheduling. No new CI, firmware/calibration changes or published BIN/XDF. JS cores executed; saved Node wrappers not independently launched.

[PAI/TOC1 audit](pai-toc1-rearm-audit.md) · [Verifier](verify_pai_toc1_prefix.mjs) · [Refined queue](model_tic1_capture_queue_rearm.mjs)

### TOC1 normal/service timing — 2026-12-02

- [x] Conditional normal TOC1 CFG from vector to RTI: ISO offset 0, DRB disabled, heater active bits clear. Fixed 18/4-iteration delays; link waits share A countdown after second byte. C3/reconstructed C4/C4+AIS identical, max with MAP test: no frame 1444, short 1795, C 2050, CCD 2124, register 2098 E cycles including nominal entry. Normal envelope below next own compare 3839–3842 cycles; not actual execution or deadline proof.
- [x] Verify ready-immediate case (short 1678, CCD 1890 max) and selected ISO offsets 0–15 with DRB/heater alternatives on C3; max 2306. Full ISO 16/17 request/response, PID pointers, DTC/buffer loops remain open. Frame C precedes the IC1F check, unlike CCD/register selection.
- [x] Stress previous queue using 1678/2124 conditional TOC1 upper envelopes at every service (4032 scenarios). Artificial losses arise even at 5500; not proof of physical failure or observed service costs. Need realistic concrete TOC1 traces and stateful IRQ/peripheral simulation.
- [ ] ISO offsets 16/17, actual opcode traces and companion-ready timing, IC3/TOF and main gap qualification, stack/hardware checks; preserve AIS opt-in and guard. Zero CI; no ROM, OEM, calibration, workflow or BIN/XDF changes. Follow local-first batched CI policy.

[TOC1 audit](toc1-normal-service-timing-audit.md) · [Shared wait verifier](verify_toc1_shared_wait.mjs) · [Service verifier](verify_toc1_service_prefix_timing.mjs) · [Envelope stress](model_tic1_toc1_envelope_stress.mjs)

### ISO validation and DTC pagination — 2026-12-02

- [x] Execute 1,835,008 selected ISO validator fixtures on C3, 6,440 accepted, zero oracle mismatches. RX checksum <=6 iterations with valid pointer; PID1 16/PID2 10 allowed with CONFIG2=80; actual PID2 includes 0D. No arbitrary pointer/indirect writer proof.
- [x] Execute 18,310 stable DTC bitmap fixtures / 32,676 pages, correct codes and pagination; observed body max 1582 cycles before checksum, local data stack 4 bytes. 46 mask positions versus 45 enabled emission descriptors. Not exhaustive WCET.
- [x] Reproduce conditional stale cursor: 39 fixtures (7..45 initial codes), inject erase between pages; third page reads beyond DTC bitmap. EraseErrorCodes does not clear 0499/049A. Actual concurrent erase/ISO reachability not established. No firmware patch; qualify producers before enhanced-only guard decision.
- [x] Conditional TOC1 ISO16 without DTC response / ISO17 without continuation: max 3423/2284 cycles, actual PID targets and valid buffer bounds. Full DTC/continuation and concrete TOC1 traces still open.
- [ ] Prove erase/aging/DRB interleaving and full DTC bounds, actual TOC1 traces, IC3/TOF, full scheduling and main gap. Preserve guard, separate AIS and RPM rounding TODO. No CI, ROM/calibration/OEM changes or published BIN/XDF. JS cores executed on C3, Node wrappers not independently launched.

[ISO/DTC audit](iso-dtc-pagination-audit.md) · [Validator](verify_iso_request_domain.mjs) · [Pagination](verify_iso_dtc_pagination.mjs) · [Stale cursor](verify_iso_dtc_stale_cursor.mjs) · [ISO timing](verify_toc1_iso_request_timing.mjs)

### ISO/DRB DTC publication and reachability — 2026-12-03

- [x] Qualify external erase witness: ordinary DRB reception checks ISO flag 049E.0; DRB dispatch of already-latched commands does not. EDD0 automatic aging clears bitmap but belongs to dormant OBD scheduler in selected ROM; no normal concurrent erase trajectory established. Prior stale cursor witnesses remain conditional.
- [x] Identify unmasked main injector fault caller 5EBF CLI / 5ED2 JSR 5B0A, and DTC count store 5BA4 before bitmap store 5BA9 (8 E cycles between completions). Selected TOC1 service03 snapshot in gap can omit newly inserted code behind cursor. Actual DTC page instructions, 52976 selected cases, 51402 omission/1574 all codes, zero oracle mismatches. Not observed failure probability or full engine reachability. Nine relevant spans unchanged C3/C4/C4+AIS (3237 bytes).
- [ ] Prove full producer/ISO trajectory and evaluate enhanced-only coherent count/bitmap publication and independent continuation bounds; preserve incoming I and existing guard. No patch yet. Full DTC timing and actual complete TOC1 traces remain open. Local-first CI, zero new runs. No OEM/calibration/ROM changes or published BIN/XDF.
- Separate incoming bench observation: 05293190AC AttributeError reportedly predates renames; traceback absent, FCC relevance not established. Do not mix with FCC audit.

[DTC publication audit](iso-dtc-publication-audit.md) · [Verifier](verify_iso_dtc_publish_race.mjs)
