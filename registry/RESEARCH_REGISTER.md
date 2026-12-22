# FCC and HC11 research register / Реестр исследований FCC и HC11

Split from the central register of ECU-Test-Bench on 2026-12-22 (owner decision). Each entry keeps its ID, evidence commit, level and open items; `Moved to` gives the new place of files that moved out of the bench. Generated from [research_register.json](research_register.json) by `registry/check_registry.py --write`; edit the JSON, then regenerate.

Выделен из центрального реестра ECU-Test-Bench 22.12.2026 (решение владельца). Каждая запись сохраняет ID, коммит доказательств, уровень и открытые пункты; `Moved to` — новое место файлов, перенесённых со стенда. Собирается из [research_register.json](research_register.json) командой `registry/check_registry.py --write`; правится JSON, затем пересборка.

Entries / записей: 348. Source / источник: ECU-Test-Bench `04b8d8b9bc` (private bench repository / приватный репозиторий стенда).

## Common (1)

### Common/TCC-21
- **ROM:** B4CC/B4C2/B4F3/B559
- **Architecture:** FCC-HC11 selected source comparison
- **Level:** Scoped static nominal sensor representation
- **Scope:** Four source observations agree on ordinary relative TPS calculation and publication before subsequent baseline adjustment. No new native/model coverage; prior TCC-20 and F02 retained.
- **Path:** docs/en/tcc-stock-reconciliation-21.md
- **Evidence commit:** 22c44f73f6ca3eab9d73ba35517b7a27182d584d
- **Owner:** DDex89/neon-fcc-firmware
- **Open:** PARTIAL: full learning lifecycle, first use, retention and SBEC3 equivalence OPEN; physical deferred.

## FCC-C4 (57)

### FCC-C4/5007033/ISO-Y-STACK-01
- **ROM:** 5007033 B4CC C3-derived C4+DTC+sentinel+ISO Y reload
- **Architecture:** HC11
- **Level:** selected opcode-anchored structural/abstract JS cores
- **Scope:** 219 explicit indexed IRQ write sites conditionally qualified on candidate, including 8041; normal IRQ nonnested stack TIC1 28/OC1 22, main 20 incl caller, combined envelope 48/60. Not measured; full candidate SHA/CLI, active DRB, abnormal paths, global alias and cave qualification pending. C exit I=1 candidate, HPRIO not settled.
- **Path:** enhanced/engine-test/rev-c4-experiment/cylinder-pointer-stack-i-state-audit.md
- **Evidence commit:** 69dd57200182da0f2c4a5ef6a7afbfcac1920601
- **Owner:** DDex89/neon-fcc-firmware

### FCC-C4/5007033/C-HPRIO-01
- **ROM:** 5007033 C3-derived C4+DTC+sentinel+ISO Y reload
- **Architecture:** HC11
- **Level:** selected opcode-anchored arithmetic and constrained CFG
- **Scope:** 8192 fault timer cases, 1024 code1/2 cases, C exit I=0, all A-H preserve I=0 on selected ordinary passes. PAI PSEL2 retained under HC11E gate; existing bench irqDevice implements I-gated HPRIO. Global indexed/diagnostic writes, actual device readback, trap paths and hardware open.
- **Path:** enhanced/engine-test/rev-c4-experiment/subloop-c-hprio-state-audit.md
- **Evidence commit:** 27125ca61ff777954fe7dbfe82506057265b9b68
- **Owner:** DDex89/neon-fcc-firmware

### FCC-C4/5007033/RESET-DELTA-EEPROM-01
- **ROM:** C1/C2/C3/C4 2268cea3/C4+AIS d0e74e01; not latest composite candidate or Enhanced-255
- **Architecture:** HC11
- **Level:** exact published binary comparisons and hash-verified in-memory overlay reconstruction; stock source dataflow
- **Scope:** Five image hashes verified, selected core reset/trap/shutdown/EEPROM bytes invariant; C2 guard and main reorder inherited; EEPROM queue delays key-off, qualified O2 rekey takes saved-sum RESET path; DRB raw offset domain and nominal timer horizon. No dynamic/physical test.
- **Path:** docs/en/reset-retention-audit.md
- **Evidence commit:** 3d53d3e889ab4b9b717325089a21e0226c98ffa0
- **Owner:** DDex89/neon-fcc-firmware
- **Open:** exact newer composite C4 candidate; all indirect RAM/EEPROM aliases; IRQ and complete reset execution; qualified O2 ADC/Link/TOC2 rekey/power timing

### FCC-C4/5007033/RESET-DELTA-01
- **ROM:** 5007033 C3-derived C4+DTC, compared with sentinel+ISO Y reload
- **Architecture:** HC11
- **Level:** Selected actual ROM instruction execution in existing bench CPU, synthetic ADC/TCNT, no scheduled IRQ
- **Scope:** 132 cases per image, 11 vectors; all boot SP04FF I=0; 44 warm and 4 trusted BARO each, zero oracle mismatches. 12 IRQ Trap cases change temperature flags C4->00 with sentinel. Exact SHA/CLI, key-off/rekey qualified heater path, EEPROM, physical resets and timing open.
- **Path:** profiles/FCC_C4_RESET_DELTA.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_RESET_DELTA.md
- **Evidence commit:** 5e7a3514b10fb711a74630028a6153cd349bf67d
- **Owner:** DDex89/ECU-Test-Bench

### FCC-C4/5007033/SHUTDOWN-EEPROM-02
- **ROM:** C4+DTC 538d6acc / composite 81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13; EEPROM suffix C3
- **Architecture:** HC11
- **Level:** hash-verified composite; actual selected JS opcode execution using existing CPU; no CLI/CI/hardware
- **Scope:** 16 strict/ADC-only shutdown attempts stop at FDIV 6175; 8/8 conditional RAM-constrained shutdown scenarios complete; 1280 EEPROM writer + 1024 DRB queue cases, 9472 checks; completed write countdown 3→1 correction.
- **Path:** profiles/FCC_C4_SHUTDOWN_DELTA.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SHUTDOWN_DELTA.md
- **Evidence commit:** e20b30efc8b93410409b8d187a4feca7335d689b
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual MAP producer/strict integrated IRQ replay; qualified O2 rekey; EEPROM electrical and failure timing; all indirect aliases; COP and stack

### FCC-C4/5007033/O2-REKEY-01
- **ROM:** composite C4+DTC+sentinel+ISO-Y
- **Architecture:** HC11
- **Level:** Selected actual ROM instructions on existing timed HC11 CPU/device; seeded heater entry and counter, explicit Link ACK stimulus
- **Scope:** 4/4 qualified rekey reach Main, retained checksum matches, 4 additional ADC conversions on sample cases, no early reads/aborts; masks 80/01, bit2 preserved until FB8B. No IRQ acceptance/COP expiry, full natural heater cycle or physical Link/power.
- **Path:** profiles/FCC_C4_HEATER_REKEY.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_HEATER_REKEY.md
- **Evidence commit:** 450e76baf9829a6e75ca5de486bad64e7a9c6e01
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** states3-5 progression; rekey during ADC/Link wait; stuck ADC and COP expiry; EEPROM failure/partial write; strict integrated MAP/IRQ replay

### FCC-C4/5007033/O2-HEATER-STATES-01
- **ROM:** composite C4+DTC+sentinel+ISO-Y
- **Architecture:** HC11
- **Level:** selected actual HC11 instruction suffixes and timed device progression with counter compression, synthetic ADC/ACK
- **Scope:** 10 progression cases; 129044 selected admission/baseline/heating/cooling boundary cases, zero oracle mismatch; 512 heater OBD init cases, descriptors enabled, native scheduler source-dormant. 128 disabled-channel-only baseline rejections, not defect conclusion.
- **Path:** profiles/FCC_C4_HEATER_STATES.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_HEATER_STATES.md
- **Evidence commit:** ee6db2523743b934a18a4260b64c1853defc6465
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** retained result full cycle/DTC exposure; O2 response/downstream/feedback; accepted OC1 scratch/ADC; rekey during waits/stuck ADC/COP; natural full time/overall timeout/Link stuck-high

### FCC-C4/5007033/O2-RETENTION-ISO-01
- **ROM:** composite C4+DTC+sentinel+ISO-Y
- **Architecture:** HC11
- **Level:** actual selected HC11 instructions, synthetic ADC/ACK and compressed counters; direct ISO PID handler matrix
- **Scope:** 24/24 heater save/reset/init cases; D9 retained with fault bytes0135..0148 zero through first Main. 1920 PID01 and131072 PID14/15 direct response cases match data/length/checksum oracle. PID01 independent of heater statuses; both O2 PID trims use AF.
- **Path:** profiles/FCC_C4_O2_RETENTION_ISO.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_O2_RETENTION_ISO.md
- **Evidence commit:** d768de6628d361e7ff884e77c225d9038a47930d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** accepted OC1 and ADC/scratch; O2 waits/COP/natural duration; live feedback/adaptive producer consumers; DRB and actual ISO transport/dormant OBD

### FCC-C4/5007033/O2-OC1-ADC-01
- **ROM:** composite C4+DTC+sentinel+ISO-Y
- **Architecture:** HC11
- **Level:** actual selected HC11 timer compare acceptance/RTI and read-visible ADC fault injection; no physical Link/COP expiry
- **Scope:** 56/56 sample cases including 8 no-accept controls, 1248 accepted OC1, no register or protected scratch/mux/ADCTL mismatch, 4 conversions each. 8 CCF-stall cases remain in four polls >163840 E with zero COP writes after stall, no simulated expiry. Feedback C3 independent study reused, not repeated.
- **Path:** profiles/FCC_C4_O2_OC1_ADC.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_O2_OC1_ADC.md
- **Evidence commit:** a810d047642240884db4e6063ad2586c888852ba
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** full heater lifecycle accepted OC1; Link stuck-high/rekey during waits; actual COP expiry/reset and natural duration; composite feedback delta/adaptive timer pressure ownership; dormant OBD and actual diagnostic exposure

### FCC-C4/5007033/O2-LINK-COP-02
- **ROM:** C3+C4+DTC+sentinel+ISO-Y old-byte-checked composite
- **Architecture:** HC11
- **Level:** selected ROM instruction execution, conditional COP model and fresh device vector reset
- **Scope:** 8/8 modeled COP reset cases, 172 accepted OC1; 4/4 qualified rekey fixtures with 99 accepted OC1, zero observed sample protected-state mismatch or ADC early/abort; stuck-high bounded in selected fixture. O2 no-cave placement reconciliation only.
- **Path:** profiles/FCC_C4_O2_LINK_COP.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_O2_LINK_COP.md
- **Evidence commit:** 1c433227e6301d4ce04e2e18fc643b8b75b49d3e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** full natural heater duration and channel/IRQ boundaries; physical COP enable/reset and Link transport; accepted TIC1/OC1 adaptive and pressure/fuel/spark trajectory; P0 original-image live targets; separate candidate integration

### FCC-C4/5007033/O2-NATURAL-03
- **ROM:** C3+C4+DTC+sentinel+ISO-Y old-byte-checked composite
- **Architecture:** HC11
- **Level:** selected continuous native instruction execution with timed OC1; synthetic ADC and Link ACK
- **Scope:** Natural both-channel passing trajectory; 19614552 E, 5040 accepted OC1, 96 OC2 compares, 16 conversions, status D4/D4; 1830 COP pairs max gap12048 E. No counter compression or observed sample-state mismatch.
- **Path:** profiles/FCC_C4_O2_NATURAL.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_O2_NATURAL.md
- **Evidence commit:** 2285a07b8408f7a45a5167732f8bdb7051d910e8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** natural negative, single channel and overall timeout trajectories; full natural shutdown-to-Main; adaptive TIC1/OC1 and MAP/BARO guard/fuel/spark; physical thermal/ADC/Link/COP; P0 original-image live targets

### FCC-C4/5007033/O2-ADAPTIVE-IRQ-04
- **ROM:** old-byte-checked C4+DTC+sentinel+ISO-Y plus in-memory no-cave candidate
- **Architecture:** HC11
- **Level:** selected native instruction execution and actual ISR/RTI with synthetic pending flags and pressure changes
- **Scope:** 4536 fixtures, 12096 grouped assertions, 1512 OC1/1512 TIC1 accepted, 1008 masked pending stimuli, zero final mismatch. Late guard reject clears B8 but BA reads existing cell; below-interval skips write guard.
- **Path:** profiles/FCC_C4_ADAPTIVE_IRQ_GUARD.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_ADAPTIVE_IRQ_GUARD.md
- **Evidence commit:** a0b6c1e04eec5681bb13e054a22ddd01e8dfbd24
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** synchronized TIC1 phase-4 actual B8/BC producer; AF/BA fuel and idle spark consumption after late pressure invalidation; natural pressure/IRQ reachability; working-image P0 candidate integration; remaining heater negative/timeout trajectories

### FCC-C4/5007033/O2-PHASE3-05
- **ROM:** old-byte-checked C4+DTC+sentinel+ISO-Y plus in-memory no-cave candidate
- **Architecture:** HC11
- **Level:** selected actual native synchronized phase3 execution with synthetic pending capture and predecessor state
- **Scope:** 1920 actual phase3 executions, 7680 checks, zero mismatch; 960 masked pending, 640 BC wraps, 432 late pressure rejections clear B8 after increment, preserve BC.
- **Path:** profiles/FCC_C4_ADAPTIVE_PHASE3.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_ADAPTIVE_PHASE3.md
- **Evidence commit:** 701575ecacd77ac28b71cc128b4d32b819c943d1
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual AF/BA fuel and idle spark consumption; B8 wrap before timer read; continuous natural sync and pressure/IRQ trajectory; remaining heater negative and timeout paths; working-image P0 qualification

### FCC-C4/5007033/O2-CONSUMERS-06
- **ROM:** old-byte-checked C4+DTC+sentinel+ISO-Y plus existing in-memory no-cave candidate
- **Architecture:** HC11
- **Level:** selected actual foreground routine and segment execution; separate actual dirty-helper composition, no IRQ
- **Scope:** 5768 primary fixtures,23592 grouped assertions, zero mismatch; 2016 fuel,3584 spark,48 late pressure,120 spark gate controls. 9 synthetic raw late boost commits,9 helper-composed discards. Idle spark AF correction independent of forced pressure validity; natural predecessor unproved.
- **Path:** profiles/FCC_C4_O2_CONSUMERS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_O2_CONSUMERS.md
- **Evidence commit:** d8ba55eeef45243911300929cac870003ed2bc7c
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual crank dirty producer and commit ordering; O2 force-open vs idle spark and continuous Main reachability; B8 wrap before timer read; remaining natural heater negatives/timeout; working-image P0 qualification

### FCC-C4/5007033/O2-SPARK-ORDER-07
- **ROM:** old-byte-checked C4+DTC+sentinel+ISO-Y plus existing in-memory no-cave candidate
- **Architecture:** HC11
- **Level:** contiguous actual Main spark/O2 segment, actual selected TIC1 ISR, explicit subsequent spark call
- **Scope:** 260 fixtures,1430 assertions zero mismatch; 130 accepted TIC1; 120 stale nonzero C8 publications,60 reach coil scheduler carrying stale trim. AF and closed-loop cleared after publication; next explicit spark call clears correction.
- **Path:** profiles/FCC_C4_SPARK_O2_ORDER.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_O2_ORDER.md
- **Evidence commit:** fe71953c7b5686ac875fb13e4ad8f47596aa9648
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** native invalidation predecessor and idle admission reachability; local guard candidate preserving valid vacuum and ABI; complete continuous Main/IRQ and physical coil output; normal O2 opcode18:A8 emulator support

### FCC-C4/5007033/O2-SPARK-GUARD-08
- **ROM:** old-byte-checked C4+DTC+sentinel+ISO-Y plus in-memory no-cave candidate and research-only Spark Guard
- **Architecture:** HC11
- **Level:** actual selected TIC1 MAP producer and full spark publication, paired research-only overlay
- **Scope:** 5830 paired conditions,19464 checks zero mismatch; 126 native pairs,252 accepted TIC1,70 above BARO,40 stale original increments,70 blocked by trial. 1024 valid/equal ABI/RAM identical. 34-byte read-only conservative guard, unqualified FF placement.
- **Path:** profiles/FCC_C4_SPARK_GUARD.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_GUARD.md
- **Evidence commit:** 2d22d938c3c40971ac3a48bcfca8dc5011160598
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** IRQ during guard and publication; trial downstream scheduling; qualified ROM placement or no-cave alternative; complete continuous sync/main; normal O2 opcode18:A8 support

### FCC-C4/5007033/O2-SPARK-RACE-09
- **ROM:** existing experimental composite and read-only Spark Guard trial
- **Architecture:** HC11
- **Level:** selected native phase3 and phase0 consecutive IRQ with synthetic capture and ADC
- **Scope:** 224 fixtures,896 checks zero mismatch to defect oracle,448 accepted TIC1,64 blocked,160 stale publications reach scheduler. Prior guard rejected; no qualified 34-byte contiguous filler in documented regions.
- **Path:** profiles/FCC_C4_SPARK_GUARD_RACE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_GUARD_RACE.md
- **Evidence commit:** af318a3e32cb026724e572ac3e418d6030790e74
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** coherent publication and consumer validation; saturation/retard/scatter and IRQ timing; qualified ROM/RAM placement; full continuous sync/main and normal O2 opcode support

### FCC-C4/5007033/O2-SPARK-REUSE-10
- **ROM:** existing experimental composite plus no-cave candidate; no new ROM patch
- **Architecture:** HC11
- **Level:** native selected Spark tail plus abstract publication lifecycle model and cross-firmware source comparison
- **Scope:** 8192 native paired comparisons,48 inverse reconstruction failures,72 signed delta deviations; 5952 abstract conditions,1024 shared-dirty false allows,5580 torn unprotected observations,zero protected. Reuse C4/ReCore principles, separate spark eligibility, select before knock and scatter.
- **Path:** profiles/FCC_C4_SPARK_REUSE_CONTRACT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_REUSE_CONTRACT.md
- **Evidence commit:** 21bdf195c9ff9206ab0e10f9e54dc3728646e201
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** exact dual-result computation without duplicate side effects; qualified persistent RAM and ROM placement; actual atomic HC11 commit, reset/forced/CCR/timing and all C8 consumers; continuous native IRQ and physical qualification

### FCC-C4/5007033/O2-SPARK-DUAL-11
- **ROM:** existing composite and no-cave candidate; isolated arithmetic fixture only
- **Architecture:** HC11
- **Level:** native selected Spark tail and separate native arithmetic helper with traced operands
- **Scope:** 27648 paired primary comparisons,3500 direct tail contexts,86444 checks zero mismatch; 9-byte arithmetic helper,17 E cycles including RTS. No integrated publisher, no new production storage.
- **Path:** profiles/FCC_C4_SPARK_DUAL_ARITHMETIC.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_DUAL_ARITHMETIC.md
- **Evidence commit:** 1ecacbc1a7e462667a383e1066c8b22f163a03f2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** private operand staging and complete producer ABI; qualified RAM/ROM placement; atomic publication and independent validity lifecycle; all C8 consumers and native IRQ timing

### FCC-C4/5007033/O2-SPARK-STACK-12
- **ROM:** existing experimental composite with no-cave candidate and test-only private stack overlay
- **Architecture:** HC11
- **Level:** actual complete selected A74B execution and selected actual native IRQ
- **Scope:** 784 completed stable conditions,224 emulator blocked,336 actual IRQ fixtures,4032 grouped checks zero unexpected mismatch. Private two-byte staging, no persistent publication. Min SP04DA; selected extra68..133 E.
- **Path:** profiles/FCC_C4_SPARK_STACK.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_STACK.md
- **Evidence commit:** 6a938661888a87c291dc118ee081ef98fb35c909
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** persistent RAM and ROM ownership; complete caller/CCR and cold off-idle 18:E0 emulator coverage; atomic publication and independent validity lifecycle; all C8 consumers and continuous IRQ qualification

### FCC-C4/5007033/O2-SPARK-RESOURCES-13
- **ROM:** existing old-byte-checked composite plus no-cave candidate
- **Architecture:** HC11
- **Level:** cross-repository evidence reuse, selected structural graph and actual DRB suffix execution
- **Scope:** 20879 visited addresses,1042 pointer positions,40 open entries,1434 indexed operands unresolved in this survey. 1792 native DRB writer fixtures,3584 checks. 046A no direct decoded use but DRB alias. FASTDAX and LD045 trial code spans unqualified; existing AIS/DTC/ISO-Y ownership preserved.
- **Path:** profiles/FCC_C4_SPARK_RESOURCES.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_RESOURCES.md
- **Evidence commit:** 50a32eff56bc5d6e1766f282a34d4a98e3dd9e2a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 046A diagnostic admission and lifetime/indirect aliases; independent Spark validity storage and reset; Enhanced seam size/reclamation and data/control-flow ownership; emulator opcode coverage, atomic publication, consumers

### FCC-C4/5007033/O2-SPARK-RECLAIM-14
- **ROM:** existing composite plus no-cave O2 correction; in-memory StartFuel compaction experiment
- **Architecture:** HC11
- **Level:** native selected instruction comparisons and structural reference screen
- **Scope:** 3584 paired StartFuel cases,14336 checks,5 new bytes reclaimed,10 E shorter; live frame and working RAM equal, dead stack differs. 3072 DRB dispatcher cases,6144 checks,768 admitted,2304 rejected. No independent RPM gate.
- **Path:** profiles/FCC_C4_SPARK_RECLAIM.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_RECLAIM.md
- **Evidence commit:** fecad877d6e2d78a2f0b248bf4ed02cb960b3e07
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** upstream DRB admission and reset/indirect ownership; further Enhanced compaction and qualified placement; combined IRQ timing and complete incoming references; independent Spark validity and publication/consumers

### FCC-C4/5007033/O2-SPARK-SNAPSHOT-15
- **ROM:** existing composite plus no-cave O2 correction; in-memory shared cleanup candidate
- **Architecture:** HC11
- **Level:** native selected paired execution and structural reference screen
- **Scope:** 8192 paired scenarios,40960 checks zero mismatch; two newly reclaimable bytes, commit +3 E before CLI, discard unchanged. Snapshot loader factoring rejected on size/stack grounds.
- **Path:** profiles/FCC_C4_SPARK_SNAPSHOT_COMPACT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_SNAPSHOT_COMPACT.md
- **Evidence commit:** 5ceaad97624074958a6c7fe7dd473679c8aaa1ac
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** pending IRQ and compare timing qualification; combined StartFuel and cleanup candidate; FeedbackGuard and Row0 size factoring; independent Spark validity and publication

### FCC-C4/5007033/O2-SPARK-FEEDBACK-16
- **ROM:** existing composite plus no-cave O2 correction; in-memory FeedbackGuard compaction
- **Architecture:** HC11
- **Level:** native paired selected execution and structural incoming-edge screen
- **Scope:** 20224 paired scenarios,101120 checks zero mismatch, eleven contiguous bytes, no selected cycle/stack/RAM change. Ordered flag writes retained. Cross-index in FCC repository.
- **Path:** profiles/FCC_C4_SPARK_FEEDBACK_COMPACT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_FEEDBACK_COMPACT.md
- **Evidence commit:** a5bfba2fa57dff48742eab4eae26d27e354a6d33
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** combined compaction and actual pending IRQ timing; remaining indirect control-flow and ownership; Row0Signed/Unsigned size screen; independent Spark validity and publication

### FCC-C4/5007033/O2-SPARK-ROW0-17
- **ROM:** existing composite plus no-cave O2 correction; in-memory Row0 relocation and shared helper alternatives
- **Architecture:** HC11
- **Level:** native paired selected caller execution and structural reference screen
- **Scope:** 16384 conditions,98304 checks zero mismatch. Relocate existing 18-byte gap with no cycle/depth change; shared optional six newly freed bytes, +11 E and two stack bytes. No allocation.
- **Path:** profiles/FCC_C4_SPARK_ROW0_COMPACT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_ROW0_COMPACT.md
- **Evidence commit:** 0078298ca36617641cb491fad96960166fc832e6
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** combined compaction and actual pending IRQ timing; remaining indirect control-flow and ownership; independent Spark validity and publication

### FCC-C4/5007033/O2-SPARK-COMBINED-18
- **ROM:** existing composite plus no-cave O2 correction; combined four in-memory compactions
- **Architecture:** HC11
- **Level:** native paired full selected Spark/Fuel routine execution and combined layout verification
- **Scope:** 2016 pairs,10080 checks zero mismatch;93 changed bytes, checksum33, no overlap/calibration delta; 45 bytes across four candidate runs,18 newly recovered; Fuel -7/-10 E, Spark0; reused 18:E0 fix,224 cold off-idle complete.
- **Path:** profiles/FCC_C4_SPARK_COMPACTION_COMBINED.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_COMPACTION_COMBINED.md
- **Evidence commit:** 760c7635f1d7b2c47b7961780c6b74c8f6b823c0
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual accepted TIC1/OC1 and compare-deadline qualification; local masked commit +3 E; indirect control-flow and RAM/ROM ownership; cold stack-overlay branch and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-COMBINED-IRQ-19
- **ROM:** existing composite plus no-cave O2 correction; combined four in-memory compactions
- **Architecture:** HC11
- **Level:** native selected logical boundary IRQ and chronological local timer events
- **Scope:** 364 pairs,616 accepted/restored IRQs,302 DEDA visits,670 checks. Four cutoff differences at return; local Commit +3 E, Discard0. No continuous equivalence or event-loss proof.
- **Path:** profiles/FCC_C4_SPARK_COMPACTION_IRQ.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_COMPACTION_IRQ.md
- **Evidence commit:** 0b6b2218503a0670165f07543422b1d9a0915fcd
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** caller continuation after local return and compare target-write deadlines; multiple adjacent events and natural phase chain; remaining indirect references and resource qualification; independent Spark validity and publication

### FCC-C4/5007033/O2-SPARK-CALLER-20
- **ROM:** existing composite plus no-cave correction and three in-memory compactions; original Snapshot retained
- **Architecture:** HC11
- **Level:** native selected caller continuation and chronological timer events
- **Scope:** 144 pairs,432 bounded checks;212/180 accepted/restored IRQs,24 sequence and12 controlled field differences, min modular Compare margin679/667 ticks. Snapshot optional TODO, not a blocker.
- **Path:** profiles/FCC_C4_SPARK_COMPACTION_CALLER.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_COMPACTION_CALLER.md
- **Evidence commit:** 754eecb60c23e1336198294bce5f22fd54658bfb
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** common absolute time horizon and event delivery/order/phase reconciliation; physical compare deadlines and nested/continuous IRQ qualification; indirect references and RAM/ROM ownership; independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-HORIZON-21
- **ROM:** existing composite plus no-cave correction and three in-memory compactions; original Snapshot retained
- **Architecture:** HC11
- **Level:** native selected continuous caller and scheduler common nominal horizon
- **Scope:** 144 pairs,1152 checks,96/96 IC1 captured and accepted per image, no lost capture, all selected fields and phase equal; four residual IRQ sequence/count differences; 364/368 IRQ accepted,336/336 completed.
- **Path:** profiles/FCC_C4_SPARK_COMPACTION_HORIZON.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_COMPACTION_HORIZON.md
- **Evidence commit:** 74a89365ade62250ca8b6420e33ec7cf63f1e31d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** residual adjacent-event scheduling, compare output phase, extended common horizon and next phase0 event; remaining indirect references and RAM/ROM ownership; independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-PHASE0-22
- **ROM:** existing composite plus no-cave correction; three-change and two-change timing-neutral in-memory variants
- **Architecture:** HC11
- **Level:** native selected extended residual phase0 and modeled timer output comparison
- **Scope:** 8 conditions,24 runs,104 checks; 16 captures and8 phase0 each; three-change force timestamp delta up to1132 E, two-change matches all8 selected projections. StartFuel and Snapshot deferred.
- **Path:** profiles/FCC_C4_SPARK_COMPACTION_PHASE0.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_COMPACTION_PHASE0.md
- **Evidence commit:** e108f6f50cae4d6e88261405d2144190b4759d8d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** wider integrated timing and physical qualification; indirect/data ownership and diagnostic lifetime; independent Spark validity and publication

### FCC-C4/5007033/O2-SPARK-OWNERSHIP-23
- **ROM:** existing composite plus no-cave correction and timing-neutral FeedbackGuard/Row0 compactions
- **Architecture:** HC11
- **Level:** bounded structural ROM reference and indexed destination screen
- **Scope:** Seven indirect dispatch tables/116 entries,40->33 open entries; 37 candidate FF bytes,67 raw word matches, no selected direct or annotated references. 256 FB values at8041 no046A overlap, diagnostic alias remains.
- **Path:** profiles/FCC_C4_SPARK_COMPACTION_OWNERSHIP.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_COMPACTION_OWNERSHIP.md
- **Evidence commit:** 4f96930aedd42e3fe8d11a943d5730de38d49857
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 67 raw word matches and 33 remaining graph entries; DRB static 5144 anomaly and lifetime/admission; independent validity storage and integrated timing/publication

### FCC-C4/5007033/O2-SPARK-RAWREF-24
- **ROM:** 5007033 exact reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** fresh exact-image hash and static raw source triage
- **Scope:** 67/67 raw matches reproduced, source pairs unchanged; 51 provisional operand boundary patterns, 3 source/word boundaries, 3 manifest overlaps, 9 other calibration, 1 copyright boundary; no allocation
- **Path:** profiles/FCC_C4_SPARK_RAW_REFERENCES.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_RAW_REFERENCES.md
- **Evidence commit:** b7a15fbd0c351db14438db5b27563e0f8ae21da1
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** independent instruction operand alignment and calibration consumers; 33 graph entries and indexed ROM provenance; DRB 5144 and RAM046A diagnostic/reset lifetime; independent Spark validity and atomic publication

### FCC-C4/5007033/O2-SPARK-RAWREF-25
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** static decoded instruction alignment and calibration source mapping
- **Scope:** 51/51 provisional patterns aligned, 46 adjacent instruction boundaries and 5 bit operands; 12/12 calibration source sites mapped; 67/67 structurally categorized, 33 graph entries remain, no allocation
- **Path:** profiles/FCC_C4_SPARK_RAWREF_ALIGNMENT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_RAWREF_ALIGNMENT.md
- **Evidence commit:** f97d690e71e83498a4f8e62f054ec2caa18de0db
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** CCB5 consumer and filler/indexed reader ownership; 33 graph entries including decode/outside and indirect target provenance; DRB 5144 and RAM046A diagnostic/reset lifetime; independent Spark validity and atomic publication

### FCC-C4/5007033/O2-SPARK-RAWREF-26
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** conditional indirect dispatch target-set integration and decode root triage
- **Scope:** 17 conditional indirect sites resolved; graph 20879 nodes, open 33->16; no new candidate ROM references; six non-indirect entries triaged but not removed; ten indirect sites remain
- **Path:** profiles/FCC_C4_SPARK_DISPATCH_DELTA.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_DISPATCH_DELTA.md
- **Evidence commit:** 53e60158aaeb7d808dc60cc68019f2b40becf9d9
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** typed root/data validation of six non-indirect entries; ten indirect target provenance sites; CCB5 and filler/indexed reader ownership; DRB RAM046A lifetime and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-RAWREF-27
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** conditional indirect target-set integration
- **Scope:** 8 additional conditional sites; 245 selected table words; graph 20879 nodes; open 16->8; ATM 64th word boundary discrepancy; no new candidate references or allocation
- **Path:** profiles/FCC_C4_SPARK_DISPATCH_FOLLOWUP.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_DISPATCH_FOLLOWUP.md
- **Evidence commit:** b7f324ceafc0d2d3f23f320f23ff071f391d43d2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 5144 and 6CBD indirect provenance; six typed decode/outside entries; ATM table boundary lifecycle; CCB5 and filler/indexed reader ownership; RAM046A and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-RAWREF-28
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** typed ROM initial root structural comparison
- **Scope:** 20879->20838 nodes, 8->3 open, 5 decode failures absent; 67 raw matches unchanged, no allocation
- **Path:** profiles/FCC_C4_SPARK_TYPED_ROOTS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_TYPED_ROOTS.md
- **Evidence commit:** e636a2d8b0f5723c5df1a7ad8434de8da824ec10
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 021E/5144/6CBD residual diagnostic domains; indexed ROM readers and CCB5/filler ownership; RAM046A diagnostic/reset lifetime; independent Spark validity and atomic publication

### FCC-C4/5007033/O2-SPARK-RAWREF-29
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** indexed operand inventory and local address/source extent screen
- **Scope:** 1433 indexed memory sites, 255 local predecessor patterns no candidate overlap, 902 immediate index loads, seven CCB5-near lookup extents, checksum reads all 37 bytes, 256 raw FASTDAX words unchanged
- **Path:** profiles/FCC_C4_SPARK_INDEXED_READERS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_INDEXED_READERS.md
- **Evidence commit:** 6ef5b31c5dbcb4e8c36b0a034e58ff466d0dee70
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** computed base and all-predecessor provenance including 1178 sites without simple pattern; 021E/5144/6CBD and generic diagnostic domains; CCB5 other consumers; RAM046A lifetime and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-RAWREF-30
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** conditional reverse predecessor address provenance
- **Scope:** 1433 indexed sites,513 finite conditional sets,299 partial,621 unknown; no computed candidate/046A/CCB5 overlap; no allocation
- **Path:** profiles/FCC_C4_SPARK_INDEXED_PREDECESSORS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_INDEXED_PREDECESSORS.md
- **Evidence commit:** 72cae9746ee179edadc99f3d02ec0dd10b5c69d3
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 920 sites without finite conditional sets; helper contracts and bounded pointer domains; 021E/5144/6CBD and generic diagnostic domains; CCB5 other consumers; RAM046A lifetime and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-RAWREF-31
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** conditional leaf call register preservation
- **Scope:** 54 X/65 Y/54 both; four additional finite sets at 012F; total517 finite,299 partial,617 unknown
- **Path:** profiles/FCC_C4_SPARK_LEAF_CONTRACTS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_LEAF_CONTRACTS.md
- **Evidence commit:** d33143bc690369bcf2591356b99d89777cb8568a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 916 sites without finite sets; ABX/ABY, nested/stack contracts; 021E/5144/6CBD and generic diagnostic domains; CCB5 other consumers; RAM046A lifetime and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-RAWREF-32
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** conditional ABX/ABY conservative address envelopes
- **Scope:** 108 sites,32 narrowed,5 singleton; 590 finite,325 partial,518 unknown; four partial ROM overlaps qualified only for three table origins; reset source domain and existing diagnostic alias reconciled
- **Path:** profiles/FCC_C4_SPARK_AB_DOMAINS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_AB_DOMAINS.md
- **Evidence commit:** 38663506e26ca7aad16d19f32c5c7f9115ba35b6
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 843 sites without complete finite envelope; FA9D/FAB0 alternate and general caller provenance; 021E/5144/6CBD and generic diagnostic domains; RAM046A lifecycle and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-RAWREF-33
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** conditional 2D lookup caller provenance and extent audit
- **Scope:** 193 direct edges,173 finite/9 partial/11 unknown;159 tables/503 points/1853 bytes; C729 stock nonmonotonic axis; no candidate overlap for resolved tables
- **Path:** profiles/FCC_C4_SPARK_LOOKUP_EXTENTS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_LOOKUP_EXTENTS.md
- **Evidence commit:** ec4c8b57989571df34f25933cebc7c1b9c3329e6
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 20 direct caller edges not fully resolved in generic survey; alternate/indirect lookup entry and context provenance; 843 indexed sites without complete finite envelope in RAWREF-32; RAM046A lifecycle and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-RAWREF-34
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral two-change control
- **Architecture:** HC11
- **Level:** conditional direct 2D lookup caller reconciliation
- **Scope:** 193/193 selected direct edges,188 distinct bases,575 points,2112 summed extent bytes; zero candidate overlaps; C729 remains stock anomaly
- **Path:** profiles/FCC_C4_SPARK_LOOKUP_CALLERS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_LOOKUP_CALLERS.md
- **Evidence commit:** b28856cd563375ad5d0580b0ff360a8b8203261b
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** scratch/stack and caller admission conditions, alternate/indirect entry; general indexed reader provenance outside lookup; RAM046A lifecycle and independent Spark validity/publication

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-35
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y
- **Architecture:** HC11
- **Level:** conditional common reset RAM clear and validity lifecycle qualification
- **Scope:** 2834 identical selected bytes; 955/835 bulk clear domains, 1024 source-model checks; 046A not retained, existing shared ownership, no unqualified 0466 bit
- **Path:** profiles/FCC_C4_SPARK_RAM_LIFECYCLE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_RAM_LIFECYCLE.md
- **Evidence commit:** 444eedf09cbb86d30737c7af9c3c60f3f581cb43
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** independent Spark validity state ownership and lifecycle; generic indexed reader and IRQ uncertainties; atomic publication and reset/abort/recovery integration

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-36
- **ROM:** 5007033 source contracts; abstract model
- **Architecture:** HC11
- **Level:** conditional direct-page ownership and independent abstract validity lifecycle
- **Scope:** 15 direct-page candidates excluded from unconditional allocation; 40 abstract reachable states,480 edges,4320 checks,0 violations; negative controls20/24/92; CCR bookkeeping only
- **Path:** profiles/FCC_C4_SPARK_VALIDITY_LIFECYCLE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_VALIDITY_LIFECYCLE.md
- **Evidence commit:** 98d019733e78c1870d5e961b608408907d6f15cf
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** independent persistent state ownership; native publication/IRQ and startup fallback qualification; generic indexed access and ROM allocation

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-37
- **ROM:** synthetic instruction fixture; 5007033 prior evidence
- **Architecture:** HC11
- **Level:** isolated HC11 model context execution and conditional representation bound
- **Scope:** 10240 cases,28672 checks,3072 accepted/6144 masked IRQ attempts,zero mismatch; conditional 17-bit lower bound for unrestricted logical representation
- **Path:** profiles/FCC_C4_SPARK_CONTEXT_QUALIFICATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_CONTEXT_QUALIFICATION.md
- **Evidence commit:** 2981ff100fdec1a8c8ce2831a19e3371a4f05e16
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** reachable value domains and persistent storage ownership; actual publication, nested IRQ, startup and consumer qualification; prior ROM allocation and generic indexed reader uncertainties

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-38
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y; prior isolated stack fixture
- **Architecture:** HC11
- **Level:** selected instruction-model cold fixture recovery and conditional arithmetic value envelope
- **Scope:** 224 formerly blocked conditions complete,896 checks,0 mismatch;512 tail calls,589824 arithmetic combinations,2304 pairs,conditional 12-bit bound
- **Path:** profiles/FCC_C4_SPARK_COLD_AND_VALUE_DOMAIN.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_COLD_AND_VALUE_DOMAIN.md
- **Evidence commit:** 6df8883483c4fd10f3631051479091a614253b52
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** unchanged calibration and common-shift assumptions across actual admitted contexts; persistent storage and independent validity ownership; same-revision stable/IRQ regression and integrated publisher

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-39
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y; existing isolated stack fixture
- **Architecture:** HC11
- **Level:** same-revision selected regression and abstract representation sensitivity
- **Scope:** 1008 stable and336 selected IRQ,4704 checks,0 mismatch;129 abstract domains, conditional12-bit bound through radius6
- **Path:** profiles/FCC_C4_SPARK_REGRESSION_AND_DOMAIN.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_REGRESSION_AND_DOMAIN.md
- **Evidence commit:** d0bf42a5fff4eb677f3c01bb1deb0fffd31b5bcb
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** independent storage ownership and calibration-domain assumptions; integrated publication, startup and coherent consumer qualification; full asynchronous and nested IRQ, ROM allocation

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-40
- **ROM:** 5007033 C3 package readback; C4 prior conditional model
- **Architecture:** HC11
- **Level:** read-only calibration coverage and alternative abstract state accounting
- **Scope:** 145/145 manifest matches, no XDF/manifest overlap with40-byte ADO2 domain; conditional 13-bit count if both values retained across invalidation
- **Path:** profiles/FCC_C4_SPARK_CALIBRATION_STATE_CONTRACT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_CALIBRATION_STATE_CONTRACT.md
- **Evidence commit:** 3e53b60f718d6ea26cf99fdd20bff6786a308510
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** consumer semantic equivalence and legacy state retention; independent persistent RAM ownership; integrated publication and complete IRQ qualification

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-41
- **ROM:** 5007033 source; prior conditional arithmetic model
- **Architecture:** HC11
- **Level:** named consumer source screen and conditional incremental state accounting
- **Scope:** three named C8 reads, one named write; cold/warm clear;33024 abstract set checks, conditional5 additional bits at r4
- **Path:** profiles/FCC_C4_SPARK_CONSUMER_STATE_ACCOUNTING.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_CONSUMER_STATE_ACCOUNTING.md
- **Evidence commit:** d80c0899f52f1e16271330965522b814e53cc3ca
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** numeric/indexed aliases and consumer admission; state equivalence, storage ownership and reset lifecycle; integrated publication and complete IRQ qualification

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-42
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral control
- **Architecture:** HC11
- **Level:** selected read-only RAM operand reconciliation
- **Scope:** 54 direct sites across11 RAM bytes; C8 3 reads/1 write, indexed envelope overlaps; no allocation
- **Path:** profiles/FCC_C4_SPARK_RAM_REFERENCE_DELTA.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_RAM_REFERENCE_DELTA.md
- **Evidence commit:** 59df8f2baaf7e5ccac85775ba019ae0ad06c6c1a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 843 incomplete indexed sites, actual admission and shared ownership; independent validity storage and semantic equivalence; integrated publication and IRQ qualification

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-43
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral control
- **Architecture:** HC11
- **Level:** selected structural envelope and source RESET reconciliation
- **Scope:** 13 RAM bytes,42 unique envelope hits (29 finite/13 partial),3 source-qualified RESET store sites missed by computed overlap; union45 candidates
- **Path:** profiles/FCC_C4_SPARK_RESET_REFERENCE_RECONCILIATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_RESET_REFERENCE_RECONCILIATION.md
- **Evidence commit:** 86ab8d692d6261c4b731cdc6c26141cc55a4527a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** non-reset shared owners and incomplete indexed domains; independent storage and publication qualification

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-44
- **ROM:** abstract lifecycle; no ROM execution
- **Architecture:** HC11
- **Level:** abstract observational equivalence and product-graph check
- **Scope:** 40 states/480 transitions;20 Spark-only classes,40 combined;780 pairs per observation set,20/0 equivalent; maximum distinguishing length6
- **Path:** profiles/FCC_C4_SPARK_STATE_EQUIVALENCE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_STATE_EQUIVALENCE.md
- **Evidence commit:** 4a4f3e2cda017df74251c06855386c56636eaf21
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** concrete value and consumer observation requirements; independent storage ownership and actual publication/IRQ

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-45
- **ROM:** 5007033 source and abstract lifecycle
- **Architecture:** HC11
- **Level:** ordinary named ownership and abstract lifetime projection
- **Scope:** six occupied adjacent bytes reaffirmed;1040 projection checks,zero mismatch;8 loss-of-information collisions
- **Path:** profiles/FCC_C4_SPARK_STATE_LIFETIME.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_STATE_LIFETIME.md
- **Evidence commit:** e3485801c1e298fcbc331bc4da59556a9816866d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** remaining non-reset indexed envelope ownership and incomplete bounds; concrete state lifetime and cancellation; integrated publication and complete IRQ qualification

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-46
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral control
- **Architecture:** HC11
- **Level:** conditional ordinary source-local indexed owner reconciliation
- **Scope:** 14 of42 candidates reconciled,9 conditional non-overlaps,5 timing owners retained;512 host checks
- **Path:** profiles/FCC_C4_SPARK_INDEXED_OWNER_DELTA.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_INDEXED_OWNER_DELTA.md
- **Evidence commit:** 7e187cf8bd5816f666a894a941576f7d5e7018a2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 28 candidates not newly qualified and incomplete generic bounds; independent storage ownership and actual publication; IRQ and physical qualification

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-47
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y, neutral control
- **Architecture:** HC11
- **Level:** conditional shared-field and ordinary adaptive owner reconciliation
- **Scope:** 12 of28 residual candidates classified; cumulative26/42;16 open;19/226 modified update bytes prevent stock source bound transfer
- **Path:** profiles/FCC_C4_SPARK_SHARED_OWNER_DELTA.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_SHARED_OWNER_DELTA.md
- **Evidence commit:** 8d7986be8316c37b326efce5f57480427c7f72c4
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** modified ordinary adaptive flow, remaining owner categories and incomplete generic bounds; independent storage ownership and actual publication; IRQ and physical qualification

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-48
- **ROM:** 5007033 reconstructed C4+DTC+sentinel+ISO-Y; existing research control
- **Architecture:** HC11
- **Level:** selected instruction-model ordinary adaptive address trace
- **Scope:** 448 complete,1184 checks zero mismatch;4 conditional non-overlap rows; cumulative30/42
- **Path:** profiles/FCC_C4_SPARK_ADAPTIVE_OWNER_TRACE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_ADAPTIVE_OWNER_TRACE.md
- **Evidence commit:** 5af8b7f32b864ba93391b7555447fdd591845599
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 12 residual candidates and incomplete generic bounds; independent persistent storage and actual publication; IRQ and physical qualification

### FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-49
- **ROM:** 5007033; report reconciliation only
- **Architecture:** HC11
- **Level:** independent report accounting and evidence gate
- **Scope:** 30/42 conditionally classified unchanged; residual 12 consist of 7..12 finite and 0..5 partial envelopes; six feasible integer distributions; 3 RESET sites separate; no new allocation or execution; 20 explicit classified row IDs recovered, 10 classified rows group-only and 12 unclassified (22 missing individual IDs); supporting inventory commit 1aadbda676f57bf8a160a4c59fd26d9df4329810, profiles/FCC_C4_SPARK_OWNER_ROW_EVIDENCE_49.json. Supporting isolated HC11 memory regression: 61,260 completed instruction cases, 428,820 checks, zero mismatches, 180 exclusions; no ECU ROM/IRQ or ownership coverage increment. Evidence e6bb9d5ab09a4503a40bbbc5fdde0d4c6fd522c5, profiles/FCC_HC11_SYNTHETIC_INDEXED_MEMORY.md. Additional isolated HC11 indexed/context evidence: 125,952 cases/498,688 checks, zero baseline mismatches, 8192 accepted/8192 masked IRQ; four temporary model negative controls detected; cumulative isolated 187,212/927,508. Evidence 8c3bba7383445f16e577264c2f5803e0b944001b, profiles/FCC_HC11_SYNTHETIC_INDEXED_CONTEXT.md. Actual ROM ownership coverage unchanged. Nested/index synthetic regression 534,368 completed cases/1,126,816 checks zero mismatch after test-only cycle-oracle correction; 19,200 accepted/9,600 masked IRQ entries, three unsupported Y-index probes. Cumulative isolated 721,580/2,054,324. Evidence 7f017d5167ea058380b58e833739f6c6a49704d2, profiles/FCC_HC11_SYNTHETIC_NESTED_INDEX.md. Actual ROM coverage unchanged. Independent abstract recovery/noninterference audit: 2000 host-side checks over 40 states, zero failures; conditional recovery obligations clarified; no emulator use or ROM coverage increment. Evidence 806e2e1bba5a48b54b3b41776b498f73303ff254, profiles/FCC_C4_SPARK_ABSTRACT_RECOVERY_AUDIT.md. Static source evidence: six stock files, 27 named references; one additional O2AdvanceIncrement source read relative to experimental structural report, unresolved cross-scope discrepancy, not a verified defect. Report incidence counts and RESET arithmetic reconciled. Evidence 0bf878baa1a397eae67691c55ca4d2aee16d04b6, profiles/FCC_C4_SPARK_SOURCE_EVIDENCE_RECONCILIATION_49.md. No emulator use, no coverage increment. Independent C3 calibration metadata geometry:145/145 manifest-XDF range matches,1639 shared distinct bytes,0 overlaps/exclusive bytes; nonzero stride confined to16 unaddressed elements. Evidence 13b575ab9ba307e006e74c1f08028d77d572c870, profiles/FCC_C4_CALIBRATION_METADATA_GEOMETRY_49.md. No fresh BIN or emulator verification, no owner coverage increment. Independent metadata completeness:145 unique IDs/titles,8 table dimensions,16 label axes/224 labels,161 unit/math entries;34 empty scalar descriptions,57 raw labels,10 overlap,81 distinct documentation review candidates. 20 curve descriptors structurally consistent. Evidence d404558871695f6f2d09ecc455fe528acb118790, profiles/FCC_C4_CALIBRATION_METADATA_COMPLETENESS_49.md. No semantic/physical certification, emulator execution or owner coverage increment. Documentation cross-reference review:81/81 manifest matches,22 bilingual exact symbol-token table references,59 without exact hits,7/10 priority bilingual. Inventory 1bad6933a51a3da26ea0b4e173de267bfe02a45f, profiles/FCC_C3_DOCUMENTATION_REVIEW_49.json; post-save counts verified. All semantic review pending; no emulator use or owner coverage increment. Bilingual reference field audit:22 exact Name-column matches,1 contextual hit excluded;20 exact pairs with both descriptions,2 lacking description;161 paired-field checks/0 mismatches. Inventory d1713005936a252bea20e63c10643dcebc47969c, profiles/FCC_C3_DOCUMENTATION_REVIEW_49.json. No semantic qualification, emulator use or owner coverage increment. Calibration documentation history:122 Alpha and 145 each Rev B/C/C1/C2 identical matched C3 definition bodies;34 blanks inherited from Alpha. Seven alternative documents,413 lexical comparisons across59 candidates,0 exact hits. Evidence 6a827dbe01747e85e6dd81320852ffeecd0f0e17, profiles/FCC_C3_DOCUMENTATION_HISTORY_49.md. No semantic qualification, emulator use or owner coverage increment. Whole-reference completeness:460 aligned EN/RU rows,58 tables,208 identical nonblank descriptions,252 blanks; untranslated Russian long names and descriptions; no explicit citation markers by heuristic. Evidence d2e033dfc2f4c89780936452ba93e671b67301dc, profiles/FCC_CALIBRATION_REFERENCE_COMPLETENESS_49.md. No semantic qualification, emulator use or owner coverage increment.
- **Path:** profiles/FCC_C4_SPARK_OWNER_ACCOUNTING_49.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_C4_SPARK_OWNER_ACCOUNTING_49.md
- **Evidence commit:** 3a2c19ac3d79cc1d7ed0219bafa9c1f8c45884f1
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact identities of ten group-only classified rows and twelve residual unclassified rows unavailable in recovered reports; 843 incomplete generic indexed sites; no global closure; Independent persistent state, actual publication, timing and physical qualification; 37 potential ROM bytes plus one separate byte not admitted

## FCC-HC11 (175)

### FCC-HC11/5007033/DRB-LOAD-01
- **ROM:** Enhanced-255 SHA256 21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf
- **Architecture:** HC11
- **Level:** selected binary suffix tests + source mapping
- **Scope:** 512 fixtures/1536 checks; DRBIII read 043C and special RAM write 043C; generic diagnostic access can touch live state. Complete serial reachability and C4 revalidation open; do not use idle-DRB alias proof for active DRB.
- **Path:** profiles/FCC_OC1_DIAGNOSTIC_LINK_AUDIT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_OC1_DIAGNOSTIC_LINK_AUDIT.md
- **Evidence commit:** 2ba8d0f23a683675c159e37610ccaa95cc912345
- **Owner:** DDex89/ECU-Test-Bench

### FCC-HC11/5007033/RESET-TRAP-FRAME-01
- **ROM:** B4CC 5007033 / 5269718; selected B559/B4F3/B4C2 comparison
- **Architecture:** HC11
- **Level:** source and HC11 reference manual; no binary run
- **Scope:** Normal FFFE checksum vs COP FFFA / clock FFFC marker path; TSX LDD 08,X records PCL plus adjacent byte for ordinary IRQ. C-series equivalence and physical reset pending.
- **Path:** docs/en/reset-retention-audit.md
- **Evidence commit:** f4a3976f4b8af1babd5b2150606e732004eec4a3
- **Owner:** DDex89/neon-fcc-firmware

### FCC-HC11/5007033/EEPROM-FAILURE-01
- **ROM:** published C3 SHA 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b; C4 writer body previously matched
- **Architecture:** HC11
- **Level:** source and selected actual opcode replay using existing HC11 CPU; synthetic EEPROM outcomes/reset
- **Scope:** 48 failure cases; DTC63 matures on 11 failed observations with free slot, both slots occupied permit repeated retries, shared 59.2 may abandon without new DTC63. 72 reset-cut cases reach Main, all clear volatile queue, 66 pending requests lost; EEPROM byte at cut retained. No O2 heater overlap.
- **Path:** profiles/FCC_EEPROM_FAILURE_AUDIT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_EEPROM_FAILURE_AUDIT.md
- **Evidence commit:** a2d5061810e4131785a7ae8cf9ba66e5bb21b01d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** whole composite fault-helper delta; slot reclamation and shared59.2 chronology; multi-byte EEPROM producer consistency; actual EEPROM programming and brownout physics; strict MAP/IRQ/COP replay

### FCC-HC11/5007033/DTC-EEPROM-LIFECYCLE-01
- **ROM:** published C3 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b
- **Architecture:** HC11
- **Level:** selected actual opcode replay with existing HC11 CPU; synthetic EEPROM and seeded diagnostic inputs; source cross-family comparison
- **Scope:** 4608 slot-aging cases /13824 assertions; 15 conditional writer/aging sequences; 4 erase fixtures; two real handler chronologies confirm asymmetric Link53→EEPROM63 suppression. Eight multi-byte failure fixtures show continuation after abandon; 65536 pair-reader cases accept only 4A B5. EMR normalized instructions equal across four stock families. No O2 overlap.
- **Path:** profiles/FCC_DTC_EEPROM_LIFECYCLE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_DTC_EEPROM_LIFECYCLE.md
- **Evidence commit:** 8711139c166ef74e4c4543eec1b779401acacec7
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** scheduled EMR ring torn-write and continuation ownership; normal DTC slot state reachability/replenishment; full composite and IRQ atomicity; physical EEPROM and reset; active DRB aliases

### FCC-HC11/5007033/O2-FEEDBACK-01
- **ROM:** C3 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b
- **Architecture:** HC11
- **Level:** source map and selected actual C3 opcode execution; no IRQ/hardware
- **Scope:** 262144 signed O2 update cases across normal/negative inhibit/diagnostic override/invalid BARO; zero mismatch. Actual C3 write guard included. Normal ADC, closed loop, adaptive fuel and idle spark dependency map; B559 two table pointers differ; other factory families call OBD scheduler absent B4CC. EE.0 shared with active legacy O2 diagnostic.
- **Path:** profiles/FCC_O2_FEEDBACK_AUDIT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_O2_FEEDBACK_AUDIT.md
- **Evidence commit:** 406bd3e8d049aa4e2f9e14622edbb56c8c92d486
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** adaptive pointer and timer ownership; normal closed-loop state trajectory; pressure-aware composition and spark; whole composite timing/IRQ; physical ADC/O2

### FCC-HC11/5007033/O2-ADAPTIVE-02
- **ROM:** C1/C2/C3 fetched; C4/C4+DTC/composite reconstructed from exact patch tuples
- **Architecture:** HC11
- **Level:** actual selected ROM instruction execution and source audit, no IRQ/hardware
- **Scope:** 458752 selector cases/1835008 checks, 143360 other write cases/430080 checks, zero mismatch. P0: BCS 4D06 lands at overwritten CLI 4D2F (JMP operand 79, ROL A600); 6 images reproduce, 238 below-timer C3 fixtures stop at ROM write with I set. 242 forced out-of-range pointers write outside adaptive area; natural corruption unproved.
- **Path:** profiles/FCC_O2_ADAPTIVE_AUDIT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_O2_ADAPTIVE_AUDIT.md
- **Evidence commit:** 0c712baea7050c0e71d6c9b6050551e20cb3daf8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** P0 live branch collision and all overlay incoming edges; qualified normal main/IRQ predecessor trace; safe separate candidate and I-state/readback regression; cylinder redirects; feedback consumption and idle spark

### FCC-HC11/5007033/O2-LIVE-TARGETS-03
- **ROM:** C1/C2/C3 fetched, C4/C4+DTC/composite reconstructed; repair fixture C3/Alpha and selected composite
- **Architecture:** HC11
- **Level:** source and actual selected instruction execution, isolated in-memory repair comparison; no IRQ/hardware
- **Scope:** P0 second live target 4C68: BMI4C43/BHI4C64 jump to JMP operand8F (XGDX), execute unintended ramp routine, AF unchanged but A/B/X changed; six images reproduce. Four composed selector→update paths reproduce 4D2F, four corrected memory fixtures return. 5880 adaptive +65281 feedback reject comparison cases,142322 checks, zero mismatch. 51 selected hook windows/1042 annotated pointer words screened, seven interior labels, four live collisions (8058/8D03 already fixed C4), three internal labels qualified locally.
- **Path:** profiles/FCC_O2_LIVE_TARGETS_AUDIT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_O2_LIVE_TARGETS_AUDIT.md
- **Evidence commit:** 87ebbc98f332b061154ef8f4db536eb6b9d232be
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** safe cave or no-cave redesign (E14E diagnostic table TEST ONLY); complete decoded/indirect incoming edges; actual normal Main/IRQ and ABI; cylinder redirects and fuel/spark consumers; O2 closure

### FCC-HC11/5007033/CCD-DISPATCH-01
- **ROM:** 5007033/B4CC; source schedule comparison B4C2/B4F3/B559
- **Architecture:** HC11
- **Level:** source and exhaustive arithmetic translation, no ROM execution
- **Scope:** 128 identical schedule entries across four source variants; 65536 TX and 256 RX index cases, zero mismatch; conditional EB.7 publication protection. Non-O2 slice, no change to O2 ownership.
- **Path:** profiles/FCC_CCD_DISPATCH_AUDIT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_CCD_DISPATCH_AUDIT.md
- **Evidence commit:** dd5e7273d63c9424f1a96852bf9bd375cc3b7380
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** all EB.7/EA.7 writers; EA.3 retry reassertion interleaving; accepted OC1 foreground replay; physical transport

### FCC-HC11/5007033/DRB-FAST-TABLE-01
- **ROM:** 5007033/B4CC; 5269718 calibration; DRBIII source comparison B4C2/B4F3/B559
- **Architecture:** HC11
- **Level:** source and finite input enumeration; no ROM execution
- **Scope:** DRBII FASTDA 95 accepted/157 rejected; FASTDAX 223 in-section, 29 beyond annotated table, 62 FFFF pointers; four control commands excluded. DRBIII A/B transmit discrepancy in four source families, reachability and protocol intent unproved.
- **Path:** profiles/FCC_DRB_FAST_TABLE_AUDIT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_DRB_FAST_TABLE_AUDIT.md
- **Evidence commit:** e45e8fcca7c985b53df3ba276063e98fe8d0c56c
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** DRBIII callers and reachability; exact ROM table domain and adjacent data; accepted OC1 SCI replay; physical transport

### FCC-HC11/5007033/O2-NO-CAVE-04
- **ROM:** published C3 and reconstructed C4+DTC+sentinel+ISO-Y, isolated memory delta
- **Architecture:** HC11
- **Level:** actual selected instructions and TOF ISR/RTI; no whole-engine or hardware qualification
- **Scope:** No new cave: rewrite existing 4D06..4D1C using signed overflow result sign, CLI then BCS 4D30; preserve 4C44/4C65 RTS redirects. 22 changed bytes incl checksum, no manifest/vector overlap. 114688 full ABI/RAM comparisons,2400 redirect comparisons,22400 composite source-oracle fixtures,224 accepted/rejected TOF pairs,324896 assertions zero mismatch. No E14E usage.
- **Path:** profiles/FCC_O2_NO_CAVE_AUDIT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_O2_NO_CAVE_AUDIT.md
- **Evidence commit:** 28239c3305ff472ee4ab0bfdcaad45a5eddf96e9
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** complete decoded/indirect incoming edges; accepted TIC1/OC1 and changing pressure guard interleavings; full main and O2 fuel/spark consumers; separate candidate integration and full hash/qualification; O2 closure

### FCC-stock/S01/SCI-REGRESSION-44
- **ROM:** Generic synthetic 8N1 peripheral/CPU fixtures; no ROM execution
- **Architecture:** HC11
- **Level:** same pinned revision mixed-environment regression
- **Scope:** 10/10 suites,108729 prior assertions:50529 standalone Node,58200 equivalent JS CPU/timer;13 hash-matched local files, no new coverage
- **Path:** profiles/FCC_STOCK_S01_SCI_REGRESSION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_REGRESSION.md
- **Evidence commit:** 08a00beae8affcfbc19f9d0a2f84d2c37b5a3383
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** standalone native CPU/timer integration modules; full ECU reset lifecycle and peripheral conformance; ordinary diagnostic session and physical qualification

### FCC-stock/S01/SCI-LIFECYCLE-45
- **ROM:** Generic synthetic host restart fixture; no stock ROM
- **Architecture:** HC11
- **Level:** source review and equivalent-JS synthetic restart epochs
- **Scope:** 48 epochs,12 configurations,53184 assertions; fresh-instance isolation, shared local clock, explicit SCR retention and external epoch offset
- **Path:** profiles/FCC_STOCK_S01_SCI_LIFECYCLE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_LIFECYCLE.md
- **Evidence commit:** f9a59eb8ff6eac966a0f5fe94cce9536db78c2f8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** native CPU/timer module execution; actual ECU reset and peripheral conformance; ordinary diagnostic session and physical qualification

### FCC-stock/S01/SCI-CONFORMANCE-46
- **ROM:** Generic synthetic peripheral fixtures, no stock ROM
- **Architecture:** HC11
- **Level:** native generic conformance and datasheet review
- **Scope:** 32 BAUD comparisons,224 model guards,96 clean cases,1120 new assertions
- **Path:** profiles/FCC_STOCK_S01_SCI_CONFORMANCE_NATIVE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_CONFORMANCE_NATIVE.md
- **Evidence commit:** ae7715ebb3ec64ef6bd5258e0348aebb14c0e350
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** unmodeled physical sampling and control modes; hardware RESET and ordinary stable session

### FCC-stock/S01/SCI-NATIVE-47
- **ROM:** Generic synthetic peripheral fixtures, no stock ROM
- **Architecture:** HC11
- **Level:** native peripheral regression and pinned full runner preflight
- **Scope:** 8 native modules,14 local blobs,51649 assertions including1120 new;3 negative runner controls;full native preflight blocked
- **Path:** profiles/FCC_STOCK_S01_SCI_CONFORMANCE_NATIVE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_CONFORMANCE_NATIVE.md
- **Evidence commit:** ae7715ebb3ec64ef6bd5258e0348aebb14c0e350
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** native full synthetic integration suite; actual ECU reset and physical qualification

### FCC-stock/S01/SCI-NATIVE-48
- **ROM:** Generic synthetic fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** full pinned native synthetic regression
- **Scope:** 12/12 modules,22/22 verified input files,163033 repeated assertions; previously111384 equivalent JS now native
- **Path:** profiles/FCC_STOCK_S01_SCI_NATIVE_FULL.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_NATIVE_FULL.md
- **Evidence commit:** 20cd2c3c39d2a08ffe8bebef095a234c1db1b97f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** full ECU reset and physical qualification; remaining peripheral conformance and ordinary firmware session

### FCC-stock/S01/SCI-LONG-CLOCK-49
- **ROM:** Generic synthetic fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** native generic host-clock boundary test
- **Scope:** 96 cases,8832 new assertions,1632 clean TX/RX bytes per direction;3 absolute clock boundaries
- **Path:** profiles/FCC_STOCK_S01_SCI_NATIVE_FULL.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_NATIVE_FULL.md
- **Evidence commit:** 20cd2c3c39d2a08ffe8bebef095a234c1db1b97f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** elapsed endurance and CPU/timer rollover not tested; actual ECU reset and physical qualification

### FCC-stock/S01/SCI-CONFORMANCE-50
- **ROM:** Generic clean synthetic frame reference; no stock ROM
- **Architecture:** HC11
- **Level:** native ideal digital frame and nominal stream test
- **Scope:** 139392 new assertions,8192 ideal 8-bit and16384 ideal 9-bit frames;8192 bytes each direction through composed 8N1
- **Path:** profiles/FCC_STOCK_S01_SCI_IDEAL_EXTENDED.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_IDEAL_EXTENDED.md
- **Evidence commit:** fdfc3e97fef2c6e4a333e0d255b67b96a12466ba
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual oversampling and ninth-bit register semantics; hardware reset and physical qualification

### FCC-stock/S01/SCI-NATIVE-51
- **ROM:** Generic clean synthetic frame reference; no stock ROM
- **Architecture:** HC11
- **Level:** extended native hash-pinned regression
- **Scope:** 14/14 modules,25 verified inputs,311257 assertions;171865 repeated and139392 new
- **Path:** profiles/FCC_STOCK_S01_SCI_IDEAL_EXTENDED.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_IDEAL_EXTENDED.md
- **Evidence commit:** fdfc3e97fef2c6e4a333e0d255b67b96a12466ba
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual ECU reset and physical qualification; remaining peripheral semantics

### FCC-stock/S01/SCI-WORD-52
- **ROM:** Generic clean-word register reference; no stock ROM
- **Architecture:** HC11
- **Level:** native isolated SCCR1/SCDR reference tests
- **Scope:** 24576 paired cases,221408 assertions across32 BAUD; known mask,8/9-bit word split, status/data, idle mode change
- **Path:** profiles/FCC_STOCK_S01_SCI_WORD_REGISTERS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_WORD_REGISTERS.md
- **Evidence commit:** 2644b8219fc0eabe3c1e3972e61f45aad3d272cb
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** integrated ninth-bit timed controller and remaining peripheral modes; actual ECU reset and physical qualification

### FCC-stock/S01/SCI-SCOPE-53
- **ROM:** Generic isolated SCI configuration model; no stock ROM
- **Architecture:** HC11
- **Level:** source documentation and equivalent-JS scope regression
- **Scope:** 512 configuration pairs,32 local resets,1194 assertions; optional modes deferred, not proved unnecessary
- **Path:** profiles/FCC_STOCK_S01_SCI_SCOPE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_SCOPE.md
- **Evidence commit:** 0adfe09114a1613c9ab7b61d7223694856256f0b
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** native execution of new test; actual ECU reset and ordinary bench requirements; physical qualification

### FCC-stock/S01/RESET-CONFORMANCE-54
- **ROM:** Generic synthetic initialization fixture; no stock ROM
- **Architecture:** HC11
- **Level:** native regression reproduction and selected initialization audit
- **Scope:** 533859 repeated native assertions;84 new comparisons,72 matches,12 nonmatches in3 categories; BAUD documentation discrepancy
- **Path:** profiles/FCC_STOCK_S01_RESET_CONFORMANCE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RESET_CONFORMANCE.md
- **Evidence commit:** 7a4379fb0a3232b657fd96c5259d8855e9776d10
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** explicit full MCU reset contract; physical retention and actual firmware operation

### FCC-stock/S01/RESET-CONTRACT-55
- **ROM:** Generic synthetic opt-in initialization fixture; no stock ROM
- **Architecture:** HC11
- **Level:** native opt-in synthetic reset initialization contract and regression
- **Scope:** 2048 synthetic cases,57348 new assertions;533859 prior assertions reproduced unchanged;591207 total across four native invocations
- **Path:** profiles/FCC_STOCK_S01_RESET_CONTRACT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RESET_CONTRACT.md
- **Evidence commit:** e67f351e2bfd0d008c02c2fcfb4283e7ccd4e797
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual MCU reset transition and cause; BAUD hardware ambiguity; physical retention and ordinary firmware operation

### FCC-stock/S01/RESET-INTEGRATION-56
- **ROM:** Generic synthetic initialization fixture; no stock ROM
- **Architecture:** HC11
- **Level:** native reusable synthetic initialization fixture
- **Scope:** 65536 parameter cases,96 paired fixtures,67176 new assertions;658383 total incl591207 repeated
- **Path:** profiles/FCC_STOCK_S01_RESET_INTEGRATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RESET_INTEGRATION.md
- **Evidence commit:** 7b8684bba750b558f5877cc56e85db84f6ba99e8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual MCU reset transition and physical qualification; ordinary firmware operation

### FCC-stock/S01/RESET-EVIDENCE-57
- **ROM:** Generic synthetic initialization fixture; no stock ROM
- **Architecture:** HC11
- **Level:** reset qualification inventory
- **Scope:** separates existing synthetic evidence and unresolved hardware/firmware gates
- **Path:** profiles/FCC_STOCK_S01_RESET_INTEGRATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RESET_INTEGRATION.md
- **Evidence commit:** 7b8684bba750b558f5877cc56e85db84f6ba99e8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** BAUD ambiguity; SPI/relocation; storage retention; physical reset and ordinary firmware operation

### FCC-stock/S01/STORAGE-EVIDENCE-58
- **ROM:** Evidence inventory and generic host test state; no new stock ROM execution
- **Architecture:** HC11
- **Level:** cross-reference evidence reconciliation
- **Scope:** Five existing reports reviewed; RAM/EEPROM PARTIAL across stock S01
- **Path:** profiles/FCC_STOCK_S01_STORAGE_EVIDENCE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_STORAGE_EVIDENCE.md
- **Evidence commit:** 61b5c091ada1963fdb94e9dda0fd469d2f52ff6c
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual reset and storage retention durability; full integration and physical qualification

### FCC-stock/S01/HOST-SNAPSHOT-59
- **ROM:** Evidence inventory and generic host test state; no new stock ROM execution
- **Architecture:** HC11
- **Level:** standalone native generic host snapshot test
- **Scope:** 50 cases,552 new assertions; in-memory copy isolation and explicit restart policies; no previous suite rerun
- **Path:** profiles/FCC_STOCK_S01_STORAGE_EVIDENCE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_STORAGE_EVIDENCE.md
- **Evidence commit:** 61b5c091ada1963fdb94e9dda0fd469d2f52ff6c
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** CPU/reset integration; actual memory retention and physical qualification

### FCC-stock/S01/HOST-LIFECYCLE-60
- **ROM:** Generic bounded NOP and host snapshot fixtures only; no stock ROM
- **Architecture:** HC11
- **Level:** native synthetic host lifecycle integration
- **Scope:** 16 cases,432 new assertions,552 prior reproduced; branch-local clock and independent host snapshots
- **Path:** profiles/FCC_STOCK_S01_HOST_LIFECYCLE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_HOST_LIFECYCLE.md
- **Evidence commit:** a5b7191283e643e54415c4405578cd6cf9cec7d8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual MCU storage mapping and retention; actual firmware integration and physical reset qualification

### FCC-stock/S01/HOST-REPRODUCTION-61
- **ROM:** Existing generic offline synthetic suite; no stock ROM
- **Architecture:** HC11
- **Level:** complete pinned native synthetic host regression reproduction
- **Scope:** 35 verified inputs,20 existing leaf tests,659367 prior assertions reproduced twice;3 launcher controls; no new ECU coverage
- **Path:** profiles/FCC_STOCK_S01_HOST_REPRODUCTION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_HOST_REPRODUCTION.md
- **Evidence commit:** ac2e914d0b5b8c629300051fa501ae8dcc933a23
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual MCU reset and physical storage durability; actual firmware and system integration

### FCC-HC11/HC11-BRANCH-64
- **ROM:** Generic single-instruction fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** native generic branch semantics
- **Scope:** 20480 cases,81920 new assertions; all16 relative conditions and256 CCR states,5 displacements
- **Path:** profiles/FCC_HC11_RELATIVE_CONDITIONS_64.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_HC11_RELATIVE_CONDITIONS_64.md
- **Evidence commit:** c3992190a54c9fbbab50dbcd8c0a5302e5e4df40
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** remaining instruction coverage and actual system qualification

### FCC-HC11/HC11-CCR-65
- **ROM:** Generic staged core candidate; no stock ROM
- **Architecture:** HC11
- **Level:** native staged generic CCR fix
- **Scope:** two missing instructions CLV/SEV;512 cases1536 new checks,81920 branch and111384 integration checks repeated
- **Path:** profiles/FCC_HC11_RELATIVE_CONDITIONS_64.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_HC11_RELATIVE_CONDITIONS_64.md
- **Evidence commit:** c3992190a54c9fbbab50dbcd8c0a5302e5e4df40
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** coordinated core/manifest update and full candidate regression

### HC11-CORE-QUALIFICATION-01
- **ROM:** Generic synthetic processor fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** session JS actual core execution, normal-mode opcode coverage; partial semantic qualification
- **Scope:** 307/307 normal-mode opcode encodings, 713 reserved fail-fast, 856580 cases/2711260 checks total; 124760 new cases/628264 new checks; no duplicate parallel coverage
- **Path:** profiles/HC11_CORE_QUALIFICATION_01.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_01.md
- **Evidence commit:** d49253971f23644f69601f18b47c7b53f6170ae6
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** TEST special mode, hardware illegal opcode trap, full instruction semantics and bus timing; delayed IRQ, reset and full native pinned integration suite; RAM-OWNERSHIP-49 paused 30/42; 37 potential ROM bytes not admitted

### HC11-CORE-QUALIFICATION-02
- **ROM:** Generic synthetic processor fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** session JS actual core execution; expanded semantic matrices; standalone fixture isolation
- **Scope:** 294 encodings in six semantic matrices; 27348907 new matrix executions/125571921 checks; final 15-suite replay 28205487 cases/128283181 checks, zero mismatches; separate existing division regression 9760 cases/19688 assertions; overlapping cases not unique coverage
- **Path:** profiles/HC11_CORE_QUALIFICATION_02.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_02.md
- **Evidence commit:** b40d49f17b29e88439a4dd040638ad06aa64ad8e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Deferred IRQ recognition, reset, hardware illegal opcode trap, TEST, bus timing; Untimed legacy paths and full native pinned integration regression; RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-CORE-QUALIFICATION-03
- **ROM:** Generic synthetic processor fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** session JS actual core execution; architectural boundary qualification
- **Scope:** 23937 new cases/152326 checks; final 17-suite replay 28229424 cases/128435507 checks, zero mismatches; separate division replay 9760/19688
- **Path:** profiles/HC11_CORE_QUALIFICATION_03.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_03.md
- **Evidence commit:** 9a11f350686fbff183661e3d3ebcf9821eb79e15
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Illegal opcode trap and TEST special mode; Bus sampling and late interrupt priority; peripheral reset and oscillator timing; Default legacy migration and full native pinned integration regression; RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-CORE-QUALIFICATION-04
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** session JS boundary resolver and CPU integration; logical callback observations
- **Scope:** 8416596 cases/8496513 assertions; zero failed assertions; 1792 confirmed vector-before-frame order discrepancy observations
- **Path:** profiles/HC11_CORE_QUALIFICATION_04.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_04.md
- **Evidence commit:** b943b60824f6842809d0bf4690cef546e129f924
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Vector read versus stack-write ordering; Illegal opcode trap and TEST; late arbitration and physical bus timing; Native full pinned integration regression; RAM-OWNERSHIP-49 paused 30/42; 37 potential ROM bytes unqualified

### HC11-CORE-QUALIFICATION-05
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** session JS actual core replay and ordered callbacks
- **Scope:** 4355 new cases/20483 checks; final 21-suite replay 36650375/136952503, zero failed assertions; architectural vector-order discrepancy 1792 to zero
- **Path:** profiles/HC11_CORE_QUALIFICATION_05.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_05.md
- **Evidence commit:** 66863b4e1e335d6a11d60d3874ca436cb3cc28ba
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Legacy migration, late arbitration, bus timing; Illegal opcode trap and TEST; full native integration; RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-CORE-QUALIFICATION-06
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** session JS replay and strict regression contract; native wrapper published not executed
- **Scope:** 22-suite evidence 36651399 cases/136953543 checks; zero failed assertions; separate 19-case contract self-test; static normal-mode 307 documented/714 reserved/3 prefix-only
- **Path:** profiles/HC11_CORE_QUALIFICATION_06.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_06.md
- **Evidence commit:** 714307dbe512e7e66931fc5f8d8fac67e5c73300
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Native CLI run and native integration; Hardware illegal opcode trap, TEST, late arbitration and physical bus timing; RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-CORE-QUALIFICATION-07
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** native subprocess mock self-test; session JS selected actual replay; exact source pins
- **Scope:** 25 pinned files; 25-case contract self-test PASS; 7 native mock scenarios/16 checks PASS; 3 actual suites 536412/1130916 PASS. Prior 22-suite evidence unchanged.
- **Path:** profiles/HC11_CORE_QUALIFICATION_07.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_07.md
- **Evidence commit:** cb4889b5cef941a8a4beceec526b88536458933e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Native full CPU replay blocked by DNS; native integration; Hardware illegal opcode trap, TEST, late arbitration and physical bus timing; RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-CORE-QUALIFICATION-08
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** full native pinned synthetic suite execution
- **Scope:** 22/22 suites, 36651399 cases/136953543 checks/0 failures, Node v22.16.0, exit 0, 14.910 s elapsed; all 26 source identities verified; 25-case contract self-test PASS; raw native report blob verified
- **Path:** profiles/HC11_CORE_QUALIFICATION_08.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_08.md
- **Evidence commit:** 23146921ce3495d52928d1d6fd0df247b7b40ac6
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Native peripheral and ECU integration; Hardware illegal opcode trap, TEST, late arbitration and physical bus timing; RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-CORE-QUALIFICATION-08-ENV-RECONCILIATION
- **Architecture:** HC11
- **Level:** actual environment diagnosis, native exact-source subset replay, verification of concurrent published evidence
- **Scope:** No production ROM or hardware. Native synthetic arbitration and native mock wrapper PASS; full published phase-08 native evidence verified; current-core integration not run.
- **Path:** RESEARCH_REGISTER.md
- **Owner:** DDex89/ECU-Test-Bench

### HC11-ENV-RETRY-20261205-1319
- **Architecture:** HC11
- **Level:** actual environment retry
- **Path:** RESEARCH_REGISTER.md
- **Owner:** DDex89/ECU-Test-Bench

### HC11-CORE-QUALIFICATION-09
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** published JS function replay, ordinary word-access callback contract
- **Scope:** 24576 cases/172032 checks, zero failures; aggregate/fallback read/write, callback order and metadata, modeled cycles. Existing phase-08 native evidence unchanged.
- **Path:** profiles/HC11_CORE_QUALIFICATION_09.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_09.md
- **Evidence commit:** 1e4e23b4758df74399b0ca02ca8e87f274f04b20
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** New standalone native test; Native peripheral integration historical pin and environment blockers; Hardware exceptions, TEST, late arbitration, physical bus timing; RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-CORE-QUALIFICATION-10
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** Word hook native replay 24576/172032 PASS, new byte hook 65536/458752 PASS; both exit 0 and empty stderr. Fixed phase-08 native evidence preserved.
- **Path:** profiles/HC11_CORE_QUALIFICATION_10.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_10.md
- **Evidence commit:** 18e9a8e7fc318470f4d4a342104403260c95160a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical bus timing, hardware exceptions, TEST, late arbitration; Native peripheral integration (prior independent blockers); RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-92
- **ROM:** Generic synthetic clean 8N1 fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 288 cases, 2304 reference frame pairs, 86592 assertions PASS; four host clock partition strategies at 32 BAUD configurations, three initial clocks and three idle intervals; 5/5 input blobs match
- **Path:** profiles/HC11_SCI_CLOCK_PARTITION_92.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SCI_CLOCK_PARTITION_92.md
- **Evidence commit:** 3a6f32acc052ccd8c5876e58af34449381921f36
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical sampling and bus timing; Optional SCI modes and actual ECU integration; Physical qualification

### HC11-93
- **ROM:** Generic synthetic clean 8N1 fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 2048 cases, 1024 BAUD pairs, 16384 clean TX/RX frame pairs, 151552 assertions PASS; complete disabled-idle configuration matrix with two independent instances, two clock origins; 5/5 verified input blobs
- **Path:** profiles/HC11_SCI_NOMINAL_RECONFIGURATION_93.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SCI_NOMINAL_RECONFIGURATION_93.md
- **Evidence commit:** 04097db22a56d8f46718b8e26cbd260343cc4174
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Active-transfer reconfiguration and optional SCI modes; Physical sampling and bus timing; Actual ECU integration and physical qualification

### HC11-CORE-QUALIFICATION-11
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs, pinned extended regression
- **Scope:** 18432 new cases/4190208 instructions/12625920 checks PASS; extended 25-suite native replay 36759943/150210247 PASS, 29 pinned inputs, exit 0, empty outer stderr. Prior evidence preserved.
- **Path:** profiles/HC11_CORE_QUALIFICATION_11.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_11.md
- **Evidence commit:** 87f393a71337991608f70107bb83172122b44c13
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical bus timing, hardware exceptions, TEST, late arbitration; Native peripheral integration (prior independent blockers); RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-CORE-QUALIFICATION-12
- **ROM:** Generic synthetic CPU fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 24576 cases/368640 instructions/1179648 checks PASS, exit 0, empty stderr. Combined separate 26-suite evidence on unchanged core: 36784519/151389895, not a new combined run.
- **Path:** profiles/HC11_CORE_QUALIFICATION_12.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_12.md
- **Evidence commit:** fe30fa110359ff9534f531e4b5b3d612971a1118
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical bus timing, architectural exceptions, TEST, late arbitration; Native peripheral integration (prior independent blockers); RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-94
- **ROM:** Generic synthetic ordinary CPU instructions and clean SCI; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 64 cases, 2056320 instructions, 192 frame observation intervals, 6171456 assertions PASS. All 32 supported BAUD settings and two ordinary loop phases; shared CPU/SCI clock, host-side character observations, two identical native results, 6/6 verified input blobs
- **Path:** profiles/HC11_SCI_CPU_CLOCK_94.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SCI_CPU_CLOCK_94.md
- **Evidence commit:** 8de478befd1631c796964efbb98fbc632bae59b1
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** CPU MMIO integration and optional SCI modes; Physical sampling, bus timing and device qualification; Full ECU integration

### HC11-CORE-QUALIFICATION-13
- **ROM:** Generic CPU-only synthetic fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs, full pinned 27-suite replay
- **Scope:** 13824 cases/188160 callbacks/349440 checks PASS; complete 27-suite native invocation: 36798343 cases/151739335 checks, 31 pinned inputs, zero failures
- **Path:** profiles/HC11_CORE_QUALIFICATION_13.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_13.md
- **Evidence commit:** 1e020aa920db86de7a523941d6c9a4854fe41454
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical bus timing, architectural exceptions, TEST, late arbitration; Native peripheral integration (prior independent blockers); RAM-OWNERSHIP-49 paused 30/42; 37 ROM bytes unqualified

### HC11-OWNERSHIP-PRIORITY-RECONCILIATION
- **Architecture:** HC11
- **Level:** documentary evidence and source-version reconciliation; no execution
- **Scope:** Preserve 27-suite native evidence; prioritize RAM-OWNERSHIP-49 primary report recovery and classified-record reconciliation. Library search did not recover exact primary table. Both historical manifest pins rechecked and remain mismatched.
- **Path:** RESEARCH_REGISTER.md
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Primary accounting table unavailable in recovered evidence; 30/42 conditional classifications unchanged; Current-core native integration blocked by historical pin mismatch; environment not retested; Physical bus timing and architecture exception gates

### HC11-95
- **ROM:** Generic synthetic ordinary CPU instructions and clean 8N1; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 64 cases, 1143954 instructions, 2288420 assertions PASS; all 32 modeled BAUD settings, two clean payloads, ordinary CPU register accesses through existing SCI bridge, clock-only timer stub, 7/7 verified blobs and two identical outputs. Initial two-cycle test oracle error corrected, core unchanged.
- **Path:** profiles/HC11_SCI_NOMINAL_MMIO_95.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SCI_NOMINAL_MMIO_95.md
- **Evidence commit:** 55d587f30155d5c6401a658c24963c072ced63ce
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Real timer and serial interrupt arbitration; Optional SCI modes, electrical behavior and physical bus timing; Full ECU integration and physical qualification

### RAM-OWNERSHIP-49-EVIDENCE-RECONCILIATION-50
- **Architecture:** HC11
- **Level:** read-only documentary evidence and integration input identity verification
- **Scope:** 11/11 accounting checks, 3/3 source blob identities, current and historical tree filename inventory; primary table not recovered. 58/60 historical pin occurrences matched, one distinct mismatched file (core), no missing inputs. No runtime qualification.
- **Path:** RESEARCH_REGISTER.md
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Primary 42-row evidence unavailable, 30/42 conditional classifications unchanged; Historical core pin mismatch, environment not retested; current-core integration not executed; Architecture and physical qualification gates

### HC11-INTEGRATION-COMPATIBILITY-51
- **Architecture:** HC11
- **Level:** native CLI on exact archived source identities; selected nominal synthetic current-core compatibility
- **Scope:** 4 unchanged historical modules, 111384 checks, 13/13 input identities before and after, all exit 0, empty stderr; no full historical manifest run
- **Path:** profiles/HC11_INTEGRATION_COMPATIBILITY_51.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_INTEGRATION_COMPATIBILITY_51.md
- **Evidence commit:** 2f92d2f9ba8c3f6873365154a06c10b3275356e5
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Full integration manifest migration/qualification and actual physical device integration; Architecture and physical timing gates; RAM-OWNERSHIP-49 30/42; primary accounting table not recovered

### HC11-INTEGRATION-COMPATIBILITY-52
- **Architecture:** HC11
- **Level:** native CLI, exact 36 source identities, complete 20-module historical nominal synthetic suite on current core
- **Scope:** 20/20 PASS; 659367 checks; separate pinned current-core runner and identical per-module stdout; actual historical runner failures confirmed at source identity gate
- **Path:** profiles/HC11_INTEGRATION_COMPATIBILITY_52.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_INTEGRATION_COMPATIBILITY_52.md
- **Evidence commit:** 6722cb0c591f5740ec194e6ace90bc6b76084c3d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Full ECU/physical integration and architectural timing limitations; RAM-OWNERSHIP-49 30/42; primary table unavailable

### HC11-CORE-QUALIFICATION-14
- **Architecture:** HC11
- **Level:** native CLI, exact published test/core blobs, synthetic reset epochs
- **Scope:** 4096 cases/111616 checks/50176 callbacks/12288 modeled resets; two identical PASS outputs. Archive filename inventory and report identities checked, primary table unavailable.
- **Path:** profiles/HC11_CORE_QUALIFICATION_14.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CORE_QUALIFICATION_14.md
- **Evidence commit:** 25f1f5d16b186b6f83d9acb8dabee7a83f926214
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Primary ownership table unavailable; 30/42 conditional; Physical reset/peripheral timing and actual ECU integration; Hardware exception/TEST and late arbitration

### RAM-OWNERSHIP-49-CROSS-REPO-PROVENANCE-20261205
- **Architecture:** HC11
- **Level:** Cross-repository documentary provenance search; no execution
- **Scope:** 8 repositories, 13 branch trees, 12139 entries; indexed/commit/issue searches and targeted historical report reads. Primary table not recovered, 30/42 unchanged.
- **Path:** RESEARCH_REGISTER.md
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Primary row-level documentary evidence unavailable; Existing conditional ownership and physical qualification boundaries

### HC11-96
- **ROM:** Generic synthetic CPU and peripheral model evidence; no new ROM execution
- **Architecture:** HC11
- **Level:** documentary reconciliation of existing native evidence
- **Scope:** Five source group sums match, 62 distinct test module paths and 502007571 recorded assertions on common core; no duplicate paths, zero new runtime assertions. Current-core nominal integration runner already qualified by COMPATIBILITY-52; prior results not double-counted.
- **Path:** profiles/HC11_PERIPHERAL_RECONCILIATION_96.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_PERIPHERAL_RECONCILIATION_96.md
- **Evidence commit:** 89f0ff6f88818fc75f322cf9ee51539b86e550c0
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Full device integration and physical qualification; Hardware exceptions, TEST and physical bus timing; RAM-OWNERSHIP-49: 30/42 conditional, primary row evidence missing; S01/F04 remains open

### HC11-97
- **ROM:** Generic synthetic CPU and peripheral model evidence; no new execution
- **Architecture:** HC11
- **Level:** documentary Git identity audit
- **Scope:** 95/95 distinct paths match at immutable 9dbcc84042dd447a23e4b570a45f477c743e064d: 62 leaf modules, 12 evidence sources, 21 supporting paths. Prior 502007571 recorded assertions not counted again; zero new runtime assertions. Worklist linked without changing stock status.
- **Path:** profiles/HC11_EVIDENCE_IDENTITY_AUDIT_97.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_EVIDENCE_IDENTITY_AUDIT_97.md
- **Evidence commit:** 718780c7f090691ffc2b4d2cd6c490a0b4d3ced3
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Full device and physical qualification; RAM-OWNERSHIP-49 original primary report not recovered; conditional status unchanged; S01/F04 OPEN

### HC11-98
- **ROM:** Offline nominal timer and SCI models; no CPU or ROM execution
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 128 cases / 256 clean TX/RX frame pairs / 6912 assertions PASS; all 32 modeled BAUD settings and four timer option combinations. Identical host time advances yield identical timer statistics/backing arrays with and without SCI. Two identical native outputs; 7 dependencies and published test blob verified. Initial test notification metadata corrected only.
- **Path:** profiles/HC11_NOMINAL_TIMER_SCI_ISOLATION_98.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_TIMER_SCI_ISOLATION_98.md
- **Evidence commit:** 8942c30718e4f5e6b7f3df9381d415b87ccd86a5
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** CPU/timer/SCI integration beyond previously qualified scenarios; Optional SCI modes and physical device qualification; Full ECU integration

### HC11-99
- **ROM:** Generic synthetic nominal CPU/timer/SCI, no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 64 scenarios, 1143954 instructions, 5720282 assertions PASS; all 32 modeled BAUD settings and two wordBus configuration values with actual existing timer model, counter/wrap arithmetic, clean SCI observations. Two identical native outputs, 8/8 source identities verified. Test configuration corrected only.
- **Path:** profiles/HC11_NOMINAL_CPU_TIMER_SCI_99.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_CPU_TIMER_SCI_99.md
- **Evidence commit:** afc0eb90837ce8b98e5fc987fd69f062c241d773
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Full ECU/device integration and physical timing; Optional SCI modes and active timer/SCI IRQ service beyond qualified scope

### HC11-100
- **ROM:** Generic offline model readiness; no new execution
- **Architecture:** HC11
- **Level:** documentary readiness reconciliation
- **Scope:** 64 distinct leaf paths and 507734765 recorded assertions reconciled, zero new runtime assertions. Ordinary generic CPU and nominal peripheral model baseline supported within qualified scope. Historical RAM-OWNERSHIP evidence lane parked after owner archive inventory; no new classifications.
- **Path:** profiles/HC11_SOFTWARE_READINESS_100.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SOFTWARE_READINESS_100.md
- **Evidence commit:** 576a259155cd658f663a827715f96aec63b7eec4
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Remaining requirement-driven device integration and architectural limitations; RAM-OWNERSHIP-49 blocked, parked until new primary evidence; Stock S01/F04 and physical qualification

### HC11-101
- **ROM:** Generic in-memory host fixture; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 162 scenarios, 1296 fixture restarts, 4212 assertions PASS; independently sized scratch/session/durable regions, offset views, four generations and sibling/parent isolation. Two identical native outputs, 2/2 source identities. No previous replay or CPU execution.
- **Path:** profiles/HC11_HOST_SNAPSHOT_REGIONS_101.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_HOST_SNAPSHOT_REGIONS_101.md
- **Evidence commit:** b6168de14573455db29929c7273fd3445fde88b0
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G6 physical persistence and complete device restart remain partial; Full stock and physical integration

### HC11-102
- **ROM:** Generic bounded NOP lifecycle and independent in-memory host regions; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 24 scenarios, 264 ordinary steps, 96 child fixtures, 1296 assertions PASS, two identical outputs. Three heterogeneous region tuples, three epochs, independent clock arithmetic, explicit state policy and ancestor/sibling isolation. All 11 test/dependency identities matched. No previous replay.
- **Path:** profiles/HC11_HOST_LIFECYCLE_REGIONS_102.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_HOST_LIFECYCLE_REGIONS_102.md
- **Evidence commit:** 3993873d0147bc19e0661fa7e2b2fd7fabbf59b0
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G6 complete device restart and physical persistence; Stock and physical qualification

### HC11-103
- **ROM:** Generic offline nominal prescaled timer and SCI; no CPU program or ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 36 cases, 36 clean frame pairs, 420 assertions PASS, four timer divisors, three representative BAUD settings, three partition sizes; independent counter/phase/wrap arithmetic and final partition invariance. Two identical native outputs; 8/8 source identities. Initial test status read corrected only.
- **Path:** profiles/HC11_NOMINAL_PRESCALED_CLOCK_103.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_PRESCALED_CLOCK_103.md
- **Evidence commit:** f7e174917fd1eb7096c12da440075901672df357
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G7 other documented requirements outside nominal model scope; Complete device and physical qualification; S01/F04 remains open

### HC11-104
- **ROM:** Offline nominal model and host fixtures; no ECU ROM
- **Architecture:** HC11
- **Level:** native fixed-input combined replay
- **Scope:** Five previously recorded suites, 5733122 replayed assertions, 5/5 PASS twice in one fixed runner, per-suite original SHA-256 matches, 15/15 dependencies/test files before and after and GitHub at publication; exact runner. Zero new functional coverage. Aggregate remains 67 paths / 507740693 recorded assertions.
- **Path:** profiles/HC11_RECENT_INTEGRATION_REPLAY_104.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_RECENT_INTEGRATION_REPLAY_104.md
- **Evidence commit:** de092e11ddfb4133b80d761cde2b72a494ecb845
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G6/G7 residual requirements outside existing nominal scope; Full stock/physical qualification

### HC11-105
- **ROM:** Generic offline nominal SCI character model; no CPU program or ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 18 cases, 36 RX and 18 TX bytes, 306 assertions PASS in two identical native runs; independent TX/RX enable/disable with staggered clean exchange, 5/5 source identities. No previous replay.
- **Path:** profiles/HC11_SCI_DIRECTION_LIFECYCLE_105.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SCI_DIRECTION_LIFECYCLE_105.md
- **Evidence commit:** 02041ab8a6d761cf44ea66cc7e3bfd39f852f30d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G7 documented capabilities outside qualified nominal subset; Complete device integration and physical qualification; S01/F04 OPEN

### HC11-106
- **ROM:** Generic offline ordinary ADC/SCI models; no ECU ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 12 cases, 24 conversions, 24 clean frame pairs, 384 assertions PASS twice; reference without SCI agrees on settled conversion data, conversion records and timer state. 8/8 source identities, no previous replay.
- **Path:** profiles/HC11_NOMINAL_ADC_SCI_106.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_ADC_SCI_106.md
- **Evidence commit:** 69f29a23ccf5c93994b2e8417e8b02398baac9c2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G7 remaining requirements outside qualified nominal model scope; Independent ADC accuracy and physical qualification; Complete device integration and stock S01/F04

### HC11-107
- **ROM:** Generic offline nominal SCI character model; no CPU or ROM
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 12 cases, 24 idle speed changes, 36 clean RX frames, 312 assertions PASS in two identical native runs. Receiver remains enabled while idle, transmitter disabled; next frame duration and completion boundary, clock continuity and final idle notification. 5/5 source identities.
- **Path:** profiles/HC11_SCI_RX_IDLE_BAUD_107.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SCI_RX_IDLE_BAUD_107.md
- **Evidence commit:** 40ddd0d45800df9b9bc7b0b2d3690645ea4b444b
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G7 requirements beyond qualified nominal model subset; Complete device integration, stock S01/F04 and physical qualification

### HC11-108
- **ROM:** Generic offline settled conversion fixture; no ECU image
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 1024 completed conversions, 5120 assertions PASS twice; all 256 configurable fixture sample values, two ordinary modes, two time partitions. Separately expressed expected value vector, completion, duration and clock verified; 3/3 source identities.
- **Path:** profiles/HC11_NOMINAL_ADC_VALUES_108.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_ADC_VALUES_108.md
- **Evidence commit:** 381419f57e33800a5000daf2c85763870116f3d8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G7 remaining requirements outside qualified ordinary fixture scope; Physical ADC accuracy and complete device/stock integration

### HC11-109
- **ROM:** Generic offline settled conversion fixture; no ECU image
- **Architecture:** HC11
- **Level:** native Node CLI, exact source blobs
- **Scope:** 48 scenarios, 240 completed conversions, 1296 assertions PASS twice; successive ordinary channel selection and group mode, expected settled values, ordered history and elapsed time, 3/3 source identities.
- **Path:** profiles/HC11_NOMINAL_ADC_SEQUENCE_109.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_ADC_SEQUENCE_109.md
- **Evidence commit:** f479d2a9f288ccb488b45e73da8a9719e744afa6
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G7 remaining functional requirements outside qualified fixture scope; Complete device integration and physical qualification

### FCC-stock/S01/NOMINAL-RUNTIME-EXT-20261205
- **ROM:** 5007033 and 5269718; verified stock SHA-256
- **Architecture:** HC11 offline stock execution
- **Level:** executed passive nominal stock observer extension
- **Scope:** 8 completed 32-cycle trajectories at 1000/1200 rpm; 2552 Main entries, 4084 phase events, 8 loop wraps, 16 counter checks, zero observed errors. Prior exploratory 24-cycle and budget-limited 48-cycle runs preserved, not double-counted.
- **Path:** validation/nominal_2026-12-05/stock_runtime_functional/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/stock_runtime_functional/README.md
- **Evidence commit:** 2828f69fa9f35caacdbd2c4d0880ddf24bd282f9
- **Owner:** ECU-Test-Bench
- **Open:** physical timing and sensor compensation; IAC and absolute phase; full S01 and historical RAM evidence

### FCC-stock/S01/NOMINAL-ADC-OBS-20261205
- **ROM:** 5007033 and 5269718; verified stock SHA-256
- **Architecture:** HC11 offline stock execution
- **Level:** executed passive nominal ADC observation
- **Scope:** 12 complete nominal trajectories, 1012 Main entries, 1536 phase events, 12608 completed ADC conversions, zero recorded early reads and 20 interrupted conversions; zero reported phase or emulator errors.
- **Path:** validation/nominal_2026-12-05/stock_adc_observe/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/stock_adc_observe/README.md
- **Evidence commit:** d38d7f9e1eff7fc3c58bda69f15bd9db74d4e18a
- **Owner:** ECU-Test-Bench
- **Open:** classification of interrupted conversions; actual sensor transfer and voltage compensation; physical timing and full S01 qualification

### FCC-stock/S01/ADC-SEQUENCE-RECON-20261205
- **ROM:** 5007033 and 5269718; archived nominal results
- **Architecture:** HC11 modeled ADC
- **Level:** source reconciliation, family datasheet and descriptive reaggregation; no new native execution
- **Scope:** 12608 completed four-result sequences, 50432 modeled result slots, 20 sequence restarts (0.158378% of recorded outcomes), zero recorded early reads. Event definition reconciled; no new confirmed defect or execution count.
- **Path:** validation/nominal_2026-12-05/adc_sequence_reconciliation/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_sequence_reconciliation/README.md
- **Evidence commit:** 5f2f8f78ffe86a74cbaa3ed9fa54d18de86ad3c8
- **Owner:** ECU-Test-Bench
- **Open:** firmware scheduling appropriateness and per-event provenance; physical accuracy and exact silicon; native sensor consumer qualification and S01

### FCC-stock/S01/SENSOR-CATALOG-RECON-20261205
- **ROM:** 5007033 SOHC and 5269718 DOHC reference variants
- **Architecture:** HC11 FCC reference calibration documentation
- **Level:** EN/RU catalogue reconciliation; no new native execution
- **Scope:** 19 selected ordinary compensation table names in five groups; 76 documentary checks, zero disagreements; 11 listed as different, eight not listed, 176 reported changed bytes. No fresh ROM byte comparison or functional qualification.
- **Path:** validation/nominal_2026-12-05/sensor_consumer_catalog/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/sensor_consumer_catalog/README.md
- **Evidence commit:** a951a65358eb1cc795ed3e46fda3e492a4c3cc1a
- **Owner:** ECU-Test-Bench
- **Open:** variant-specific functional compensation evidence; physical sensor transfer characteristics; S01 remains open

### FCC-stock/S01/ADC-CONSUMER-CATALOGUE-20261205
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** HC11 stock documentary catalogue
- **Level:** documentary reconciliation only
- **Scope:** Independent named set of 19 ADC-dependent compensation tables: 13 listed differences, six not listed; separate from prior unspecified 11/19 set. No new runtime or physical checks.
- **Path:** validation/nominal_2026-12-05/adc_consumer_catalogue/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_catalogue/README.md
- **Evidence commit:** 62d01a974344af93e97f6b97571c61822fcea8b8
- **Owner:** ECU-Test-Bench
- **Open:** actual table content verification; variant-specific nominal expected outputs; physical sensor transfer and S01 qualification

### FCC-stock/S01/ADC-CONSUMER-BYTES-20261205
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** HC11 stock static calibration data
- **Level:** static byte-span comparison
- **Scope:** 19 named spans of equal length, 595 bytes per variant, 281 differing bytes; 12 spans differ, seven identical. BARAIS own span equal; adjacent TABLEc690 accounts for 12 additional changed bytes. 18/19 named counts agree with catalogue. No new runtime tests.
- **Path:** validation/nominal_2026-12-05/adc_consumer_bytes/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_bytes/README.md
- **Evidence commit:** 82ddf47798c82b5926ad1284b5965ebb37550336
- **Owner:** ECU-Test-Bench
- **Open:** TABLEc690 semantic ownership; independent nominal numerical reference outputs with verified units and active boundaries; physical sensor transfer; S01 qualification

### FCC-stock/S01/ADC-CONSUMER-REFERENCE-20261205
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** independent mathematical calibration reference
- **Level:** executed ideal interpolation comparison, not native firmware
- **Scope:** 15 one-dimensional tables per variant, 7680 formula comparisons, zero failures; 1457/3840 paired inputs differ, eight curves differ and seven match; BATOFF 256/256; AIRMAP and AIRRPM reduce to a single knot in 5269718. Prior 11/19 selection identified.
- **Path:** validation/nominal_2026-12-05/adc_consumer_reference/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_reference/README.md
- **Evidence commit:** d827ce4e485af0fc9713e55b8b0c113f3d993330
- **Owner:** ECU-Test-Bench
- **Open:** actual fixed-point output and encoded slopes; multidimensional and BASCHG reference; physical transfer and units; TABLEc690 semantic ownership; S01 qualification

### FCC-stock/S01/ADC-CONSUMER-REFERENCE-REMAINING-20261205
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** independent mathematical calibration reference
- **Level:** executed ideal mathematical reference; no native execution
- **Scope:** Six 9x9 maps and two BASCHG curves, 393728 formula comparisons, zero failures. Combined with prior 15-table pass: 19/19 ideal references, 401408 comparisons. No native coverage claim.
- **Path:** validation/nominal_2026-12-05/adc_consumer_reference_remaining/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_reference_remaining/README.md
- **Evidence commit:** e89013dae7d2483daaaff5544a3c67f57f0b2a1e
- **Owner:** ECU-Test-Bench
- **Open:** actual target arithmetic and rounding; consumer composition; TABLEc690 semantic ownership; physical qualification; S01

### HC11-110
- **ROM:** Generic offline synthetic scope; no new production ROM qualification
- **Architecture:** HC11
- **Level:** Owner Windows reported execution; subsequently reproduced by HC11-115
- **Scope:** 12 cases, 716904 instructions, 12 conversions, 3584676 assertions PASS; HC11-115 confirms normalized inputs and owner-host repeatability. Owner-host repeatability PASS under HC11-115; see HC11-121 for exact input and run payloads.
- **Path:** profiles/HC11_NOMINAL_CPU_ADC_SCI_110.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_CPU_ADC_SCI_110.md
- **Evidence commit:** 17ded4d2d0f8d0d3603e616cd3c39a123dad6d4a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent second-host reproduction; Remaining scoped G6/G7 requirements; stock and physical qualification

### HC11-111
- **ROM:** Generic offline synthetic scope; no new production ROM qualification
- **Architecture:** HC11
- **Level:** Documentary identity and arithmetic reconciliation
- **Scope:** 8/8 remote identities and reported counts reconciled; no new execution.
- **Path:** profiles/HC11_NOMINAL_EVIDENCE_RECONCILIATION_111.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_EVIDENCE_RECONCILIATION_111.md
- **Evidence commit:** f825983c6af309f6f0e39fd3a0c5eb2afa1494d9
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G6/G7 residual requirements outside scoped model evidence; Independent execution and physical/stock qualification as applicable

### HC11-112
- **ROM:** Generic offline synthetic scope; no new production ROM qualification
- **Architecture:** HC11
- **Level:** Owner Windows reported execution; subsequently reproduced by HC11-115
- **Scope:** 8 cases, 19296 instructions, 24 conversions, 24 frame pairs, 96616 assertions PASS. Continuous ordinary SCI and successive settled conversions. Owner-host repeatability PASS under HC11-115; see HC11-121 for exact input and run payloads.
- **Path:** profiles/HC11_NOMINAL_CPU_ADC_SEQUENCE_112.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_CPU_ADC_SEQUENCE_112.md
- **Evidence commit:** 9b3ee818da62235565a73cb6d2bd1668d1b6d6e8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent second-host reproduction; Remaining scoped G6/G7 requirements; stock and physical qualification

### HC11-113
- **ROM:** Generic offline synthetic scope; no new production ROM qualification
- **Architecture:** HC11
- **Level:** Owner Windows reported execution; subsequently reproduced by HC11-115
- **Scope:** 16 cases, 12960 instructions, 16 conversions, 39120 assertions PASS. All four startup timer dividers; separate 21304 arithmetic comparisons excluded from runtime count. Owner-host repeatability PASS under HC11-115; see HC11-121 for exact input and run payloads.
- **Path:** profiles/HC11_NOMINAL_CPU_PRESCALED_ADC_SCI_113.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_CPU_PRESCALED_ADC_SCI_113.md
- **Evidence commit:** 4caa568a46a019404b09b08e28a0ac6a4976bc6b
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent second-host reproduction; Remaining scoped G6/G7 requirements; stock and physical qualification

### HC11-114
- **ROM:** Generic offline synthetic scope; no new production ROM qualification
- **Architecture:** HC11
- **Level:** Documentary accounting
- **Scope:** 75 paths / 511468523 assertions reconciled; superseded aggregate updated in HC11-116. No new execution.
- **Path:** profiles/HC11_G7_RESIDUAL_SCOPE_114.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_RESIDUAL_SCOPE_114.md
- **Evidence commit:** e6998ce9156f5b4f2a72acf0ae92ddeccabafc6a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G6/G7 residual requirements outside scoped model evidence; Independent execution and physical/stock qualification as applicable

### HC11-115
- **ROM:** Generic offline synthetic scope; no new production ROM qualification
- **Architecture:** HC11
- **Level:** Owner Windows and independent Linux fixed-input repeatability PASS
- **Scope:** Two rounds, six successful child exits, 10/10 canonical source identities, 3/3 repeated stdout hashes, 7440824 replayed assertions, zero new coverage. Independent Linux replay: 7440824 repeated assertions, 3/3 historical digests match.
- **Path:** profiles/HC11_NOMINAL_REPLAY_115.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_REPLAY_115.md
- **Evidence commit:** fd23de946bc31758a4f7cc9f7aeaa61cd1728968
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G6/G7 residual requirements outside scoped model evidence; Physical/stock qualification as applicable

### HC11-116
- **ROM:** Generic offline synthetic scope; no new production ROM qualification
- **Architecture:** HC11
- **Level:** Owner Windows reported execution, remote input identities
- **Scope:** 4 cases, 634208 instructions, 4 conversions, 1902700 assertions PASS. One ordinary wrap per divisor with nominal ADC/SCI overlap; 8/8 remote identities. Owner-host repeatability PASS under HC11-118; see HC11-121 for exact input and run payloads.
- **Path:** profiles/HC11_NOMINAL_CPU_ROLLOVER_ADC_SCI_116.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_NOMINAL_CPU_ROLLOVER_ADC_SCI_116.md
- **Evidence commit:** 945d20b5ecd046a8f7ca1f7446417f3f21164b66
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent second-host reproduction; Remaining scoped G6/G7 requirements; stock and physical qualification

### HC11-117
- **ROM:** Generic offline synthetic scope; no new production ROM qualification
- **Architecture:** HC11
- **Level:** Documentary acceptance-boundary reconciliation
- **Scope:** G6 in-memory fixture contracts scoped PASS; full reset and physical storage unqualified. G7 directed nominal rollover PASS; independent reproduction and additional documented requirements open. 76 paths / 513371223 recorded assertions; no new runtime execution. Current 2026-12-07 follow-up: selected independent nominal replay and automatic SPI adapter host-callback composition CLOSED scoped. G6/G7 overall PARTIAL; no new historical aggregate count.
- **Path:** profiles/HC11_G6_G7_RECONCILIATION_117.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G6_G7_RECONCILIATION_117.md
- **Evidence commit:** 8d80d5d37d688c35115ff24f18ef5f1d71bc8f22
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Actual full-device reset and retention; Operational MCU SPI register binding and exact device applicability/timing; Optional modes only upon documented ordinary-use requirement; Stock and physical qualification outside nominal scope

### FCC-stock/S01/AIS-C690-20261205
- **ROM:** four FCC code families; 17 fetched calibration declarations; ideal reference 5007033 and 5269718
- **Architecture:** static nominal AIS calibration and mathematical reference
- **Level:** static semantic attribution and ideal mathematical comparison
- **Scope:** TABLEc690 is off-idle base AIS map from transformed vehicle speed and engine RPM; 17 maps in eight exact identity groups; all 5x5 unsigned. 131072 ideal comparisons, zero failures; 48960/65536 paired inputs differ. Static ownership closed, not native execution.
- **Path:** validation/nominal_2026-12-05/ais_table_c690/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/ais_table_c690/README.md
- **Evidence commit:** 561a0f9aebc41303452362a4aad0d695413b7755
- **Owner:** ECU-Test-Bench
- **Open:** actual fixed-point arithmetic; upstream axis composition; physical AIS behavior; S01

### FCC-stock/S01/ADC-CONSUMER-INTEGER-REFERENCE-20261205
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** static nominal point-slope integer arithmetic reference
- **Level:** executed mathematical comparison of documented arithmetic; not native execution
- **Scope:** 16 one-dimensional tables per variant, 69 encoded segments, 8192 paired formula comparisons, zero mismatches; 72 differences versus rounded ideal, maximum deviation 0.624 raw, no deviation above one raw unit.
- **Path:** validation/nominal_2026-12-05/adc_consumer_integer_reference/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_integer_reference/README.md
- **Evidence commit:** a026e46e56c7ff221036b42b62a2532e31aa13d3
- **Owner:** ECU-Test-Bench
- **Open:** multidimensional integer reference; native output qualification; consumer composition; physical qualification; S01

### HC11-118
- **ROM:** Generic offline nominal regression only
- **Architecture:** HC11
- **Level:** Owner Windows and independent Linux fixed-input repeatability PASS
- **Scope:** Two HC11-116 rounds, Node v24.22.1, eight normalized input identities, two exit 0 and empty stderr, matching stdout SHA-256, 3805400 replayed assertions, zero new functional assertions. Independent Linux replay: 3805400 repeated assertions, historical digest match.
- **Path:** profiles/HC11_ROLLOVER_REPLAY_118.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_ROLLOVER_REPLAY_118.md
- **Evidence commit:** 7c0e9dfc1f8f838d8a2bdcc78fe32bed112aa483
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical qualification

### HC11-119
- **ROM:** Generic bounded host fixture, no ECU image
- **Architecture:** HC11
- **Level:** Owner Windows reported execution PASS
- **Scope:** 8 cases, 40 NOP steps, 32 forks, 192 new recorded assertions; 11/11 remote source identities match pulled revision. Local host-specific input hashes and repeatability pending. Owner-host repeatability PASS under HC11-120; see HC11-121 for exact input and run payloads.
- **Path:** profiles/HC11_HOST_BRANCH_POLICY_119.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_HOST_BRANCH_POLICY_119.md
- **Evidence commit:** f1822bb9f371c4a1fbc9d12770e9a603e807ffff
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent second-host reproduction; Remaining scoped G6/G7 requirements; stock and physical qualification

### FCC-stock/S01/ADC-CONSUMER-BILINEAR-INTEGER-20261205
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** mathematical staged bilinear rounding sensitivity
- **Level:** mathematical sensitivity model, not native execution
- **Scope:** Eight map instances across CURV3D, CLDLDP, CLDLDI and TABLEc690; 524288 equivalent-expression comparisons, zero mismatches. 32914 differences under single rounding, 19725 under axis reversal, 37660 vs nearest ideal, 4540 under alternate tie convention. Counts overlap. Max integer delta 1 under reversal/single rounding; max deviation from continuous ideal 1.420761 raw.
- **Path:** validation/nominal_2026-12-05/adc_consumer_bilinear_integer/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_bilinear_integer/README.md
- **Evidence commit:** 69bb7f12011f02b690ba96f7ac5cbfeb9d44ac15
- **Owner:** ECU-Test-Bench
- **Open:** exact native fraction generation and tie rule; native outputs; consumer composition; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-BILINEAR-SOURCE-REFERENCE-20261206
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** source-derived nominal bilinear arithmetic reference
- **Level:** static source-derived mathematical model, not native execution
- **Scope:** Eight maps, 524288 formula comparisons, zero mismatches or out-of-cell-range results; /256 uniform coordinate scaling rather than prior /255 convention changes 38472 values, maximum absolute delta two raw units. Native execution remains unqualified.
- **Path:** validation/nominal_2026-12-05/adc_consumer_bilinear_source_reference/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_bilinear_source_reference/README.md
- **Evidence commit:** 790040f7005b27e7893125aa0b5312cc61531413
- **Owner:** ECU-Test-Bench
- **Open:** independent target trace comparison; consumer composition; physical qualification; S01

### HC11-120
- **ROM:** Generic bounded host fixture; no ECU image
- **Architecture:** HC11
- **Level:** Owner Windows and independent Linux fixed-input repeatability PASS
- **Scope:** Two HC11-119 rounds, Node v24.22.1, eleven normalized input identities, two exit 0 and empty stderr, identical stdout SHA-256, 384 replayed assertions, zero new functional assertions. All eleven remote pins and runner identity confirmed. Independent Linux replay: 384 repeated assertions, historical digest match.
- **Path:** profiles/HC11_HOST_BRANCH_REPLAY_120.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_HOST_BRANCH_REPLAY_120.md
- **Evidence commit:** 59258128c183f2dfd95e2de4c2e80e418e053738
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Full device restart and physical retention

### FCC-stock/S01/ADC-CONSUMER-FACTOR-COMPOSITION-20261206
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** nominal mathematical factor composition
- **Level:** source-derived mathematical reference, no native execution
- **Scope:** Two individual factor chains, 67108864 equivalent-expression comparisons zero mismatches; staged vs single rounding max delta one raw; BARO 15047168/16777216 and charge temp 16496650/16777216 paired inputs differ. MAPHIP/MAPHII axis documentation mismatch identified.
- **Path:** validation/nominal_2026-12-05/adc_consumer_factor_composition/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_factor_composition/README.md
- **Evidence commit:** acbb66c3666a137942895b882a83c9bd2817ccc7
- **Owner:** ECU-Test-Bench
- **Open:** final factor combination; native traces; physical transfer; S01

### FCC-stock/S01/ADC-CONSUMER-COLDLOAD-COORDINATES-20261206
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** nominal mathematical coordinate composition
- **Level:** source-derived mathematical reference, no native execution
- **Scope:** MAPHIP/CLDLDP, MAPHII/CLDLDI and TIMESC/CURV3D: 393216 modeled outputs, 196608 paired variant comparisons. Effective coolant independently supplied. No new independent formula comparisons or native assertions.
- **Path:** validation/nominal_2026-12-05/adc_consumer_coldload_coordinates/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_coldload_coordinates/README.md
- **Evidence commit:** 0f3e8f7b54b9579b9650d87a1aa95535ae01d0cb
- **Owner:** ECU-Test-Bench
- **Open:** heat-soak producer; combined base factor; native trace comparison; physical qualification; S01

### HC11-121
- **ROM:** Generic offline model evidence; no stock ROM qualification
- **Architecture:** HC11
- **Level:** Documentary transcription and accounting
- **Scope:** Five direct counter payloads, three replay payloads, 29 input hash records, ten child results. 5623304 new recorded assertions and 11246608 replayed assertions since HC11-109; no new execution or duplicate increment.
- **Path:** profiles/HC11_OWNER_RUN_EVIDENCE_121.json
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_OWNER_RUN_EVIDENCE_121.json
- **Evidence commit:** f0ff9484c3f3220265a8b6ed895eb034e3cebfc8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent second-host reproduction; G6/G7 remaining requirements; Stock and physical qualification

### HC11-122
- **ROM:** Generic offline model evidence; no stock ROM qualification
- **Architecture:** HC11
- **Level:** Documentary requirements classification
- **Scope:** Nominal matrices complete within tested scope; remaining optional serial modes, reset reference discrepancy, INIT/SPCR and full device/physical requirements separated. Next independently documented ordinary-use requirement.
- **Path:** profiles/HC11_PERIPHERAL_REQUIREMENTS_122.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_PERIPHERAL_REQUIREMENTS_122.md
- **Evidence commit:** 9a7b921a674cfe3ba50d8cc9e0bae53c6fb2e623
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent second-host reproduction; G6/G7 remaining requirements; Stock and physical qualification

### FCC-stock/S01/ADC-CONSUMER-THERMAL-START-REFERENCE-20261206
- **ROM:** 5007033 and 5269718 (B4CC)
- **Architecture:** nominal mathematical thermal and starting calibration reference
- **Level:** static source-derived mathematical reference, no native execution
- **Scope:** Identical heat-soak transfer in both variants, 131072 formula comparisons; bounded warmup base-factor simplification 26018 comparisons, zero mismatches. Four additional starting curves evaluated, 2048 modeled reference values. STRLMT differs 105 vs 106 raw; STFLID/STFLOI match within variant. No new native assertions.
- **Path:** validation/nominal_2026-12-05/adc_consumer_thermal_start_reference/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-05/adc_consumer_thermal_start_reference/README.md
- **Evidence commit:** 30723031ba13b61553cb3804fd5130364592fb7c
- **Owner:** ECU-Test-Bench
- **Open:** producer timing and physical heat soak; full running and starting factor composition; independent native comparison; physical qualification; S01

### HC11-123
- **ROM:** Generic model and documentary application evidence; no new stock execution
- **Architecture:** HC11
- **Level:** Documentary cross-repository reconciliation
- **Scope:** Nine branch snapshots and selected reports. Existing reset and host qualification reused. Ordinary SPI relevance documented; generic standalone SPI conformance not located. CPU16 QSPI evidence separate. Zero new assertions.
- **Path:** profiles/HC11_SPI_RESET_SCOPE_123.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SPI_RESET_SCOPE_123.md
- **Evidence commit:** c35f3ae6053aeadab533b5c788006cacc0f01312
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent documented generic SPI reference contract; Full device reset and physical retention; G6/G7 and stock/physical qualification

### FCC-stock/S01/ADC-CONSUMER-JOINT-FACTORS-20261206
- **ROM:** 5007033 and 5269718 (B4CC); four-family static inventory
- **Architecture:** shared-coordinate nominal mathematical compensation reference
- **Level:** static source and compressed mathematical comparisons; no native execution
- **Scope:** Shared MAP/RPM factor groups 1276 and 64; joint modeled ranges 269–378 and 278–370 raw, independent max overestimates 5007033 by 28 raw. 1510895 arithmetic and bound comparisons zero mismatches. Four-family direct starting table reference inventory and distinct thermal base publication reconciled.
- **Path:** validation/nominal_2026-12-06/adc_consumer_joint_factors/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/adc_consumer_joint_factors/README.md
- **Evidence commit:** da2d7e8bebc242746d91b96c4079660c45f8b9ba
- **Owner:** ECU-Test-Bench
- **Open:** subsequent correction composition; complete start and run reference; native target comparison; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-REFERENCE-SUITE-20261206
- **ROM:** 5007033 and 5269718; 17 AIS map inventory
- **Architecture:** offline reproducible nominal mathematical reference regression
- **Level:** persisted scripts and executed in-session mathematical replay; Node CLI wrapper unexecuted
- **Scope:** Three Node scripts, pinned fixtures, JSON results, full/quick entry point. Core 69307478 assertions, historical 45 summary assertions, 524288 ideal map and 8192 ideal curve comparisons; all matched. Existing evidence replays, zero new native coverage. Current FCC calibration blobs match source pin. Related SBEC3/ReCore/DinoFuel/wiki references reviewed; CPU16 evidence not transferred. Evidence integrity supplement: 69e2a0555c77af91349e7c114b89d8a9e92f67b1; instructions d3adc96e03a1420b4c3d8b2463538e4ffda425d5. 15/15 metadata and registry conditions PASS; 5/5 negative metadata cases rejected. No new mathematical/native/physical coverage; standalone Node wrapper/local byte hash not executed.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** a0102e674fdf681b0662fbc7aec584b0ba02263e
- **Owner:** ECU-Test-Bench
- **Open:** independent Node CLI replay; remaining per-table historical metrics; full start/run composition; native target comparison; physical qualification; S01

### HC11-124
- **ROM:** Generic offline model inventory; no new stock execution
- **Architecture:** HC11
- **Level:** Documentary missing-only inventory
- **Scope:** Reuse previously qualified CPU RESET, SCI and nominal timer/ADC composition. Existing SPI/Link application documentation and separate physical backlog retained. 56 completed ADC sequence records / 224 result slots in owner direct results; no increment to coverage. Existing parallel ADC mathematical evidence not counted.
- **Path:** profiles/HC11_REMAINING_PERIPHERAL_INVENTORY_124.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_REMAINING_PERIPHERAL_INVENTORY_124.md
- **Evidence commit:** 7cf4fe8da4b44bba9b24b492164da7fce30bf83a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Establish independently documented HC11 continuous-scan requirement and check existing qualification; Full device integration and physical evidence

### FCC-stock/S01/ADC-CONSUMER-REPORT-VERIFY-20261206
- **ROM:** 5007033 and 5269718; 17 AIS map inventory
- **Architecture:** offline mathematical report integrity
- **Level:** GitHub blob readback and in-session synthetic report validation; no independent Node process
- **Scope:** 3/3 runner blob identities matched session manifest; 2 positive and 10 rejected negative controls. Full core 69307478, derived quick core 2198613, historical counters 45/524288/8192 kept separate; zero new mathematical or native coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/verify_report.cjs
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/verify_report.cjs
- **Evidence commit:** 8966206a6dd0639476928c06c173d99f25668c2a
- **Owner:** ECU-Test-Bench
- **Open:** independent full/quick Node CLI replay and verifier execution; remaining per-table historical metrics; full start/run composition; native target comparison; physical qualification; S01

### HC11-125
- **ROM:** Family-level ADC reference; no new stock execution
- **Architecture:** HC11
- **Level:** Documentary reference and requirement scope
- **Scope:** HC11E datasheet sections 3.7–3.9 establish continuous scan family behavior. Finite sequence evidence and separate CPU16 B04 retained. No new execution or assertion counts; ordinary FCC continuous scan need not established by targeted indexed search.
- **Path:** profiles/HC11_CONTINUOUS_ADC_SCOPE_125.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_CONTINUOUS_ADC_SCOPE_125.md
- **Evidence commit:** 0b87f3b570d5e1bb4535066d84499ea5607336f7
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Confirm project-specific continuous scan requirement and existing integrated model coverage before new tests; Exact silicon and physical qualification

### FCC-stock/S01/ADC-CONSUMER-OWNER-REPLAY-20261206
- **ROM:** 5007033 and 5269718; 17 AIS map inventory
- **Architecture:** offline nominal mathematical replay
- **Level:** owner-reported local full Node CLI output, transcribed JSON; manifest reconciliation
- **Scope:** 69307478 core assertions; 45 historical summary assertions; 524288 ideal map and 8192 ideal curve comparisons; 24/24 field groups match. Full owner replay reported PASS, local script identity pending. Zero new mathematical/native coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-owner-full.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-owner-full.json
- **Evidence commit:** 409a2f23cba10c3d9fff24fc5faff8ff7a1f737a
- **Owner:** ECU-Test-Bench
- **Open:** local report verifier and script identity; quick CLI replay; remaining per-table historical metrics; full start/run composition; native HC11; physical qualification; S01

### HC11-126
- **ROM:** Family reference; no stock execution
- **Architecture:** HC11
- **Level:** Documentary reference reconciliation
- **Scope:** Continuous ADC optional deferred; new owner ADC mathematical replay reused without increment. BAUD reset summary conflicts with detailed register definition; separate programming guide corroborates SCR retention. Reference-level preference only, both existing fixture alternatives retained.
- **Path:** profiles/HC11_RESIDUAL_REFERENCE_126.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_RESIDUAL_REFERENCE_126.md
- **Evidence commit:** 00cf4c7a99caeb3f420b5e92b7e2f522601a5b37
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact device BAUD reset behavior; Independent second-host reproduction; Full device and physical qualification

### FCC-stock/S01/ADC-CONSUMER-OWNER-VERIFY-20261206
- **ROM:** 5007033 and 5269718; 17 AIS map inventory
- **Architecture:** offline nominal mathematical replay verification
- **Level:** owner-reported local console output, transcribed; manifest reconciliation
- **Scope:** Owner-host full replay and report verification PASS; 3/3 runner file identity checks, 28/28 report checks, exit 0. Core 69307478, historical counters 45/524288/8192. Zero new mathematical/native coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-owner-verification.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-owner-verification.json
- **Evidence commit:** 9050b24fb52a343880a2050ca4d9ba85ddcb0108
- **Owner:** ECU-Test-Bench
- **Open:** quick CLI replay; remaining per-table historical metrics; full start/run composition; native HC11; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-RESIDUAL-METRICS-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal historical mathematical reference
- **Level:** in-session executed mathematical function bodies; additive Node scripts
- **Scope:** 156/156 summary assertions PASS; 19 named spans, 16 primary plus six additional historical curve metrics, weighted rounding sensitivity 70753 distinct output triples representing 67108864 historical coordinate triples. Original runner identities unchanged. No increment to historical coverage; signed rounding histogram additional descriptive evidence.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-residual-session.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-residual-session.json
- **Evidence commit:** 40d15ef11d0cd66a272e03999826aeda6ca041ca
- **Owner:** ECU-Test-Bench
- **Open:** standalone residual CLI; unidentified original 11/19 catalogue selection; remaining full start/run composition; native HC11; physical qualification; S01

### HC11-127
- **ROM:** Existing synthetic replay metadata only
- **Architecture:** HC11
- **Level:** Independent metadata verification and subsequent native model replay PASS
- **Scope:** 18/18 unique remote input/runner identities; 5/5 paired recorded outcomes; native Linux Node v22.16.0 reproduced 5/5 recorded stdout digests from compact JSON plus LF. No new model execution or coverage. Subsequent independent native combined replay completed; see HC11-151.
- **Path:** profiles/HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md
- **Evidence commit:** 9b19843dffd544e952b993b338dc6716c1c67159
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Full device and physical qualification

### FCC-stock/S01/ADC-CONSUMER-THERMAL-COMPOSITION-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal composed reference arithmetic
- **Level:** executed in-session new joint mathematical model; additive Node script
- **Scope:** 33554432 new composed model outputs; 419118 weighted groups; 1542/1542 aggregate assertions PASS comparing direct and grouped enumeration. Shared lookup model; no independent target oracle. Historical 11/19 selection recovered from existing sensor_consumer_catalog/summary.json, no repeat. New counts separate from prior 70366097; zero new native coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-thermal-composition.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-thermal-composition.json
- **Evidence commit:** a19cb0ad64581c4fb685cbc0f5d0875f90ea6b51
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI; full start/run composition; native HC11; physical qualification; S01

### HC11-128
- **ROM:** Stock evidence reconciliation; no new ECU execution
- **Architecture:** HC11
- **Level:** Documentary G8 evidence reconciliation
- **Scope:** F01 17/17 manifest matches and 3/3 direct original comparisons; archival pending. F02–F04 ordinary stock qualification OPEN. Parallel thermal composition 33554432 modeled outputs, 1542 aggregate assertions, zero native coverage; saved histogram and partition counts reconciled without new model execution. HC11-145 reference-only reconciliation: both individual ADC convergence full-dependency CLI gates CLOSED, 12774722 reproduced assertions, zero new unique coverage. Generic HC11 independent replay and full stock qualification remain open. HC11-146 reference-only reuse of existing temperature crosswalk, geometry and nominal rounding sensitivity; no recount. Remaining applicability, runtime processing and full FCC consumer composition retain existing owners; G8/F02/S01 OPEN. HC11-147 reference-only reuse of HC11-136/137, B04 nominal voltage display roundtrip and analog source inventory. Exact FCC VBAT scale and live pressure correspondence OPEN; no dedicated Rev A external BARO channel. Zero new execution or coverage. HC11-148 reference-only RPM/VSS nominal evidence reuse: MAIN-65 and TCC-13–16; B04 unit vocabulary. TCC-16 original identity/four-table gap closed, not live measurement equivalence. Zero new execution or unique coverage. HC11-149 reference-only reuse of B04 IAC/AIS and baseline output-role evidence. Nominal vocabulary distinguished from common output scaling and runtime equivalence, which remain OPEN. Zero new execution or unique coverage. HC11-150 documentary reconciliation complete within recorded scope; unchanged inventories not to be repeated. F02–F04 and generic independent replay remain OPEN; G6/G7 PARTIAL, G9 DEFERRED. Zero new execution or unique coverage.
- **Path:** profiles/HC11_STOCK_G8_COVERAGE_128.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_STOCK_G8_COVERAGE_128.md
- **Evidence commit:** 7fc4deccc8e7b3b6108d2eb5611a49f717a9d70e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** F02 ordinary family-specific qualification; F03 complete ordinary heating/cooling cycles; F04 complete ordinary system composition; F01 binary archival; Independent second-host replay and physical qualification

### FCC-stock/S01/ADC-CONSUMER-JOINT-WARMUP-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal conditional joint table arithmetic
- **Level:** new in-session executed weighted mathematical enumeration; additive Node module
- **Scope:** 5664/5664 aggregate mass/extrema/first-moment checks PASS; 2197598 evaluated weighted groups representing 17179869184 abstract raw tuples across two variants and idle/off-idle modes. Conditioned on common raw coolant; independent marginal bounds coincide, not proof of independence. Shared lookup model, zero new native coverage; counters separate from historical comparison count.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-joint-warmup.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-joint-warmup.json
- **Evidence commit:** 6ef9bc58f8a993b88eabeb41182fc3c9dc9acf0a
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI; full starting/running composition; native HC11; physical qualification; S01

### HC11-129
- **ROM:** Four stock code families; documentary reconciliation
- **Architecture:** HC11
- **Level:** Documentary F02 family coverage
- **Scope:** 17 images, 59 within-family pairs and 27022 historical annotated field comparisons; three selected cross-family comparisons total 1364 eligible fields. Reuse boundaries corroborated by FCC code-base/build documentation. No new functional or native coverage.
- **Path:** profiles/HC11_STOCK_F02_FAMILY_COVERAGE_129.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_STOCK_F02_FAMILY_COVERAGE_129.md
- **Evidence commit:** 9f5a5cb45c5407b3a01a76a8f03d46fdb8f7acd3
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** F02 ordinary family-specific functional qualification; Variant-specific calibration evidence; B4C2 identification and archival provenance; Independent replay and physical qualification

### HC11-130
- **ROM:** Four stock code families; documentary feature review
- **Architecture:** HC11
- **Level:** Ordinary feature evidence reconciliation
- **Scope:** Nine documented functional distinctions across four code bases. Existing C4 O2 response and reset source evidence retained with scope limits. Targeted search does not establish full ordinary functional coverage. Zero new executions or functional assertions.
- **Path:** profiles/HC11_STOCK_F02_FUNCTIONAL_REQUIREMENTS_130.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_STOCK_F02_FUNCTIONAL_REQUIREMENTS_130.md
- **Evidence commit:** a596f21b6db293e669333147f23cd2109b7ef615
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent ordinary sensor and measurement reference qualification; Family-specific emissions function qualification; Full device and physical qualification

### HC11-131
- **ROM:** Four-family documented O2 diagnostic reference; no stock execution
- **Architecture:** HC11
- **Level:** Offline mathematical representation consistency
- **Scope:** 256/256 equivalent-expression comparisons PASS; 254 different raw/scaled codes, max diagnostic representation difference 950 mV, max unsaturated rounding deviation 2.44140625 mV. Existing enhanced handler evidence reused. Zero new model or native coverage.
- **Path:** profiles/HC11_STOCK_F02_O2_REFERENCE_131.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_STOCK_F02_O2_REFERENCE_131.md
- **Evidence commit:** 11a9dcdf5e75ac16e47e07da32e495a9a1fab91e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Native stock family comparison; Independent analog transfer and measurement qualification; F02/G8

### FCC-stock/S01/ADC-CONSUMER-WARMUP-DEPENDENCE-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal statistical reference
- **Level:** new in-session statistical comparison; reused saved joint histogram
- **Scope:** 1590/1590 statistical assertions PASS; 49965 new convolution groups. Positive covariance in all four rows, correlation 0.2420–0.3056; independence approximation underestimates model SD 10.2–12.0%, TV 0.1086–0.1250. No physical probability claim. Historical arithmetic count and previous joint coverage unchanged; no new native coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-warmup-dependence.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-warmup-dependence.json
- **Evidence commit:** 333580d512af5ca0e85f3da776c16bfce6702e2f
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI; full starting/running composition; native HC11; physical qualification; S01

### HC11-132
- **ROM:** All 11 B559 calibration source variants
- **Architecture:** HC11
- **Level:** Pinned source calibration inventory and conditional timebase arithmetic
- **Scope:** 33/33 documentary field observations across 11 variants agree with published summary; two parameter groups 10+1. No new functional or runtime coverage.
- **Path:** profiles/HC11_STOCK_F02_PURGE_REFERENCE_132.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_STOCK_F02_PURGE_REFERENCE_132.md
- **Evidence commit:** 2a4c07859ba9121edaba4f8ee0f3c79d018e1325
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Native qualification of ordinary stock behavior; Physical temperature and timebase qualification; F02/G8

### FCC-stock/S01/ADC-CONSUMER-STARTING-TEMPERATURE-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal calibration coordinate composition
- **Level:** new in-session mathematical reference; four source families reconciled
- **Scope:** 3092/3092 aggregate assertions PASS, 262144 new composed outputs, 12288 weighted groups. Four pinned source families agree on effective vs original coolant attribution. STFTMP coordinate substitution changes 31970/65536 pairs per variant; STFTM2 constant in two fixtures. No full starting pulse, physical or native coverage; counts separate from historical comparison count.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-starting-temperature.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-starting-temperature.json
- **Evidence commit:** d84afc873649aff1b50d9cdfc6f41e71d215856a
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI; remaining starting/running composition; native HC11; physical qualification; S01

### HC11-133
- **ROM:** All 11 B559 calibration source variants
- **Architecture:** HC11
- **Level:** Pinned source calibration inventory
- **Scope:** 22/22 documentary field observations agree with summary, two groups 10+1 matching HC11-132, 11 source identities unchanged. No new functional or runtime coverage.
- **Path:** profiles/HC11_STOCK_F02_EGR_REFERENCE_133.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_STOCK_F02_EGR_REFERENCE_133.md
- **Evidence commit:** bcf160766300e96a28a5a4680755c732f2e5dd6e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Native ordinary stock qualification; Physical temperature and emissions qualification; F02/G8

### FCC-stock/S01/ADC-CONSUMER-STARTING-COEFFICIENTS-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal calibration coefficient arithmetic
- **Level:** new in-session mathematical comparison; pinned source and fixtures
- **Scope:** 285322/285322 PASS: 262144 direct expression comparisons, 23178 aggregate assertions; 259284 weighted groups represent 33554432 abstract joint tuples. Exact factorization in both selected fixtures because STFTM2 constant; no general independence, actual pulse-width or native coverage. Historical count separate.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-starting-coefficients.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-starting-coefficients.json
- **Evidence commit:** 82683d394b0c43ffea16612b6ec7fea0f8ba4e86
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI; remaining starting/running composition; native HC11; physical qualification; S01

### HC11-134
- **ROM:** Prior FCC C3/C4 and four stock families documentary review
- **Architecture:** HC11
- **Level:** Prior evidence reuse and catalogue scope reconciliation
- **Scope:** Four previous FCC studies reused, including 448 historical scenarios and 1184 checks. All-17 broad calibration comparison already covered. Generated group has 14 rows, 13 cylinder trim names and one fan-temperature name. No new model or native coverage.
- **Path:** profiles/HC11_STOCK_F02_CYLINDER_TRIM_REUSE_134.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_STOCK_F02_CYLINDER_TRIM_REUSE_134.md
- **Evidence commit:** 8efbe3e4c54ba248085161d34eca450293d2c85c
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Complete ordinary stock cross-family cylinder correction qualification not established; Catalogue classification clarification; F02/G8

### FCC-stock/S01/ADC-CONSUMER-START-RUN-SELECTION-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal single-step selection arithmetic
- **Level:** new in-session arithmetic comparison; four pinned source families
- **Scope:** 895112/895112 assertions PASS, 393216 high-byte pairs, 54324 selected low-byte controls. Four source families agree on high-byte selection, not full-word maximum at equality. SFDCAY historical curves reused to select nominal factors; full lifecycle and pressure-factor republication not modeled. Historical count unchanged, no new native/physical coverage. Bilingual FCC documentation corrected to match this existing evidence; no new unique model/native coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-start-run-selection.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-start-run-selection.json
- **Evidence commit:** c6c72473a5b01928a7b0938ca6e8010ded3a78db
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI; full start-to-run lifecycle; remaining starting/running composition; native HC11; physical qualification; S01

### HC11-135
- **ROM:** Four stock families, documentary reconciliation
- **Architecture:** HC11
- **Level:** Residual evidence disposition
- **Scope:** All nine HC11-130 domains reconciled with available scoped O2, heater, Link, ADC and calibration evidence. No repeated test matrix or new model/native coverage.
- **Path:** profiles/HC11_STOCK_F02_RESIDUAL_RECONCILIATION_135.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_STOCK_F02_RESIDUAL_RECONCILIATION_135.md
- **Evidence commit:** 78a06dc9d408bd60a5b66fd6251b2b5bd308305f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Full ordinary stock cross-family qualification; Missing-only nominal sensor reference evidence; Physical qualification; F02/G8

### HC11-136
- **ROM:** Nominal sensor representation reference
- **Architecture:** HC11 / CPU16 documentary units
- **Level:** Nominal unit reconciliation
- **Scope:** CAL-UNITS-15 prior rounded pressure comparisons reused; 256 abstract coordinates evaluated for continuous nominal scale difference, maximum 0.4348679469 kPa. Common temperature convention retained. Zero new model/native coverage.
- **Path:** profiles/HC11_SENSOR_UNIT_RECONCILIATION_136.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_SENSOR_UNIT_RECONCILIATION_136.md
- **Evidence commit:** 96bdf328a75083ab1f28b2e7dd23977ad8bfa150
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Live MAP variable equivalence; VBAT/TPS unit provenance; Physical sensor transfer; F02/G8

### HC11-137
- **ROM:** Nominal VBAT unit reference
- **Architecture:** HC11 / CPU16 documentary units
- **Level:** Documentary and arithmetic unit reconciliation
- **Scope:** SBEC3/ReCore nominal volt16 and volt51 definitions agree; steps 61.7665 and 19.6078 mV/count, endpoints 15.75046 and 5 V. FCC absolute scale not independently established. Prior VBAT estimator and ADC evidence reused; zero new model/native coverage.
- **Path:** profiles/HC11_VBAT_UNIT_RECONCILIATION_137.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_VBAT_UNIT_RECONCILIATION_137.md
- **Evidence commit:** bc449b0737428ead7b610872539fb21599eea954
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** FCC absolute VBAT scale and variant provenance; Physical voltage transfer; F02/G8

### FCC-stock/S01/ADC-CONSUMER-OWNER-NEW-CLI-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal independent mathematical CLI replay
- **Level:** owner-uploaded report and owner-reported exit code, reconciled with six pinned reference reports
- **Scope:** Node v24.22.1, six modules PASS, 13/13 runner-reported input identities, 1192322 assertions, 45470 compared report fields, process exit 0. Six reference reports independently checked for expected assertion and leaf counts. Zero new mathematical/native coverage. Bootstrap hash not in report.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-owner-new-cli.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-owner-new-cli.json
- **Evidence commit:** 174b81b08a64fd9853e7317441db0daf1b720bcc
- **Owner:** ECU-Test-Bench
- **Open:** full start-to-run lifecycle; remaining starting/running composition; native HC11; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-FIXED-INPUT-CONVERGENCE-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal fixed-input scalar convergence
- **Level:** new in-session mathematical reference; direct and dynamic-programming checks
- **Scope:** 12712986/12712986 assertions PASS, 12697344 scalar comparisons, 198 distinct coefficient pairs, 77856768 derived DP states, 11880 direct trajectory controls. Fixed supplied inputs only; strict descent and direct/dynamic count agreement. No elapsed time, actuator, native or physical claim. Historical coverage separate; six-module owner replay not repeated.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-fixed-input-convergence.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-fixed-input-convergence.json
- **Evidence commit:** c13f2d24365ab199e4c5087d316d28c75c4b1a19
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI; changing-input start/run lifecycle; remaining starting/running composition; native HC11; physical qualification; S01

### FCC-F02-TPS-DIAGNOSTIC-REPRESENTATION-20261206
- **ROM:** B559/B4F3/B4C2/B4CC selected source entries
- **Architecture:** HC11 documentary diagnostic representation
- **Level:** Selected direct source comparison
- **Scope:** Four FCC family selected TPS diagnostic transfers agree. Distinguish PID 11 display percent from measured voltage, learned opening and mechanical angle. HC11-137 and TCC-18/19 reused; zero new native/model coverage.
- **Path:** profiles/FCC_STOCK_TPS_DIAGNOSTIC_REPRESENTATION_2026-12-06.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_TPS_DIAGNOSTIC_REPRESENTATION_2026-12-06.md
- **Evidence commit:** 3ecaae4e611526838d4a16099d2088c41af73704
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical TPS transfer; SBEC3/ReCore diagnostic representation; FCC absolute VBAT transfer; F02/S01

### FCC-stock/S01/ADC-CONSUMER-VARIABLE-INPUT-REFERENCE-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline bounded varying-input scalar reference
- **Level:** new in-session selected mathematical sequences; fixed-input bounds reused
- **Scope:** 61736/61736 assertions PASS; 7680 new selected scenarios, 6195 retained steps, 7680 terminal observations; all within published fixed envelope. Monotone scalar bound assumes maintained reference floor and no external state replacement/reactivation. No exhaustive physical trajectory, elapsed time, actuator or native claim. Prior fixed sweep not repeated.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/results-variable-input-reference.json
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/results-variable-input-reference.json
- **Evidence commit:** ed03fc0f38b7c280c8783a5bfd814baa855f3b0b
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI; complete start/run lifecycle and external producer integration; remaining starting/running composition; native HC11; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-REFERENCE-REPORT-CONSISTENCY-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal documentary report consistency
- **Level:** documentary and arithmetic cross-report consistency only
- **Scope:** 484/484 previously reported connector consistency checks PASS (67 + 417 distinct check groups). Six envelopes reconstructed from 198 reported pairs; all 12 varying-input groups agree. 7680 scenarios, 6195 retained and 7680 terminal observations, 13875 abstract calls reconciled. Both source evidence blob identities match. Owner replay covers selection only, not the two subsequent convergence modules. Zero new model execution, native or physical coverage; no increment of historical mathematical counts.
- **Path:** RESEARCH_REGISTER.md
- **Evidence commit:** a96247ef3438a1f41021acea8047811c8827d3e1
- **Owner:** ECU-Test-Bench
- **Open:** standalone Node CLI of fixed and variable modules; complete start/run lifecycle and external producer integration; native HC11; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-START-RUN-COMPOSITION-BOUNDARY-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal evidence boundary
- **Level:** documentary scope and runner identity reconciliation
- **Scope:** 3/3 runner identities match report script blobs; selected fixture and evidence identities agree. Existing six-module owner replay includes selection but not convergence modules. Abstract scalar pressure-stage evidence reused; full system integration not established. Prior 484 consistency checks and historical mathematical counts unchanged; no new model, native or physical execution.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 82b4889b265d2ebf442e5ada54261863b21e54eb
- **Owner:** ECU-Test-Bench
- **Open:** independent standalone CLI of fixed and varying modules; system-level composition and applicability of model assumptions; native HC11; physical qualification; S01

### HC11-TPS-EVIDENCE-138-142-20261206
- **ROM:** Selected FCC families and SBEC3/ReCore documentary references
- **Architecture:** HC11 / CPU16 documentary reconciliation
- **Level:** Documentary reconciliation; historical scoped observations, no new execution
- **Scope:** HC11-138–142 consolidated. Reuses TCC-18/19, MAIN-43, HC11-137 and existing FCC/SBEC3/ReCore TPS diagnostic reports without duplicate counts. External observation, ECU acquisition, filtering and physical timing distinguished. HC11-142 OPEN; F02/G8 OPEN, G6/G7 PARTIAL, G9 DEFERRED. Zero new native/model coverage. Reference-only follow-up reuses TCC-20, nominal external ADC cadence and B04/S02 metadata composition; no measured ECU cadence or additional unique coverage. HC11-143 reference-only retention ownership reconciliation: generic retention is not learned-TPS persistence; Stock SBEC3 lifecycle owned by TCC-20. Dedicated recovery PARTIAL; no new execution. HC11-144 final documentary scope reuses TCC-21 four-family FCC static evidence and TCC-20/F02 owner evidence. Overall TPS PARTIAL; unchanged documentary comparisons should not be repeated. Zero new execution or coverage.
- **Path:** profiles/HC11_TPS_EVIDENCE_RECONCILIATION_138_142.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_TPS_EVIDENCE_RECONCILIATION_138_142.md
- **Evidence commit:** c7683a11f8e85f4f3a05c42e335ab5d8293bbe70
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent TPS measurement cadence evidence; Learned-position lifecycle and persistence; Physical transfer and FCC absolute VBAT scale

### FCC-stock/S01/ADC-CONSUMER-CONVERGENCE-PROJECTED-CLI-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal scalar independent CLI
- **Level:** independent Node process execution of exact runner files with projected dependencies
- **Scope:** Node v22.16.0, 2/2 exact runner Git blob identities, 2/2 processes exit 0, 12774722 reproduced assertions (12712986 fixed, 61736 varying), 7680 varying scenarios. Both compact report lengths and FNV-1a 64 fingerprints agree with remote published reports. Full original dependency package not locally hash verified; projected inputs and regenerated fixed output used due to DNS failure. Zero new unique model/native/physical coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 93d7bc038890999d53b4f90df7e34a48d96c6599
- **Owner:** ECU-Test-Bench
- **Open:** original complete dependency package CLI replay; system-level composition and assumption applicability; native HC11; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-VARIABLE-FULL-DEPENDENCY-CLI-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal scalar full-dependency CLI replay
- **Level:** independent Node CLI with byte-identical complete JSON dependencies
- **Scope:** 61736/61736 reproduced assertions, 7680 scenarios, 6195 retained, 7680 terminal; 4/4 Git blob matches (runner, two full dependencies, reconstructed output report). Node v22.16.0 exit 0. Varying CLI closed; previous fixed output identity verified but full original run.cjs replay remains open. Zero new unique mathematical/native/physical coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 4c4f17e28de7a5551e09e3f7f944d0f388d5f979
- **Owner:** ECU-Test-Bench
- **Open:** original fixed run.cjs dependency CLI replay; full system composition; native HC11; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-FIXED-FULL-DEPENDENCY-CLI-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal scalar full-dependency CLI replay
- **Level:** independent Node CLI with exact original dependency and runner
- **Scope:** 12712986/12712986 reproduced assertions, 12697344 scalar cases, 198 coefficient pairs, 11880 trajectory controls. Node v22.16.0 exit 0; original runner and run.cjs identities confirmed; complete report deep equality and Git blob match. Both convergence module full-dependency CLI gates CLOSED. Zero new unique mathematical/native/physical coverage.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 32522dfb048379d0533761b8c96ded9135d8ed2e
- **Owner:** ECU-Test-Bench
- **Open:** full system composition; native HC11; physical qualification; S01

### FCC-stock/S01/ADC-CONSUMER-REFERENCE-FLOOR-BOUNDARY-20261206
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal derived interval bound
- **Level:** derived conservative reference-floor envelope from published anchors
- **Scope:** All 256 abstract maintained floor levels covered by six conservative intervals. Both variants share anchor maxima; 198 and 33 eligible existing coefficient pairs respectively (shared subset). 12/12 summary checks include reused checks; zero new unique model/native/physical execution. Coarse zero-floor bound 89 abstract calls per uninterrupted model episode; system applicability and other assumptions remain open.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 2d9b68996b378500f7f30bb82b99e5b891e3c845
- **Owner:** ECU-Test-Bench
- **Open:** system-level composition and assumption applicability; native HC11; physical qualification; S01

### HC11-151
- **Architecture:** HC11
- **Level:** Historical provenance and independent native combined nominal replay PASS
- **Scope:** Historical revision manifest availability: 32 declared path/blob identity occurrences checked against three original remote revisions; zero missing paths and zero differing identities. 29 input occurrences and three runner occurrences, 18 unique paths; metadata only. No new execution or historical count increment. Independent local replay remains OPEN; G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Combined source-content follow-up: 21/21 independently recomputed Git blob SHA-1 matches, 97214 source bytes, discovered relative imports within selected set. Native integrated replay remains OPEN; no new functional coverage. Subsequent native Linux combined nominal replay CLOSED scoped: owner-supplied archive 21/21 exact file identities before and after, 21 syntax checks, 12 child invocations exit zero, no stderr, 6/6 paired and expected output digests match, 13367824 repeated checks, zero new functional assertions. Device-specific and physical qualification remain separate.
- **Path:** profiles/HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md
- **Evidence commit:** f75692ae5ba1bc7dd3c2c0c53ebee9829ce7d91b
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Device-specific semantics and physical qualification outside replay scope

### HC11-OWNER-REPLAY-20261207
- **Architecture:** HC11
- **Level:** Owner native replay; supplied archive verification
- **Scope:** Fresh owner Windows Node v24.22.1 replay, all three runners PASS, ten child executions across two rounds, 11246608 repeated assertions, five historical child result objects and 29 input hash records matched. Three outer stdout SHA-256 verified against supplied report. Zero new functional coverage; historical 77 leaf paths / 513371415 assertions unchanged. Independent second-host execution OPEN; G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_OWNER_REPLAY_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_OWNER_REPLAY_20261207.md
- **Evidence commit:** c22992fdfbcebb36ef045a895d77347ca197b4af
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent second-host replay; Physical qualification

### HC11-WSL-REPLAY-20261207
- **Architecture:** HC11
- **Level:** Owner native cross-platform replay; supplied archive verification
- **Scope:** Owner Linux WSL2 Node v22.22.1 archive: 3/3 runners PASS, 11246608 repeated assertions, 10/10 reported child digests and 3/3 independently recomputed outer stdout digests matched references. Windows/Linux reproduction CLOSED for three suites; independent physical host OPEN. Zero new functional assertions; historical aggregate unchanged. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_WSL_REPLAY_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_WSL_REPLAY_20261207.md
- **Evidence commit:** b590b8ca8d0d9ee4cd581371caa4cacb9115c12c
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Independent physical host replay; Physical qualification

### HC11-HOST-FILE-ROUNDTRIP-20261207
- **Architecture:** HC11
- **Level:** Native generic host file roundtrip
- **Scope:** Generic host fixture JSON file roundtrip: Linux Node v22.16.0 two native invocations, 24 scenarios / 48 child processes / 384 grouped assertions per invocation PASS, identical stdout; exact fixture and test blob identities verified. New test-local software serialization evidence, not production persistence or full ECU restart. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_HOST_FILE_ROUNDTRIP_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_HOST_FILE_ROUNDTRIP_20261207.md
- **Evidence commit:** 3385c2cccc01d46546c6cdeea4cc66fad895953a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Production persistence format if required; Complete device restart; Physical retention

### HC11-HOST-FILE-HISTORY-20261207
- **Architecture:** HC11
- **Level:** Native generic snapshot history
- **Scope:** Generic host snapshot history: three changed saved generations and separate process reads in forward/reverse order after a fourth live state. Linux Node v22.16.0, two native runs: 9 cases / 27 snapshots / 54 child processes / 378 grouped assertions each PASS, byte-identical stdout, zero stderr. Exact test and fixture blobs verified. Test-local JSON only; production persistence and full restart remain open. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_HOST_FILE_HISTORY_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_HOST_FILE_HISTORY_20261207.md
- **Evidence commit:** 1bf0a42d1bd7f95c2ea4379aeccc872277cd96c2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Production persistence format if required; Complete device restart; Physical retention

### HC11-G7-SPI-BYTE-REFERENCE-20261207
- **Architecture:** Generic SPI reference (not HC11 conformance)
- **Level:** Native standalone nominal reference
- **Scope:** Isolated ideal MSB-first full-duplex byte exchange oracle, Linux Node v22.16.0, two runs exit 0, 65536 ordered byte pairs / 524288 grouped checks per run, identical stdout, zero stderr. No existing emulator exercised; reference-only count excluded from HC11 aggregate. Actual controller timing/configuration/completion and integration remain open; physical deferred. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_BYTE_REFERENCE_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_BYTE_REFERENCE_20261207.md
- **Evidence commit:** c1887b20c7205920fd985ae970055e2050b041c9
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Documented controller-specific integration requirement; Integrated software controller qualification; Physical transport

### HC11-G7-SPI-TIMING-REFERENCE-20261207
- **Architecture:** Generic SPI clock reference (not HC11 conformance)
- **Level:** Native standalone nominal timing reference
- **Scope:** Standalone ideal SPI clock reference based on M68HC11E family documentation: 64 configurations, 320 time histories, 1600 grouped assertions per native Linux Node v22.16.0 run, two exit 0 and identical stdout. Four phase/polarity modes and divisors, five time partitions. Separate reference count; existing emulator not exercised. Actual controller and integrated qualification OPEN; G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_TIMING_REFERENCE_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_TIMING_REFERENCE_20261207.md
- **Evidence commit:** eab861f85cddd26b322f596078352b70cf34bd85
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Controller-specific integration requirement; Actual controller completion and timing; Physical transport

### HC11-G7-SPI-FRAME-CONTRACT-20261207
- **Architecture:** Generic SPI frame reference (not HC11 conformance)
- **Level:** Native standalone nominal frame lifecycle
- **Scope:** Standalone ideal SPI frame lifecycle: Linux Node v22.16.0, two successful native runs with identical stdout and empty stderr; 48 scenarios / 144 frames / 720 grouped assertions per run. Four phase/polarity modes, four divisors, three partitions and three frames with explicit idle gaps; ideal completion and result publication. Reuses reference conventions, not imported modules. Separate reference count; actual controller integration OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_FRAME_CONTRACT_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_FRAME_CONTRACT_20261207.md
- **Evidence commit:** e5ac8f4d3dd2893c43d47a9e567dbd7dca33ae6d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Controller-specific integration requirement; Actual controller completion semantics; Integrated model qualification; Physical transport

### HC11-G7-SPI-CONTROLLER-REQUIREMENTS-20261207
- **Architecture:** HC11E family reference
- **Level:** Primary-document acceptance boundary and native reference replay
- **Scope:** Nominal family-level SPI controller requirements from M68HC11E Rev.5.1 pp.120–125; separate configuration, receive buffer, completion, selection lifetime, reset and integration. Independent current Linux Node v22.16.0 replay of exact frame fixture: 720 checks, exit 0, matching stdout SHA-256, zero stderr. Zero new functional coverage; integrated controller remains OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_CONTROLLER_REQUIREMENTS_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_CONTROLLER_REQUIREMENTS_20261207.md
- **Evidence commit:** 573d2fc39339a70683dcd863ed668706ba538677
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Controller implementation and integrated qualification; Device-specific semantics; Physical transport

### FCC-stock/S01/ADC-CONSUMER-PRIMARY-CLI-RECOVERY-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** offline nominal mathematical evidence recovery
- **Level:** owner primary CLI evidence recovery; documented archive verification
- **Scope:** As recorded in canonical recovery report: ZIP CRC and 41/41 manifest hashes PASS, 28 unique nonempty hashes; six stdout JSON objects match structured reports, six empty stderr files, six normalized report Git blob identities match. Owner Node v24.22.1; 1192322 previously counted assertions. Main report recovered: 69307478 core assertions plus 45 historical checks. No new execution or unique coverage. S01 OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 422c9141ba8855210eb3956217d4762b280942b0
- **Owner:** ECU-Test-Bench
- **Open:** original convergence process logs; full ordinary Start/Run system composition; native HC11 qualification; physical qualification; S01

### HC11-G7-SPI-NOMINAL-COMPONENT-20261207
- **Architecture:** Generic offline SPI component (not HC11 conformance)
- **Level:** Native standalone nominal component
- **Scope:** Standalone generic nominal master SPI component: 48 cases / 144 frames / 1296 grouped assertions per Linux Node v22.16.0 invocation, two successful runs with identical stdout and empty stderr. Separate receive buffer, completion acknowledgement, selection and abstract idle reset. Component and test blob identities verified. No HC11 register mapping, device-specific semantics or integrated emulator coverage. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_NOMINAL_COMPONENT_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_NOMINAL_COMPONENT_20261207.md
- **Evidence commit:** 6fcc0eed6956aee1b79b2df3a7868a0dc00050a4
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Specific controller register and status semantics; Integrated emulator qualification; Physical transport

### HC11-G7-SPI-CLOCK-BRIDGE-20261207
- **Architecture:** Generic offline SPI clock adapter (not HC11 conformance)
- **Level:** Native standalone clock interface qualification
- **Scope:** Standalone generic SPI clock adapter with host absolute endpoint/delta callback: Linux Node v22.16.0, two native runs exit 0, identical stdout and empty stderr; 96 cases / 192 frames / 7744 callbacks / 8960 grouped assertions per run. Exact three source blob identities verified. Mock clock publisher, no existing core or SCI executed. Separate SPI subtotal 536864, main aggregate unchanged. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_CLOCK_BRIDGE_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_CLOCK_BRIDGE_20261207.md
- **Evidence commit:** 84892ae06de83d90b1f1478afcee58b0479dc28d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Actual emulator clock integration; Controller-specific behavior; Physical transport

### HC11-G7-SPI-CORE-INTEGRATION-20261207
- **Architecture:** Generic offline SPI shared-clock integration (not HC11 silicon conformance)
- **Level:** Owner WSL and independent Linux nominal composition PASS
- **Scope:** Owner WSL Node v22.22.1 at 677cfc6: two matching console outputs, both exit 0; 256 cases / 207360 instructions / 256 ADC conversions / 512 SPI frames / 1060608 assertions per run. Existing HC11-113 baseline 39120 assertions exit 0. Four remote source blobs match; local hashes and separately captured stderr not supplied. Count integration assertions once, exclude repeat and baseline. Nominal shared-clock composition CLOSED within tested scope; device-specific SPI behavior and broader regression OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Subsequent independent Linux nominal SPI integration replay: 2121216 repeated assertions, exact source identities and expected stdout digest match. Generic clock continuity separately qualified; selected combined regression CLOSED.
- **Path:** profiles/HC11_G7_SPI_CORE_INTEGRATION_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_CORE_INTEGRATION_20261207.md
- **Evidence commit:** 78cb3a83194353d635ad9bfee6bc9079e219c586
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Device-specific SPI behavior; Physical qualification; Regression outside selected nominal suite

### FCC-stock/S01/ADC-CONSUMER-NOMINAL-OBSERVATION-OWNER-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model observation archive
- **Level:** owner execution observations; independent archive and internal consistency verification
- **Scope:** ZIP CRC and 5/5 manifest hashes and sizes verified. Two nominal observation rows: 624 Main visits, 762 phase events, 618 RPM samples, 7758 ADC conversions, 0 early reads, 18 aborts; no reported model errors, wrong phases or sync losses. All 616 observation intervals match recorded intervals and are strictly positive. ExitCode null and PARTIAL_OR_FAILED in summary, OS exit unverified. No new unique firmware coverage. S01 OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 47362241a29e99345e85f80de59f9a2c74b6c3ef
- **Owner:** ECU-Test-Bench
- **Open:** process exit confirmation; continuous temperature/pressure/coefficient observations; independent system reference comparison; full Start/Run qualification; physical qualification

### HC11-G7-SPI-CLOCK-CONTRACT-20261207
- **Architecture:** Generic offline SPI clock-interface contract
- **Level:** Owner native WSL scoped PASS
- **Scope:** Owner WSL Node v22.22.1 at 9efa96c: two matching nominal generic clock-interface contract reports, 32 cases / 192 rejected coordinate pairs / 32 completed frames / 640 checks each; component 1296 and bridge 8960 regression checks PASS. ALL_TESTS_PASS; five remote file identities match, local hashes and separately captured stderr not supplied. Count 640 once; repeat and regression excluded. Generic clock interface CLOSED scoped; device-specific behavior and broader replay OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Family reference follow-up documents ordinary register/reset semantics without identifying exact FCC silicon or adding runtime coverage. Independent Linux standalone replay: 21792 repeated checks, 5/5 exact source identities, six exits zero, zero stderr, matching paired stdout; zero new functional coverage.
- **Path:** profiles/HC11_G7_SPI_DEVICE_CONTRACT_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_DEVICE_CONTRACT_20261207.md
- **Evidence commit:** 99335400bda005f1ed545b1690eea502b5ae12e1
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Identified-device SPI semantics; Broader pinned regression; Physical qualification

### FCC-stock/S01/ADC-CONSUMER-NOMINAL-OBSERVATION-REPLAY-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model observation replay
- **Level:** owner repeat execution; independent archive and parsed output comparison
- **Scope:** V4 ZIP CRC and 5/5 manifest sizes/hashes PASS; summary ExitCode 0 and REPLAY_COMPLETE. Same runner SHA-256 as V2, full parsed JSON equality and 616/616 reproduced interval checks. Repeat-execution process status and reproducibility CLOSED; historical V2 exit unknown. No new unique coverage; S01 OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 0641081f428a8171d89183ebc158306634690705
- **Owner:** ECU-Test-Bench
- **Open:** continuous temperature/pressure/coefficient observations; independent system reference comparison; full Start/Run qualification; physical qualification

### FCC-stock/S01/ADC-CONSUMER-EXTENDED-OBSERVATION-V5-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model observation export
- **Level:** owner execution and independent archive and data consistency verification
- **Scope:** V5 archive CRC and 6/6 manifest sizes/hashes verified; exit 0; V5 projection onto V4 fields exactly equal. Newly exported 7758 ADC records, 31032 values, 18 abort records and 762 phase records; internal consistency checks pass. Synthetic model inputs only. Modified temporary observer identity reported; bytes absent. No new unique firmware coverage. S01 OPEN, physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** be0a7da1d7995aaf43108fe7a632aeed867cab03
- **Owner:** ECU-Test-Bench
- **Open:** abort classification; processed sensor and starting coefficient histories; independent system comparison; full Start/Run qualification; physical qualification

### FCC-stock/S01/ADC-CONSUMER-V5-ABORT-CLASSIFICATION-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model archived outcome analysis
- **Level:** independent descriptive analysis of owner archive and original observer semantics
- **Scope:** V5 CRC and 6/6 manifest checks PASS. 7758 complete groups, 18 aborted groups, nine each after two and three slots, 45 of 72 slots completed in aborted groups, no reported early reads. All aborts after first Main. Original observer defines modeled replacement of pending group; descriptive classification complete, functional attribution and impact OPEN. No new execution or unique firmware coverage; S01 OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 88fdf9c0a62104c937abf2eef4b1b62b5925f1b6
- **Owner:** ECU-Test-Bench
- **Open:** functional consumer impact; processed sensor and starting coefficient histories; independent system comparison; full Start/Run qualification; physical qualification

### HC11-G7-SPI-FAMILY-REFERENCE-20261207
- **Architecture:** HC11E isolated nominal SPI family reference
- **Level:** Native Linux reference PASS, isolated
- **Scope:** Isolated HC11E family reference for documented reset field classifications and normally serviced completed bytes. Native Linux Node v22.16.0: five initial configurations / 20 explicit completed bytes / 105 grouped assertions per run, two identical runs, zero stderr, exact two source blobs. Count 105 once in separate reference scope, not new integrated coverage. Actual device reset, register integration, clock-driven completion timing and FCC part identity OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_FAMILY_REFERENCE_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_FAMILY_REFERENCE_20261207.md
- **Evidence commit:** 22215357945750eb6dfee7866420bf9e35c375eb
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Actual device reset transition and retention; Operational SPI register integration; Device-specific completion timing; Exact FCC part applicability; Physical qualification

### FCC-stock/S01/ADC-CONSUMER-V5-INPUT-OBSERVABILITY-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model archived input observability
- **Level:** independent descriptive analysis of owner V5 archive
- **Scope:** CRC and 6/6 manifest checks pass; eight ADC groups before first Main and 41 before first RPM sample per variant; 16/17 distinct input patterns, 15 shared and 18 union. No processed ECT/IAT/MAP or starting coefficient history. No new execution or unique firmware coverage. S01 OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 9ea80cb198a0e391dbd6dc348262afa86960a0b5
- **Owner:** ECU-Test-Bench
- **Open:** processed sensor and coefficient histories; independent system comparison; functional consumer impact; physical qualification

### HC11-G7-SPI-FAMILY-COMPOSITION-20261207
- **Architecture:** HC11E isolated nominal SPI reference composition
- **Level:** Native Linux fixture composition PASS, scoped
- **Scope:** Native isolated nominal composition of generic SPI controller, clock bridge and HC11E family reference. Linux Node v22.16.0, 64 configurations / 256 normally serviced frames / 128 explicit idle fixture restarts / 4864 grouped checks per run; two identical runs, zero stderr, exact four source hashes before/after. Harness explicitly forwards ideal completion and supplies retained divider selector at restart. Count 4864 once in separate fixture scope, not new integrated CPU coverage. Automatic MCU register binding, device reset and exact completion timing OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_FAMILY_COMPOSITION_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_FAMILY_COMPOSITION_20261207.md
- **Evidence commit:** 07539beca71c5b2ad4fd5a25982578ff648a1212
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Actual device reset transition and retention; Operational SPI register integration; Device-specific completion timing; Exact FCC part applicability; Physical qualification

### FCC-stock/S01/ADC-CONSUMER-V5-OBSERVER-RECOVERY-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model observer source recovery
- **Level:** independent owner archive and byte identity verification
- **Scope:** V5 recovered source 21596 bytes, ZIP CRC PASS; independent SHA-256 matches previously registered V5 observer identity and supplied checksum. Source available in owner archive, not uploaded to repository. No fresh execution, semantic equivalence audit or unique coverage. S01 OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** ee360d314ba537403d029c6ed1d8b0dbd312e18c
- **Owner:** ECU-Test-Bench
- **Open:** processed sensor and coefficient histories; functional consumer impact; independent system comparison; physical qualification

### HC11-G7-SPI-NOMINAL-ADAPTER-20261207
- **Architecture:** HC11E isolated nominal SPI adapter
- **Level:** Native Linux automatic fixture composition PASS
- **Scope:** Native offline automatic nominal SPI reference adapter. Linux Node v22.16.0, 96 configurations / 384 serviced frames / 192 idle fixture restarts / 8896 grouped checks per run; two identical runs, empty stderr, five exact source identities before/after. Latest configured divider retained at idle restart; event forwarding automatic. Count 8896 once in separate adapter scope. MCU register binding, actual device reset and exact silicon timing remain OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_NOMINAL_ADAPTER_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_NOMINAL_ADAPTER_20261207.md
- **Evidence commit:** 488db20d103a8ac924578db97c7f64348bcadc3e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Operational MCU register integration; Actual device reset transition and retention; Exact FCC part applicability and device timing; Physical qualification

### FCC-stock/S01/ADC-CONSUMER-V5-OBSERVER-SOURCE-COMPARISON-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model observer source comparison
- **Level:** independent archived source byte comparison and documentary interface review
- **Scope:** Exactly two observer additions reversed to recover original pinned Git blob; V5 runner recovers V2 bytes after removing additional export. Archived original fields agree. Source delta scope verified, not universal behavioral equivalence. Studio external telemetry and checked archives do not supply verified continuous processed ECU observations. No new execution or unique coverage. S01 OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** 87fd9e10a9a180f135b67b62634ca8ed7daca868
- **Owner:** ECU-Test-Bench
- **Open:** processed ECT/IAT/MAP and starting coefficient histories; functional consumer impact; independent system comparison; physical qualification

### HC11-G7-SPI-ADAPTER-CORE-COMPOSITION-20261207
- **Architecture:** HC11 isolated nominal automatic SPI adapter and CPU host callback
- **Level:** Native Linux directed fixture PASS, scoped
- **Scope:** Native Linux directed nominal CPU/Timer/ADC/SCI with automatic SPI adapter; 16 paired configurations, 12960 CPU instructions, 16 completed ADC sequences, 32 SPI frames, 16 idle SPI restarts, 66512 checks per run (27392 SPI-labelled and 39120 reused baseline); two identical runs, 12 exact source hashes and syntax checks, no stderr. Count fixture evidence once, no additive historical aggregate claim. Host callback integration CLOSED scoped; actual register binding, device reset/retention and part-specific timing OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_ADAPTER_CORE_COMPOSITION_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_ADAPTER_CORE_COMPOSITION_20261207.md
- **Evidence commit:** b1330620d8c002428416cfccaba77625aba2fbc5
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Operational MCU SPI register binding; Actual full-device reset and retention; Exact FCC device applicability and timing; Physical qualification

### FCC-stock/S01/ADC-CONSUMER-PROCESSED-SENSOR-OBSERVATION-V9-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model processed sensor observation
- **Level:** owner nominal execution and independent archive, source and output comparison
- **Scope:** Archive CRC and 7/7 manifest checks PASS; exit 0; V9 projection exactly equals V5; 624 Main snapshots, 4368 values, equal seven-value sequences by ordinal, monotonic timestamps. ECT/IAT constant, MAP/BARO dynamic. V5 source identities and insertion-only source delta verified. No new unique scenario coverage. Filter dynamics, first-use timing, independent comparison and full lifecycle OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** ac417d4bce5bdbd4d2d238b0bda48e3f1ee78a54
- **Owner:** ECU-Test-Bench
- **Open:** dynamic temperature processing; starting coefficient history; independent system comparison; functional consumer impact; physical qualification

### HC11-G7-SPI-REGISTER-FIXTURE-20261207
- **Architecture:** HC11E isolated named SPI register fixture
- **Level:** Native Linux ordinary master fixture PASS, scoped
- **Scope:** Native isolated named HC11E SPI register fixture, ordinary master mode only. Linux Node v22.16.0, 32 scenarios / 64 frames / 32 serviced idle restarts / 864 assertions per run; two identical runs, empty stderr, exact 6/6 Git source identities before/after and syntax checks. Normal completion serviced via status and data read or status and next data write. Count 864 once in fixture scope, not historical aggregate. CPU address binding, actual MCU reset, specific device applicability/timing and physical qualification OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** profiles/HC11_G7_SPI_REGISTER_FIXTURE_20261207.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/HC11_G7_SPI_REGISTER_FIXTURE_20261207.md
- **Evidence commit:** d91652fdb1d5a32b4d634a743b5ceb5d192468da
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** CPU SPI address binding and instruction-driven accesses; Full MCU reset transition and retention; Exact FCC device applicability and timing; Physical qualification

### FCC-stock/S01/ADC-CONSUMER-V9-MAP-REFERENCE-COMPARISON-20261207
- **ROM:** 5007033 and 5269718
- **Architecture:** nominal model archived MAP reference comparison
- **Level:** independent offline calculation against documented numerical reference and owner model archive
- **Scope:** V9 CRC and 7/7 manifest checks PASS. Two distinct ADC coordinates match the published stock-profile conversion. 622/624 same-snapshot equality; both transition snapshots match previous input reference, exact intra-loop timing and causality unproven. Nominal pressure scale projection only. Constant filtered/unfiltered ECT and IAT agree in all 624 snapshots, no dynamic qualification. No new execution or unique scenario coverage. S01 OPEN; physical DEFERRED.
- **Path:** validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md
- **Evidence commit:** e0c7c41a0483c7078c68e5babf446866e657b0cc
- **Owner:** ECU-Test-Bench
- **Open:** dynamic temperature processing; BARO update correctness; starting coefficient history; functional consumer impact; full Start/Run integration; physical qualification

### FCC-stock/S01/SCI-COMPOSE-41
- **ROM:** Generic synthetic SCI fixtures; no stock ROM execution
- **Architecture:** HC11
- **Level:** Historical equivalent-JS generic character-model evidence; later standalone Node replay documented in SCI-CPU-42
- **Scope:** 192 synthetic cases / 32 BAUD settings; 1344 grouped assertions originally new at publication; combined saved-source JS run 55733 including 54389 prior assertions. No stock ROM, full ECU reset or physical evidence.
- **Path:** profiles/FCC_STOCK_S01_SCI_COMPOSE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_COMPOSE.md
- **Evidence commit:** 094c2c0e04d3a79858059f88b88fbc50ac820186
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** FE-only branch hardware reachability; CPU integration at publication; SCI IRQ and ordinary firmware diagnostic session; physical qualification

### FCC-stock/S01/SCI-CPU-42
- **ROM:** Generic synthetic SCI fixtures; no stock ROM execution
- **Architecture:** HC11
- **Level:** Historical equivalent-JS synthetic CPU/timer integration; native Node v22.16.0 replay of prior composition only
- **Scope:** 12 configurations, 19716 grouped assertions; equivalent-JS repeat identical. Native composed-model replay 1344 checks, 192 cases, exit 0; not new coverage. New CPU module was not run in native Node at publication.
- **Path:** profiles/FCC_STOCK_S01_SCI_CPU.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_CPU.md
- **Evidence commit:** 342ac01f0dddc3f667506b8b8af8b13e5c73991f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** standalone CPU execution at publication; full ECU reset and SCI IRQ; ordinary firmware diagnostic session; physical qualification

### FCC-stock/S01/SCI-RESET-43
- **ROM:** Generic synthetic SCI fixtures; no stock ROM execution
- **Architecture:** HC11
- **Level:** Historical native Node v22.16.0 generic local SCI reset evidence
- **Scope:** 2560 synthetic reset cases / 33280 grouped assertions; four standalone modules 37056 assertions including 3776 previous checks, all exit 0 per report. Local peripheral reset only, not full ECU reset. No stock ROM or physical result.
- **Path:** profiles/FCC_STOCK_S01_SCI_RESET.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_RESET.md
- **Evidence commit:** 159210bc775721f7c77ad49b76da7246e5474f6f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** full ECU reset; native CPU/timer integration at publication; SCI IRQ and ordinary firmware diagnostic session; physical qualification

### HC11-G7-SPI-DISABLED-IDLE-20261209
- **ROM:** None; synthetic fixture
- **Architecture:** HC11E synthetic SPI named register fixture
- **Level:** Scoped native fixture PASS / owner archive verified in prior coordinator review / remote runner and log SHA-256 independently verified
- **Scope:** Four paired mode/divider scenarios; 8 disabled-idle windows and 8 ordinary frames; 196 grouped assertions including local regression of ordinary transfer. Disabled idle and re-enable at named register interface only. No CPU instruction execution, no stock ROM, no unique historical aggregate increment. Linux x86_64 Node 22.16.0 Git 2.47.3; one owner run, exit 0. G6/G7 PARTIAL; G8/F02–F04 OPEN; G9 DEFERRED.
- **Path:** profiles/COORDINATION_INTAKE_20261209.md#follow-up--group-06-admission-review
- **Evidence commit:** a5854f705065996811d99c1e6ddffa550a437120
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** In-flight disable/write while disabled; Full reset and exact FCC device applicability; Physical qualification

### FCC-stock/S01/SCI-TIMING-36
- **ROM:** Generic synthetic SCI fixtures; no stock ROM execution
- **Architecture:** HC11
- **Level:** Historical equivalent-JS synthetic evidence; standalone Node CLI not independently launched at publication
- **Scope:** Fixed BAUD classic HC11E 8N1 character-level model; 641/641 grouped assertions across 32 BAUD settings. Equivalent saved-source rerun identical, not additional coverage. Frame timing nominal at assumed E=2 MHz, not measured; strict invalid-write guards and supplied error metadata.
- **Path:** profiles/FCC_STOCK_S01_SCI_TIMING.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_TIMING.md
- **Evidence commit:** 17dc86eac3a6c84071fea7af4be0af40ae7dc3bb
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** CPU/timer integration at publication; SCI IRQ and ordinary firmware session; sub-bit sampling and physical qualification

### FCC-stock/S01/SCI-INTEGRATION-37
- **ROM:** Generic synthetic SCI fixtures; no stock ROM execution
- **Architecture:** HC11
- **Level:** Historical equivalent-JS synthetic evidence; standalone Node CLI not independently launched at publication
- **Scope:** Fixed-BAUD synthetic CPU/timer/SCI shared-clock fixture, 12 configurations, 19224 grouped assertions including 19152 instruction-boundary clock checks, 24 TX and 12 RX characters. Equivalent saved-source rerun identical. No interrupt acceptance, stock ROM or sub-cycle timing.
- **Path:** profiles/FCC_STOCK_S01_SCI_INTEGRATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_INTEGRATION.md
- **Evidence commit:** 56d22ee4f5e72ade1c68ecad92908c419aa072a3
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** register configuration and reset lifecycle at publication; SCI IRQ and ordinary diagnostic session; physical qualification

### FCC-stock/S01/SCI-CONFIG-38
- **ROM:** Generic synthetic SCI fixtures; no stock ROM execution
- **Architecture:** HC11
- **Level:** Historical equivalent-JS synthetic evidence; standalone Node CLI not independently launched at publication
- **Scope:** Isolated configuration wrapper; 1024 idle BAUD combinations and 32 pending-work reset cases, 12416 grouped assertions. TE/RE gating, one-character preamble delay, SCR retention and modeled cancellation. Equivalent saved-source rerun identical. Busy BAUD and preamble writes are conservative model guards, not hardware claims.
- **Path:** profiles/FCC_STOCK_S01_SCI_CONFIG.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_CONFIG.md
- **Evidence commit:** 946ca3080b80f87a9d5bd3b67868cd0c69346406
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** full preamble/status semantics at publication; CPU/timer configuration integration at publication; SCI IRQ and physical qualification

### FCC-stock/S01/SCI-CONTROL-39
- **ROM:** Generic synthetic SCI fixtures; no stock ROM execution
- **Architecture:** HC11
- **Level:** Historical equivalent-JS synthetic evidence; standalone Node CLI not independently launched at publication
- **Scope:** Character-level TX/preamble, combined RX/TX and register-aware CPU/timer bridge. 192 TX cases/992 assertions, 32 combined cases/416 assertions, 12 synthetic CPU configurations/19260 assertions. Historical total 236 cases/configurations and 20668 grouped assertions; equivalent saved-source reruns identical. Local reset and conservative guards only.
- **Path:** profiles/FCC_STOCK_S01_SCI_CONTROL.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_CONTROL.md
- **Evidence commit:** abe444405ef145aac6e6e97df17365068132edd1
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** receive IDLE/error conformance at publication; full ECU reset; SCI IRQ and ordinary diagnostic session; physical qualification

### FCC-stock/S01/SCI-RX-40
- **ROM:** Generic synthetic SCI fixtures; no stock ROM execution
- **Architecture:** HC11
- **Level:** Historical equivalent-JS synthetic evidence; standalone Node CLI not independently launched at publication
- **Scope:** Isolated character-level receive model, 320 synthetic scenarios across 32 BAUD settings, 1440 grouped assertions. Status/data clearing, overrun retained byte, IDLE rearm, local reset and receiver guard. Equivalent saved-source rerun identical. Supplied errors, conservative IDLE threshold and tie convention; FE-only transfer-block branch not independently exercised.
- **Path:** profiles/FCC_STOCK_S01_SCI_RX.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SCI_RX.md
- **Evidence commit:** 5c21d5e48e8b651de349ee6e7bd1d5636fcf2398
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** FE-only branch hardware reachability; composition and CPU integration at publication; SCI IRQ and ordinary diagnostic session; physical qualification

### FCC-stock/S01/DTC-READER-35
- **ROM:** Stock 5007033 / 5269718; restored from prior source pins
- **Architecture:** HC11
- **Level:** Historical directed stock-ROM model execution in JS; standalone CLI and fresh ROM SHA not verified
- **Scope:** Restored stock 5007033/5269718 from previously pinned 60928-byte source blobs; no fresh ROM SHA-256 in historical session. 50 instruction microtests, 131/131 stable direct-entry fixtures and 281 response pages. Separate post-handshake polling report: 16/16 fixtures (8 positive, 8 negative), 14 frames/154 TX bytes. Supplied session state and synthetic DTC state; not natural initialization or concurrent session. S01 OPEN; physical qualification not established.
- **Path:** profiles/FCC_STOCK_S01_DTC_READER_STABLE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_DTC_READER_STABLE.md
- **Evidence commit:** af81a9de5b1b14cb68faaad9ec832a8e845dfde3
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Standalone CLI and SHA gates not independently executed at publication; Concurrent publication and ordinary session initialization; Serial IRQ and physical timing

### HC11-G7-SPI-CPU-ADDRESS-NATIVE-20261209
- **ROM:** None; synthetic fixture
- **Architecture:** HC11E synthetic fixed-base SPI CPU address fixture
- **Level:** Scoped native ESM replay PASS; owner execution; coordinator verified remote log/stdout SHA-256 and nine source SHA-256/Git blob pairs
- **Scope:** 4 cases, 328 repeated checks, 288 synthetic instructions, 4 frames, 696 modeled E cycles, exit 0; Node 22.16.0 Linux. Previously executed V8 fixture replayed once by owner in native ESM; zero new functional assertions. No stock ROM or silicon timing, no INIT remapping or concurrent peripheral composition in this replay.
- **Path:** validation/hc11_group06_2026-12-09/spi_cpu_address_native/HC11_G7_SPI_CPU_ADDRESS_NATIVE_20261209.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-09/spi_cpu_address_native/HC11_G7_SPI_CPU_ADDRESS_NATIVE_20261209.md
- **Evidence commit:** d0d063c0c21c309db723b23f40f34212dc051cc5
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Concurrent peripheral composition separately reviewed; Full MCU reset and exact FCC applicability; Physical qualification

### FCC-MIGRATION-TO-NEON-20261222
- **ROM:** FCC images (documentation and tooling move)
- **Architecture:** HC11
- **Level:** Repository restructuring; blob-identical copy; same output of all 298 scripts in both places; no new evidence count; owner accepted 2026-12-22, merged by fast-forward
- **Scope:** 889 FCC/HC11 files copied from ECU-Test-Bench de384a0 to neon-fcc research/ (419 HC11 group 06, 469 FCC group 02, 1 shared dependency).
- **Path:** research/; docs/migration/ETB_20261222.json (branch migration/fcc-from-etb-20261222)
- **Evidence commit:** 2b1329f
- **Owner:** DDex89/neon-fcc-firmware
- **Open:** G06/G02 continue in neon-fcc; G01 records new locations; G00 manifest check; neon-fcc CI clones a vasm mirror commit that is no longer available (archive on ecu/00-vasm-archive-20261218)

## FCC-stock (59)

### FCC-stock/S01/SHUTDOWN-01
- **ROM:** exact stock 5007033 and 5269718 B4CC, independently SHA256 verified
- **Architecture:** HC11
- **Level:** actual stock instructions; strict FDIV; selected ordinary key-off/RESET with synthetic ADC/time and separate EEPROM seed; no IRQ/hardware
- **Scope:** 24/24 cases, 192 grouped assertions zero mismatch: 2 ROMs x3 EEPROM seeds dump/FF/00 x4 cancel/rekey/retained reboot/corrupt. 6 cancel,12 warm,6 cold; ROM checksum33/18; final IO writes and RAM sum agree, no EEPROM writes. No qualified heater or EEPROM programming claimed.
- **Path:** profiles/FCC_STOCK_S01_SHUTDOWN.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_SHUTDOWN.md
- **Evidence commit:** 27bc02ac2902565c96dbdd35a56a67317aaac208
- **Owner:** DDex89/ECU-Test-Bench

### FCC-stock/S01/EEPROM-02
- **ROM:** exact stock B4CC 5007033 and 5269718
- **Architecture:** HC11
- **Level:** actual stock instructions, synthetic separate erase/program bus and explicit reset-boundary fixtures
- **Scope:** 212992 success fixtures,2171648 grouped assertions zero mismatch; 329920 synthetic enable operations. 96 failure fixtures, paired traces identical, 20 pending after 16 calls. 144 interrupted/reset fixtures,864 assertions zero mismatch,138 pending before reset, all lose queue and preserve supplied EEPROM byte. Warm/COP marker seeded; physical durability not proved.
- **Path:** profiles/FCC_STOCK_S01_EEPROM.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_EEPROM.md
- **Evidence commit:** b3914b3876d8da7f22dbc677d576879272b20e3d
- **Owner:** DDex89/ECU-Test-Bench

### FCC-stock/S01/EMR-03
- **ROM:** B4CC exact stock 5007033/5269718; source comparison B559/B4F3/B4C2
- **Architecture:** HC11
- **Level:** actual selected stock instructions and accepted TIC2; explicit dormant EMR call, synthetic EEPROM, source scheduling comparison
- **Scope:** 40 multi-byte fixtures show partial marker/invalidation failure with cleared requests; 144 ring fixtures pass,696 grouped assertions across both matrices. 54 forced continuation fixtures,40 remain stuck at 40 passes. 16 accepted TIC2 composed fixtures,8 controls finish,8 VSS wraps during magic continuation retain 73=23,72=02,CF=10 and 5A FF, no further writes for 40 calls. EMR dormant in B4CC, scheduled in other 3 families; native reachability not yet proved.
- **Path:** profiles/FCC_STOCK_S01_EMR.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_EMR.md
- **Evidence commit:** 5f9656b7e98f4ac4ba7047021326d2031ccbb20a
- **Owner:** DDex89/ECU-Test-Bench

### FCC-stock/S01/DTC-SHUTDOWN-04
- **ROM:** exact previously verified B4CC stock 5007033/5269718
- **Architecture:** HC11
- **Level:** actual stock instructions; selected procedure composition and full Main/ordinary shutdown/rekey; synthetic EEPROM/ADC/time
- **Scope:** 60 selected writer/shutdown admission/DTC age/counter compositions, 30 paired identical traces, max FB30 at 65560 selected passes/32778 synthetic enables. 12 full cold boot/Main/key-off/shutdown/rekey paths, strict FDIV, all complete, saved checksum matches, warm marker AAA5/SP04FF; 8 DTC63 retention cases, partial marker persists. EMR-03 TIC2 actual vector target corrected FFEC->AFFA in 26395c5.
- **Path:** profiles/FCC_STOCK_S01_DTC_SHUTDOWN.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_DTC_SHUTDOWN.md
- **Evidence commit:** 8ce094cf643b1aa179118859ca1e26b4e8aa3df9
- **Owner:** DDex89/ECU-Test-Bench

### FCC-stock/S01/EMR-RECOVERY-05
- **ROM:** exact previously verified B4CC 5007033/5269718; native scheduled-family source/catalogue only
- **Architecture:** HC11
- **Level:** actual selected stock EMR instructions, independent scan oracle and synthetic separate EEPROM erase/program
- **Scope:** 22538 damaged/directed ring scans,112690 checks; 22528 single-bit cases:16832 correct,5632 older,64 higher. 832 two-update fixtures,3328 checks:400 exact,432 behind after restored write. No oracle mismatch. 15 active-family exact hashes catalogued; B4C2 EMR688D/writer697E relocated; native images not retrieved/built.
- **Path:** profiles/FCC_STOCK_S01_EMR_RECOVERY.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_EMR_RECOVERY.md
- **Evidence commit:** 84d841b8f022a25a140811dd91a9cee5a16fc5c8
- **Owner:** DDex89/ECU-Test-Bench

### FCC-stock/S01/HEATER-NATURAL-06
- **ROM:** previously SHA256 verified stock B4CC 5007033/5269718
- **Architecture:** HC11
- **Level:** continuous selected stock instructions with actual accepted OC1 and timed ADC/OC2; synthetic sensor and Link ACK
- **Scope:** 10/10 trajectories, dual/single pass, disabled and baseline rejection; both ROMs exact matching results. Dual 19614552 E, count96, D4/D4. 35540 accepted OC1,104 ADC,12930 COP pairs, zero observed protected-state mismatch/early reads/aborts, max observed gap12048 E. No counter compression. Stop at 97D2 before save/restart.
- **Path:** profiles/FCC_STOCK_S01_HEATER_NATURAL.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_HEATER_NATURAL.md
- **Evidence commit:** c2ac2d7bd74d9861de3afde51b587b99a59a10cb
- **Owner:** DDex89/ECU-Test-Bench

### FCC-stock/S01/HEATER-RETENTION-07
- **ROM:** previously SHA256 verified stock B4CC 5007033/5269718
- **Architecture:** HC11
- **Level:** actual stock FB30->heater->save->software reset->Main; 4 uncompressed with accepted IRQ, 48 compressed without IRQ
- **Scope:** 4 continuous pass/reject round trips,15384 accepted IRQ,72 ADC, zero observed sample-state mismatch/early/abort, all warm AAA5/SP04FF, sums2642/2154 and cells retained. 48 compressed status/timeout cases,672 checks zero mismatch. Active saved/boot C0/D0 pass,C8/D9 cooling timeout,80/90 reject/heat timeout; no observed new fault bytes0135..0148 through first Main.
- **Path:** profiles/FCC_STOCK_S01_HEATER_RETENTION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_HEATER_RETENTION.md
- **Evidence commit:** c9f03afb06804b21b03843b2986057ab13bd2fb8
- **Owner:** DDex89/ECU-Test-Bench

### FCC-stock/S01/HEATER-LINK-COP-08
- **ROM:** previously SHA256 verified stock B4CC 5007033/5269718
- **Architecture:** HC11
- **Level:** actual selected stock instructions, compressed rekey and modeled COP expiration followed by actual FFFA reset
- **Scope:** 24 ADC/Link rekey cases,198 accepted OC1,264 ADC, all warm Main with sum2183, cells retained, no observed protected state mismatch/early/abort; bounded no-ACK/stuck-high retries. 16 CCF-stall/COP conditional resets,344 accepted OC1, no post-stall COP writes, all actual FFFA reach Main in12212 instructions with status80/80 and retained cells. Reset cause byte not asserted.
- **Path:** profiles/FCC_STOCK_S01_HEATER_LINK_COP.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_HEATER_LINK_COP.md
- **Evidence commit:** 28a9477d41d3cf1fd40dd6ce4dabd7329c82765d
- **Owner:** DDex89/ECU-Test-Bench

### FCC-stock/S01/HEATER-TIMEOUT-09
- **ROM:** previously SHA256 verified stock B4CC 5007033/5269718
- **Architecture:** HC11
- **Level:** actual continuous bounded stock instruction execution, source and prior evidence reconciliation; full timeout not completed
- **Scope:** Full 160M-step attempt timed out in execution environment; two completed 10M-step prefixes, each31118665 E,152 OC2,8036 accepted OC1,28 ADC,2902 COP pairs, zero observed protected-state mismatch/early/abort, state3,PC977D. No final exit. Prior compressed count2208 branch retained as earlier evidence. S01 FCC evidence map consolidated; active global stage unchanged.
- **Path:** profiles/FCC_STOCK_S01_HEATER_TIMEOUT_RECONCILIATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_HEATER_TIMEOUT_RECONCILIATION.md
- **Evidence commit:** 836e2a8f4603c8ae8e67c7df8a3de5ad75bb47a1
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** uncompressed heat/cool timeout full local replay; native scheduled-family exact ROM replay (B559/B4F3/B4C2); physical device validation; global S01 reconciliation with SBEC3

### FCC-stock/S01/RESET-ADMISSION-10
- **ROM:** previously SHA256 verified B4CC 5007033/5269718
- **Architecture:** HC11
- **Level:** actual selected stock vector entry and composed admission producers; synthetic ADC/TCNT and reset entry
- **Scope:** 264 reset/vector cases,2904 checks:88 warm/176 cold, cause byte00 accumulation/replacement, cold trap low marker A4, ordinary IRQ PC1234 recorded3456. 864 E8EA/F88C/E229/FB10 producer compositions,6048 checks:200 admit/232 reject/432 cancel; 8 threshold crossing6F->70,148 stopped admissions. Zero final mismatch. No continuous running-to-key-off or physical reset claim.
- **Path:** profiles/FCC_STOCK_S01_RESET_ADMISSION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RESET_ADMISSION.md
- **Evidence commit:** 7723f19ff945075530839f7436595eab937b132e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** F04 natural Main engine-to-heater and competing DTC/EEPROM producers; F01/F02 native active-family ROM; F03 full timeout; physical reset/power timing

### FCC-stock/S01/EEPROM-COMPETITION-11
- **ROM:** previously SHA256 verified B4CC 5007033/5269718; four family source crosscheck
- **Architecture:** HC11
- **Level:** actual selected stock producer composition and source comparison; synthetic EEPROM
- **Scope:** 630 fixtures:120 competing marker/invalidate requests all finish;108 forced continuation cases20 finish/88 pending at40;360 CCD/DRB gates90 admit/270 preserve payload,1800 checks zero mismatch;42 Link53/EEPROM63 compositions8 Link only/12 EEPROM only/6 both/16 pending at80. Four family F8DD 94 normalized lines equal; no native reachability proof. Earlier Enhanced DTC shared flag mechanism confirmed on stock, not counted as distinct defect.
- **Path:** profiles/FCC_STOCK_S01_EEPROM_COMPETITION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_EEPROM_COMPETITION.md
- **Evidence commit:** fc772a73671feafe4cd376b0a271b83e740d635d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** F04 natural running-to-heater and continuous Main/IRQ producer lifetime; F01/F02 native active-family ROM; F03 full timeout; physical timing/durability

### FCC-stock/S01/CRANK-SOURCE-12
- **ROM:** B4CC/B4C2/B4F3/B559 source only
- **Architecture:** HC11
- **Level:** static source comparison only
- **Scope:** 181 identical normalized lines in each of four families; selected crank publication within SEI/CLI; no new execution or defect count
- **Path:** profiles/FCC_STOCK_S01_CRANK_SOURCE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_CRANK_SOURCE.md
- **Evidence commit:** 3c1beaae5bb73fbd2dbb4929c36680cdd3ab4ac1
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** F04 continuous caller/IRQ reachability; calibration-specific gates; CCD/DRB publication-window reconciliation

### FCC-stock/S01/CRANK-PUBLISH-13
- **ROM:** B4CC 5007033/5269718 reconstructed from pinned Enhanced-255 blobs; no fresh SHA256
- **Architecture:** HC11
- **Level:** selected actual HC11 machine execution; synthetic EEPROM, seeded entry
- **Scope:** 4800 cases,28848 checks,zero mismatch;48 publications all masked,72 increment-only,4680 other,1920 diagnostic entries subset;135 E maximum per ROM; CLI saved not independently launched
- **Path:** profiles/FCC_STOCK_S01_CRANK_PUBLISH.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_CRANK_PUBLISH.md
- **Evidence commit:** 25afcf78d415651f60c119cd48c811819d8aa878
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** continuous upstream crank and IRQ lifetime; CCD/DRB publication window; Link cadence and natural shutdown

### FCC-stock/S01/CRANK-PREDECESSOR-14
- **ROM:** B4CC 5007033/5269718 reconstructed from pinned Enhanced-255 blobs; no fresh SHA256
- **Architecture:** HC11
- **Level:** selected actual HC11 predecessor execution, seeded RAM, no timed peripheral
- **Scope:** 1762 attempted,1042 completed,8438 checks,zero unexpected mismatch;102 I-masked publications,442 diagnostic entries subset,427 E max;720 FDIV model-blocked (432 zero divisor,288 overflow), not pass/firmware defect; CLI saved not independently launched
- **Path:** profiles/FCC_STOCK_S01_CRANK_PREDECESSOR.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_CRANK_PREDECESSOR.md
- **Evidence commit:** 1ae1d5a82c0fbde18a431e527e138c70405405c8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual FDIV operand provenance and native caller/IRQ lifetime; CCD/DRB publication window; Link cadence and natural shutdown

### FCC-stock/S01/CRANK-OPERANDS-15
- **ROM:** B4CC 5007033/5269718 reconstructed from pinned Enhanced-255 blobs; four-family source comparison
- **Architecture:** HC11
- **Level:** selected native producer execution and static comparison; seeded states
- **Scope:** 2056 cases,4024 checks,zero mismatch;137 identical normalized lines per family;96 subtraction underflows,4 zero periods,12 lost preliminary carry conditional witnesses,not new defects or natural reachability; CLI saved not independently launched
- **Path:** profiles/FCC_STOCK_S01_CRANK_OPERANDS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_CRANK_OPERANDS.md
- **Evidence commit:** 927710c1ab7446b0fc8db7b13a435d6ed26ea594
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** correlated arm/PAOV/capture/period and SubLoopB cadence; FDIV blockers; CCD/DRB publication window; Link cadence and natural shutdown

### FCC-stock/S01/PA-GATED-MODEL-16
- **ROM:** peripheral model only; no ROM execution
- **Architecture:** HC11
- **Level:** opt-in peripheral model and independent arithmetic regression
- **Scope:** 1152 model scenarios,1152 paired legacy controls,8 IRQ arbitration/W1C scenarios,6936 checks zero mismatch; E/64 gated time, phase and boundary convention assumptions; no new firmware defect; standalone CLI not launched
- **Path:** profiles/FCC_STOCK_S01_PA_GATED_MODEL.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_PA_GATED_MODEL.md
- **Evidence commit:** c35c08edb814a9ede3b2c27b8339f93eeb75922a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** correlated actual crank/PAOV ISR/capture/SubLoopB and FDIV classification; physical phase and TFLG2 arbitration; CCD/DRB publication window; Link cadence and natural shutdown

### FCC-stock/S01/CRANK-CORRELATED-17
- **ROM:** B4CC 5007033/5269718 reconstructed; conditional admission
- **Architecture:** HC11
- **Level:** continuous conditional native execution and emulator opcode regression
- **Scope:** 2 unconditioned controls complete/no FDIV;6 pre-fix blocked,6 post-fix complete,768 phase dispatches,28 defined FDIV,6 publication entries;131072 opcode cases zero grouped mismatch. PAOV IRQ and unseeded admission unqualified; CLI saved not launched
- **Path:** profiles/FCC_STOCK_S01_CRANK_CORRELATED.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_CRANK_CORRELATED.md
- **Evidence commit:** 0dd0ef540e8c31ec28aca31404d7aa34e070ae73
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** PAOV vector/IRQ continuity; correlated irregular/start-stop inputs and unseeded diagnostic admission; earlier720 model blockers; CCD/DRB; Link cadence and natural shutdown

### FCC-stock/S01/PAOV-IRQ-18
- **ROM:** B4CC 5007033/5269718 reconstructed; selected native and conditioned trace
- **Architecture:** HC11
- **Level:** native selected PAOV IRQ and continuous conditional boundary observation
- **Scope:** 288 cases,2208 checks,96 accepted/returned IRQs,384 wraps,180 additional coalesced wraps,zero unexpected mismatch. Two conditional 850rpm traces each58 wraps observed PAOVI clear,zero accepted,7 arms/captures. Not exact sub-instruction or physical proof.
- **Path:** profiles/FCC_STOCK_S01_PAOV_IRQ.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_PAOV_IRQ.md
- **Evidence commit:** a1a2026d6f80c7a1945d7f72f5dec1debfe12378
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** armed interval chronology and irregular cadence; unseeded admission and earlier720 FDIV blockers; CCD/DRB; Link cadence and natural shutdown

### FCC-stock/S01/PA-WINDOW-19
- **ROM:** B4CC 5007033/5269718 reconstructed; conditional admission
- **Architecture:** HC11
- **Level:** continuous conditional native execution, instrumented PAOVI windows
- **Scope:** 18 runs,2284 phase dispatches,118 closed windows (107 capture,11 cancel),98 defined FDIV,28 active wraps,18 accepted PAOV IRQ,970 background wraps. 625rpm 14/14 IRQ;650rpm ten active wraps/no IRQ;600rpm cancellations. No new defect.
- **Path:** profiles/FCC_STOCK_S01_PA_WINDOW.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_PA_WINDOW.md
- **Evidence commit:** 25ee23dfcc1ab16cb7b26b1269bffbfc455dd3eb
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** 650rpm capture/late-wrap ordering and 600rpm cancellation; irregular cadence/unseeded admission, earlier720 FDIV blockers; CCD/DRB, Link cadence, natural shutdown

### FCC-stock/S01/PA-BOUNDARY-20
- **ROM:** B4CC 5007033/5269718 reconstructed; conditional admission
- **Architecture:** HC11
- **Level:** continuous conditional execution, instruction-boundary trace
- **Scope:** 4 instrumented repetitions,512 phase dispatches,28 windows;650rpm nine pending wraps compensated and one post-snapshot wrap,12 defined FDIV;600rpm 11 cancellations at 8097 BLS raw18=CC90,3 captures,zero FDIV; no new defect
- **Path:** profiles/FCC_STOCK_S01_PA_BOUNDARY.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_PA_BOUNDARY.md
- **Evidence commit:** f67a2c12bb03c5855840aa0a02629d01cbd133ee
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** irregular/start-stop cadence and unseeded admission; earlier720 FDIV synthetic blockers; CCD/DRB, Link/DTC, natural shutdown

### FCC-stock/S01/CRANK-TRANSIENTS-21
- **ROM:** B4CC 5007033/5269718 reconstructed; conditional admission
- **Architecture:** HC11
- **Level:** continuous conditional native execution, transient candidate waveforms
- **Scope:** 10 runs,1254 phase dispatches,7806 matched RTI checks,61 closed windows,55 defined FDIV8131 pairs,2 PAOV IRQ;320 correct tail phases. 500ms quiet gap ends nonzero raw RPM559;8 runs reuse FDIV6175 conditional policy. No new confirmed defect.
- **Path:** profiles/FCC_STOCK_S01_CRANK_TRANSIENTS.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_CRANK_TRANSIENTS.md
- **Evidence commit:** 8267d4bd8b4b156c825a821ea3098c2973769411
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** longer quiet gap and actual stopped-state recovery; unseeded admission, earlier720 synthetic FDIV blockers; CCD/DRB, Link cadence and natural shutdown

### FCC-stock/S01/CRANK-STOP-22
- **ROM:** B4CC 5007033/5269718 reconstructed; conditional admission
- **Architecture:** HC11
- **Level:** continuous conditional native execution, quiet gap with no admission seeds during gap
- **Scope:** 4 runs,512 phase dispatches,128 correct tail,6298 matched RTI checks,28 windows/FDIV8131 observations; 71.7 first sampled set ~263.864ms at raw807, final gap raw251/119; running sampled ~71.2ms after resume. Not key-off or physical qualification.
- **Path:** profiles/FCC_STOCK_S01_CRANK_STOP.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_CRANK_STOP.md
- **Evidence commit:** 68bca440b6d67695d785d0ef012f7ff2ccd16618
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** unseeded diagnostic admission and earlier720 synthetic FDIV blockers; CCD/DRB and Link/DTC reconciliation; natural shutdown

### FCC-stock/S01/QUEUE-ORDER-23
- **ROM:** B4CC 5007033/5269718 reconstructed; four-family source comparison
- **Architecture:** HC11
- **Level:** static comparison and passive continuous native controls
- **Scope:** 82 normalized lines per family,328 total; four passive runs,267 full Main passes,1343 ordered checks,2290 IRQ entries,502 dispatches,zero mismatch or queue projection change. Idle queue only; prior360 admission fixtures reused. No new defect.
- **Path:** profiles/FCC_STOCK_S01_QUEUE_ORDER.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_QUEUE_ORDER.md
- **Evidence commit:** bde2a24f55771c9ceb1cdec814c5027a5174d704
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** active queue publication lifetime and protocol reachability; Link/DTC cadence and natural shutdown; unseeded crank diagnosis and earlier720 synthetic FDIV blockers

### FCC-stock/S01/QUEUE-BUSY-24
- **ROM:** B4CC 5007033/5269718 reconstructed; synthetic queue seed
- **Architecture:** HC11
- **Level:** continuous native Main/IRQ execution with synthetic queued request
- **Scope:** 16 completed,296791 grouped predicates,522 IRQ entries while pending,16 synthetic enables,64 writer entries,zero mismatch. Queue consumption only; active publication/protocol and physical timing unqualified.
- **Path:** profiles/FCC_STOCK_S01_QUEUE_BUSY.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_QUEUE_BUSY.md
- **Evidence commit:** 50c23e9ce9d2f904235de119ef818b63207bbd80
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual publication window; Link/DTC cadence and natural shutdown; unseeded crank diagnosis and earlier720 synthetic FDIV blockers

### FCC-stock/S01/QUEUE-LINK-CADENCE-25
- **ROM:** B4CC 5007033/5269718 reconstructed; abstract model plus passive Link traces
- **Architecture:** HC11
- **Level:** abstract publication contract and passive continuous native observation
- **Scope:** 198 abstract boundaries,396 predicates,54 hypothetical partial observations; four passive traces,270 Main,1528 LinkError,17 retry reload,267 DTC service,0 reporter entries; initial retry00->FF. No new confirmed defect.
- **Path:** profiles/FCC_STOCK_S01_QUEUE_LINK_CADENCE.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_QUEUE_LINK_CADENCE.md
- **Evidence commit:** 8ccaca089a818907ca823f474cb672e1654eb412
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** native active publication reachability; Link retry initialization and DTC reporter scheduling; natural shutdown; unseeded crank diagnosis and earlier720 synthetic FDIV blockers

### FCC-stock/S01/LINK-RETRY-26
- **ROM:** B4CC 5007033/5269718 reconstructed; four-family source comparison
- **Architecture:** HC11
- **Level:** source comparison and instrumented passive native observation
- **Scope:** 181 normalized lines per family,724 total. Four repeated profiles,1528 LinkError/17 reloads,1545 checks,132 transitions1->10,zero mismatch. All267 diagnostic gate entries reject low modeled battery,8 aging opportunities,zero reporter/EB.2 transitions; no raw5A0C address words in two ROMs. No confirmed defect.
- **Path:** profiles/FCC_STOCK_S01_LINK_RETRY.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_LINK_RETRY.md
- **Evidence commit:** c73855a191ec5b024e929f365fb67d4133f6c362
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** reporter reachability and qualified supply premise; natural shutdown; native CCD/DRB publication; unseeded crank diagnosis and earlier720 synthetic FDIV blockers

### FCC-stock/S01/LINK-SUPPLY-27
- **ROM:** B4CC 5007033/5269718 reconstructed; native ADC supply premise
- **Architecture:** HC11
- **Level:** opt-in ADC model and continuous native observations
- **Scope:** 8 runs,1000 phase dispatches,848 gate observations,424 admitted/424 rejected;10536 conversions,40 aborts,zero early reads. No reporter or EB.2 transition; default147 retained. No confirmed new defect.
- **Path:** profiles/FCC_STOCK_S01_LINK_SUPPLY.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_LINK_SUPPLY.md
- **Evidence commit:** 5d13d79bc4030384d39bf360e1eb009f4c0be0ec
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** reporter exhaustive reachability and physical supply/companion qualification; continuous natural running-to-key-off/heater/reset; native CCD/DRB publication; unseeded crank diagnosis and earlier720 synthetic FDIV blockers

### FCC-stock/S01/RUNNING-KEYOFF-28
- **ROM:** B4CC 5007033/5269718 reconstructed; synthetic ADC/key input
- **Architecture:** HC11
- **Level:** continuous candidate running to ordinary key-off and native retained rekey
- **Scope:** 4 completed,512 dispatches,128 correct tail,4173 matched RTI checks,4 matching RAM sums and warm markers; native heater entry rejects runtime0, battery190/status80/80. No direct admission seed, no EEPROM writes. No confirmed new defect.
- **Path:** profiles/FCC_STOCK_S01_RUNNING_KEYOFF.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RUNNING_KEYOFF.md
- **Evidence commit:** 243ba1607e87a6ae821b788dee42674d5c4d8c4f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** runtime accumulation and qualified heater admission; continuous qualified heater/save/reset; native CCD/DRB publication; unseeded crank diagnosis and earlier720 synthetic FDIV blockers; physical qualification

### FCC-stock/S01/RUNTIME-29
- **ROM:** B4CC 5007033/5269718 reconstructed; four-family source comparison
- **Architecture:** HC11
- **Level:** selected native counter matrix and unseeded continuous accumulation
- **Scope:** 2880 selected cases/25920 checks,zero mismatch; two unseeded 24-cycle profiles,624 Main entries,762 phase dispatches,one native runtime0->1 each. CC96=70h both, nominal308s not full measurement; no new confirmed defect.
- **Path:** profiles/FCC_STOCK_S01_RUNTIME.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RUNTIME.md
- **Evidence commit:** b074540ada596a8cedca4ebd23714a773c7e54af
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** conditional runtime-boundary-to-qualified-heater composition; full natural 112-wrap runtime; native CCD/DRB publication; unseeded crank diagnosis and earlier720 synthetic FDIV blockers; physical qualification

### FCC-stock/S01/RUNTIME-HEATER-30
- **ROM:** B4CC 5007033/5269718 reconstructed; one explicit runtime/counter seed
- **Architecture:** HC11
- **Level:** conditional continuous native runtime-to-heater admission
- **Scope:** 4 completed,512 dispatches,128 correct tail,3626 RTI checks,6284 ADC conversions,20 aborts,zero early reads/EEPROM writes; native runtime111 rejects and112 admits both ROMs. No new confirmed defect.
- **Path:** profiles/FCC_STOCK_S01_RUNTIME_HEATER_BOUNDARY.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RUNTIME_HEATER_BOUNDARY.md
- **Evidence commit:** 42c31d561622a29a0c2585c0bf5c0885afd02a6a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** continuous admitted heater/save/rekey; full natural 112-wrap runtime; native CCD/DRB publication; unseeded crank diagnosis and earlier720 synthetic FDIV blockers; physical qualification

### FCC-stock/S01/RUNNING-HEATER-31
- **ROM:** B4CC 5007033/5269718 reconstructed; one runtime/counter seed and synthetic ADC/ACK/key
- **Architecture:** HC11
- **Level:** continuous conditional running/admitted heater/retained rekey and native DTC bitmap witness
- **Scope:** 4 complete,512 dispatches,128 correct tail,19251 RTI,15617 heater OC1,7284 COP pairs,6356 ADC conversions,20 aborts,zero early reads/EEPROM writes; four valid retained sums and warm rekey. 0139.4 set at5BA9 before heater and retained. No new confirmed defect.
- **Path:** profiles/FCC_STOCK_S01_RUNNING_HEATER_REKEY.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_RUNNING_HEATER_REKEY.md
- **Evidence commit:** a8a45b9757c457f207ef968f1941020bf4cb9597
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** native DTC caller/descriptor/count and competing reader lifetime; full natural 112-wrap runtime; F03 long uncompressed heat/cool timeout; native CCD/DRB publication; unseeded crank diagnosis and earlier720 synthetic FDIV blockers; physical qualification

### FCC-stock/S01/DTC-PRODUCER-32
- **ROM:** B4CC 5007033/5269718 reconstructed; optional runtime seed and synthetic ASD read overlay
- **Architecture:** HC11
- **Level:** native pre-key-off non-emission DTC producer and paired feedback controls
- **Scope:** 8 complete,1024 dispatches,256 correct tail,6256 RTI,110 DTC entries; four native D643 code42 0139.4 stores I=0, zero count stores or publishing IRQ; high ASD feedback eliminates D643 and bitmap change. No new confirmed defect.
- **Path:** profiles/FCC_STOCK_S01_DTC_PRODUCER.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_DTC_PRODUCER.md
- **Evidence commit:** 8986d7c6f7c82039e4c2c942fd2b132ff282ccff
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** native matured emission DTC count-before-bitmap and competing reader lifetime; native CCD/DRB publication; full natural 112-wrap runtime; unseeded crank diagnosis and earlier720 synthetic FDIV blockers; F03 long uncompressed timeout and physical qualification

### FCC-stock/S01/DTC-EMISSION-33
- **ROM:** B4CC 5007033/5269718 reconstructed; synthetic ASD/injector feedback, no runtime/DTC seed
- **Architecture:** HC11
- **Level:** continuous native emission DTC maturation and actual unmasked publication interval
- **Scope:** 6 complete,3840 dispatches,192 correct tail,23142 RTI,3104 monitor visits,345 DTC calls; 4 mature P0201/P0204 count-before-bitmap windows8E, pass controls zero. No competing ISO/DRB reader or new confirmed defect.
- **Path:** profiles/FCC_STOCK_S01_DTC_EMISSION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_DTC_EMISSION.md
- **Evidence commit:** 298da3386ee92f380a6729f44e701d204d576271
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** phase-controlled TOC1 admission and actual ISO service03 competing reader lifetime; native CCD/DRB publication; full natural112-wrap runtime; unseeded crank diagnosis and earlier720 synthetic FDIV blockers; F03 long uncompressed timeout and physical qualification

### FCC-stock/S01/DTC-IRQ-34
- **ROM:** B4CC 5007033/5269718 reconstructed; synthetic ASD/injector feedback, no runtime/DTC seed, simulated TOC1 compare-phase override
- **Architecture:** HC11
- **Level:** continuous emission DTC maturation with phase-controlled timer arbitration and actual ISR/RTI
- **Scope:** 12 complete,7680 dispatches,384 correct tail,46284 RTI;8 accepted in-window IRQ,4 late controls;8E windows extended to718/721/959/720E; ISO1ABA->1B77, no target DTC reads or DRB entry; no new confirmed firmware defect.
- **Path:** profiles/FCC_STOCK_S01_DTC_IRQ.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_S01_DTC_IRQ.md
- **Evidence commit:** c6d1031af89f42282ee4ac81119f3485c6c9035d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** actual ISO/SCI session progression and service03 competing reader lifetime; unmodified compare phase reachability; native CCD/DRB publication; full natural112-wrap runtime; unseeded crank diagnosis and earlier720 synthetic FDIV blockers; F03 long uncompressed timeout and physical qualification

### FCC-stock/S01/F04-ASD-VARIANT-DESCRIPTOR-INVENTORY
- **ROM:** 17 stock calibration declarations
- **Architecture:** HC11
- **Level:** Independent documentary PASS for 17 source identities and 68 selected declarations; no native execution
- **Scope:** Coordinator retrieved all 17 exact calibration files from pinned FCC revision; every Git blob matched. CONFIG2_ConfigurationFlags2 and three exact descriptor byte strings per variant matched and occurred once in the selected declarations: 16 CONFIG2=80, 5013113 CONFIG2=20; analog descriptors 34 with bit7 clear, digital descriptors 17 with bit7 set. 5013113 distinct analog descriptor class independently established. Alternate table addresses/contents are owner-reported, not independently decoded in this pass. No ROM rebuild, physical behavior, calibration edit or runtime qualification.
- **Path:** profiles/FCC_STOCK_GROUP02_INTAKE_20261211.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_GROUP02_INTAKE_20261211.md
- **Evidence commit:** ce5829ce11b500e4ef1beef635d9efc948219754
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Actual primary intake archive and full variant runtime qualification; F02/F03/F04/S01 OPEN

### FCC-stock/S01/F04-ASD-5013113-LIFECYCLE
- **ROM:** 5013113 B559 reconstructed stock reference
- **Architecture:** HC11
- **Level:** Owner-reported CONDITIONAL PASS; coordinator verified referenced common core/timing Git blob pins and calibration source pins; later recovered original archive and manifest verified in recorded coordinator intake; conditional scope unchanged
- **Scope:** Owner reports 8 directed composites, 665 runner checks and 1135 audit checks, exit 0/0, 134159 instructions and 541174 E cycles; 128 correct alternate table selections, 96 reporter entries without diagnostic mutation, 32 in-range calls without reporter, 96 digital calls, four DTC42 publications and eight save/rekey paths. Reconstructed 60928-byte image reported matching manifest SHA-256 1fa8a490568ae18c3e1954cd97a9472cb4651ba6dd0520470ca782eebc0740d8; no independent image rehash or fresh assembly. Directed seeded inputs, synthetic caller and RAM copy to fresh epoch, no continuous engine/shutdown, physical EEPROM or IRQ arbitration. Not evidence of natural runtime producer admission.
- **Path:** profiles/FCC_STOCK_F04_ASD_5013113_LIFECYCLE_20261212.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_F04_ASD_5013113_LIFECYCLE_20261212.md
- **Evidence commit:** ce5829ce11b500e4ef1beef635d9efc948219754
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Dynamic ADC interface, natural runtime/admission, continuous producer/IRQ lifetime; F04/S01 OPEN

### FCC-stock/S01/F04-B4F3-COOL-IRQ-PROVENANCE
- **ROM:** 5269709 B4F3
- **Architecture:** HC11
- **Level:** Owner-reported CONDITIONAL PASS for retirement/increment provenance; original raw observer FAIL retained; later recovered original archive and manifest verified in recorded coordinator intake; conditional scope unchanged
- **Scope:** Owner reports exact repeat of one existing B4F3 Cool trajectory with added observations: original and repeated runners exit 1, 28/29 checks (counterOrder FAIL), separate audit exit 0, 2318/2318. Reported 37409403 repeated instructions, 117300502 E cycles, 30617 balanced IRQ/RTI, 562 pre-arbitration observations versus 561 retired observations, 562 stores including initial FFFF. The duplicate 232 observation is attributed to IRQ admission before foreground retirement; one actual 232-to-233 publication, no confirmed firmware defect. Narrow actual-retirement scope conditional on raw evidence; do not relabel original strict predicate as PASS. No new unique trajectory or physical qualification.
- **Path:** profiles/FCC_STOCK_F04_B4F3_COOL_IRQ_PROVENANCE_20261212.md
- **Moved to:** DDex89/neon-fcc-firmware:research/profiles/FCC_STOCK_F04_B4F3_COOL_IRQ_PROVENANCE_20261212.md
- **Evidence commit:** ce5829ce11b500e4ef1beef635d9efc948219754
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Dynamic ADC, natural runtime-to-heater qualification, F02/F04/S01 OPEN

### FCC-stock/S01/F02-B4CC-DTC-RESIDUAL-APPLICABILITY-20261214
- **ROM:** B4CC 5007033/5269718; B4C2/B4F3/B559 comparison sources
- **Architecture:** HC11
- **Level:** Scoped static source distinction independently confirmed; owner documentary inventory readback
- **Scope:** Four pinned FCC Main source blobs matched. The named direct EMR call is absent in B4CC and present in the other three reviewed sources. This is a direct-call distinction, not global reachability. Owner archive directory inventory reports 158 entries and no matching B4CC lifecycle report by filename; coordinator did not reopen that archive in this cycle. No new ROM rehash or execution.
- **Path:** profiles/FCC_STOCK_F02_B4CC_DTC_RESIDUAL_APPLICABILITY_20261214.md
- **Evidence commit:** 79cc4e03e15adfdc9f82b5afa5ae3ccb90712278
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** B4CC DTC63 auto-clear and recurrence primary lifecycle evidence; Other routes/global applicability, class-A remainder archive, B4F3 strict ADC discrepancy; F02/S01 and physical qualification

### FCC-F03-B4CC-HEAT-ORIGINAL-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner native scoped PASS; exact original archive remote pending
- **Scope:** Two heat runs and prior two cooling runs on 5007033/5269718, no new unique scenario definitions. Natural lifecycle and physical validation OPEN.
- **Path:** profiles/FCC_STOCK_F03_HEAT_AND_F04_ORIGINAL_ADC_ACCEPTANCE_20261216.md
- **Evidence commit:** 5e39fb427989324cb0e2e97c367f1cb1e794d2c2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-B4F3-FINITE-ADC-ACCEPTANCE-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner native scoped original CPU compatibility PASS
- **Scope:** One historical 5269709 scenario, three configurations repeated; direct wrapper, not full unified stock. Preserve conditional FDIV assumption and expected packet rejects.
- **Path:** profiles/FCC_STOCK_F03_HEAT_AND_F04_ORIGINAL_ADC_ACCEPTANCE_20261216.md
- **Evidence commit:** 5e39fb427989324cb0e2e97c367f1cb1e794d2c2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-UNIFIED-ADC-EVENT-REPLAY-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner native host-event replay PASS
- **Scope:** Four configurations over one saved sequence; no CPU execution. Synthetic variable rows, packet/slot policies distinct.
- **Path:** profiles/FCC_STOCK_F04_UNIFIED_ADC_EVENT_REPLAY_20261216.md
- **Evidence commit:** 5e39fb427989324cb0e2e97c367f1cb1e794d2c2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-UNIFIED-STARTUP-BLOCKERS-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner bounded native diagnostic; full stock OPEN
- **Scope:** Two SCI/COP contract blockers under synthetic CONFIG hypotheses, actual target CONFIG unknown. No guard bypass.
- **Path:** profiles/FCC_STOCK_F04_UNIFIED_STARTUP_BLOCKERS_20261216.md
- **Evidence commit:** 5e39fb427989324cb0e2e97c367f1cb1e794d2c2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-CROSS-FAMILY-STARTUP-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner scoped native diagnostic; coordinator runner SHA256 PASS
- **Scope:** Both known SCI/COP model boundaries reproduced on four sampled family representatives including earlier B4F3. Actual CONFIG unknown; full stock integration OPEN.
- **Path:** profiles/FCC_STOCK_F04_CROSS_FAMILY_STARTUP_20261216.md
- **Evidence commit:** 7814127d1dbffc6063c9f8e132f9a1f0ec908b45
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-LEGACY-STARTUP-CONTRACT-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner bounded native observation PASS; independent runner hash PASS
- **Scope:** Four representatives, repeat pairs; all selected register accesses backing-memory fallback, not validated peripheral semantics. No CONFIG access observed; actual CONFIG unknown. Full Unified startup OPEN.
- **Path:** profiles/FCC_STOCK_F04_LEGACY_STARTUP_CONTRACT_20261216.md
- **Evidence commit:** af2da19b04b28fbd291b0739081b54727b4973b6
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-SPI-RETAINED-READ-BOUNDARY-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner scoped isolated fixture diagnosis; independent runner/stdout hashes PASS
- **Scope:** 48 additional retained-read accesses in legacy backing-memory journals; nominal fixture admits second read, router/unified reject under tested scope. Prospective interface requirement, not third observed stock CPU stop or physical SPI semantics.
- **Path:** profiles/FCC_STOCK_F04_SPI_RETAINED_READ_BOUNDARY_20261217.md
- **Evidence commit:** bb27b99a8abd0ad737336dddd99c91b3d419f7f7
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-ADC-READINESS-CANDIDATE-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner independent native saved-event replay PASS
- **Scope:** Baseline/candidate reset and unified A/B exact historical outputs; descriptive script runtime 15.01x/20.03x, not full CPU speedup. Both owners recommend coordinated adoption; shared pins unchanged at inspected heads.
- **Path:** profiles/FCC_STOCK_F04_ADC_READINESS_CANDIDATE_20261217.md
- **Evidence commit:** c79312bd9c7a44b15c3b76cb92eca350bfdbb3f0
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-ALL-ROM-ADC-COLD-MATRIX-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner scoped native PASS; independent runner and aggregate SHA256
- **Scope:** 17 exact ROMs in three direct ADC configurations, two repeats; 13 additional ROM scenario definitions relative to four prior Legacy cold prefixes; 102 runs not 102 unique trajectories. Does not use optimized shared reset wrapper or qualify Unified stock.
- **Path:** profiles/FCC_STOCK_F04_ALL_ROM_ADC_COLD_MATRIX_20261217.md
- **Evidence commit:** cd11428360b97a35f80bbab2dc50acd0142a1578
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-ALL-ROM-ADC-VARIABLE-COLD-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner scoped native PASS; documentary readback
- **Scope:** 17 exact originals x two variable-input direct ADC policies x A/B; separate synthetic stimulus from fixed matrix. Raw ZIP separately delivered, not remote-verified here. Full Unified OPEN.
- **Path:** profiles/FCC_STOCK_F04_ALL_ROM_ADC_VARIABLE_COLD_20261217.md
- **Evidence commit:** db20fe9c2f527226985a2f368f24ced72b13dd1a
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-COMBINED-ADC-SPI-CANDIDATE-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner native Node host-event PASS
- **Scope:** Isolated SPI-only and combined candidate; synthetic host-event replay, no new stock CPU trajectories. Three source blobs match G06 combined candidate. Prior references repeated.
- **Path:** profiles/FCC_STOCK_F04_COMBINED_ADC_SPI_CANDIDATE_20261217.md
- **Evidence commit:** 5808ac33173b59b1b262d6785c136237b9e8c4ed
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F04-COP-CANDIDATE-PREFIX-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner bounded diagnostic native PASS
- **Scope:** Four exact original representatives, synthetic CONFIG hypotheses and explicit COP opt-in. SCI BAUD guard still stops; no actual CONFIG or disabled silicon semantics.
- **Path:** profiles/FCC_STOCK_F04_COP_CANDIDATE_PREFIX_20261217.md
- **Evidence commit:** d051af083c5af78d704323930b430498b7d84190
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F03-F04-EVIDENCE-PUBLICATION-QUEUE-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner local integrity and transport fixture PASS; remote binary publication PENDING
- **Scope:** 13 local originals verified by owner, six isolated publisher tests, real publication not established.
- **Path:** profiles/FCC_STOCK_F03_F04_EVIDENCE_PUBLICATION_QUEUE_20261217.md
- **Evidence commit:** d051af083c5af78d704323930b430498b7d84190
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### FCC-F03-F04-EVIDENCE-PUBLICATION-CLOSURE-20261217
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** transport — scoped owner evidence read back
- **Scope:** 13 previously queued original archives; Close transport only; no new test.
- **Path:** profiles/evidence_recovery/20261217/group02/FCC02_PUBLICATION_RECEIPT.json
- **Evidence commit:** 151098e0a5bf60a682ccdd7bf6e0e3e9a06e18dc
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### FCC-F04-ALL-ROM-SCI-BOUNDARY-20261217
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** 17 exact original ROMs on isolated combined candidate; Bounded prefix; no physical/config/startup qualification.
- **Path:** profiles/FCC_STOCK_F04_ALL_ROM_SCI_BOUNDARY_AND_PUBLICATION_20261217.md
- **Evidence commit:** 151098e0a5bf60a682ccdd7bf6e0e3e9a06e18dc
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### FCC-F04-ALL-ROM-COP-MATRIX-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** 17 exact ROMs, four explicit COP config/policy modes; Isolated COP candidate; no stable promotion.
- **Path:** profiles/FCC_STOCK_F04_ALL_ROM_COP_MATRIX_20261218.md
- **Evidence commit:** 151098e0a5bf60a682ccdd7bf6e0e3e9a06e18dc
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### FCC-F04-ALL-ROM-SCI-SPI-BOUNDARY-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** 17 ROMs, eight explicit CONFIG/COP/SCI policy combinations; No actual driver reply or silicon timing.
- **Path:** profiles/FCC_STOCK_F04_ALL_ROM_SCI_SPI_BOUNDARY_20261218.md
- **Evidence commit:** 151098e0a5bf60a682ccdd7bf6e0e3e9a06e18dc
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### FCC-F04-ALL-ROM-LINK-PPROG-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** 17 ROMs, endpoint matrix and exhaustive first hypothetical SPI reply through Link timeout; No actual peer/EEPROM programming; D03 separately closed, not new credit.
- **Path:** profiles/FCC_STOCK_F04_ALL_ROM_LINK_PPROG_20261218.md
- **Evidence commit:** 151098e0a5bf60a682ccdd7bf6e0e3e9a06e18dc
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### FCC-F04-LINK-TWO-20261219
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** bounded diagnostic
- **Scope:** 17 ROMs. 4930 combinations, 10064 executions including repeats. Two notifications only.
- **Path:** profiles/FCC_STOCK_F04_ALL_ROM_LINK_TWO_NOTIFICATION_20261219.md
- **Evidence commit:** 76d5d3ddee19d47cd4c2ba505c444d50752e76dc
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### FCC-F04-PPROG-RETRY-20261219
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** bounded diagnostic
- **Scope:** 17 ROMs. 9588 executions including repeats. Idle zero and second request boundary only.
- **Path:** profiles/FCC_STOCK_F04_ALL_ROM_PPROG_RETRY_20261219.md
- **Evidence commit:** 76d5d3ddee19d47cd4c2ba505c444d50752e76dc
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### FCC-F04-SEED05-20261220
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** bounded diagnostic
- **Scope:** Alternate initializer separate. Reset counter 00 FF FE. No seed 05 observed through third refusal.
- **Path:** profiles/FCC_STOCK_F04_SEED05_20261220.md
- **Evidence commit:** 76d5d3ddee19d47cd4c2ba505c444d50752e76dc
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

## HC11-emulator (56)

### HC11-G6-COP-SERVICE-20261209
- **ROM:** Synthetic HC11E fixtures; no production ROM
- **Architecture:** HC11
- **Level:** Historical native evidence recovered; stdout SHA-256 independently matched; full reproducibility pending
- **Scope:** 36 isolated +24 integration cases; 570 isolated, 392 integration, 11696 reused checks; publication reports 19/19 source blob and size matches. No new runtime or unique coverage; historical counts only.
- **Path:** validation/hc11_group06_2026-12-09/cop_service/PUBLICATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-09/cop_service/PUBLICATION.md
- **Evidence commit:** e10af905aba9da145b37f555dc4942549436976e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Original ZIP and independent repeat stdout/stderr; independent source SHA verification

### HC11-G6-COP-WAIT-RESET-20261209
- **ROM:** Synthetic HC11E fixtures; no production ROM
- **Architecture:** HC11
- **Level:** Historical native evidence recovered; stdout SHA-256 independently matched; full reproducibility pending
- **Scope:** 12 isolated +5 integration, 5 reset handoffs, 60 reused checks; two of four source paths missing. No new runtime or unique coverage; historical counts only.
- **Path:** validation/hc11_group06_2026-12-09/cop_wait_reset/PUBLICATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-09/cop_wait_reset/PUBLICATION.md
- **Evidence commit:** e10af905aba9da145b37f555dc4942549436976e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Original ZIP/report, two exact standalone source files, stderr

### HC11-G6-BPROT-READONLY-20261210
- **ROM:** Synthetic HC11E fixtures; no production ROM
- **Architecture:** HC11
- **Level:** Historical native evidence recovered; stdout SHA-256 independently matched; full reproducibility pending
- **Scope:** 768 register, 64 map and 64 integration cases; publication reports 25/42 source blob matches, 14 missing, 3 different. Repeats and reused checks excluded. No new runtime or unique coverage; historical counts only.
- **Path:** validation/hc11_group06_2026-12-10/bprot_readonly/PUBLICATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-10/bprot_readonly/PUBLICATION.md
- **Evidence commit:** e10af905aba9da145b37f555dc4942549436976e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Original ZIP/stderr, historical source copies and external pins

### HC11-G6-EEPROM-EVENT-20261210
- **ROM:** Synthetic HC11E fixtures; no production ROM
- **Architecture:** HC11
- **Level:** Historical native evidence recovered; stdout SHA-256 independently matched; full reproducibility pending
- **Scope:** 72 isolated, 48 integration cases; publication reports 25/44 source matches, 16 missing, 3 different. Trial and repeated runs excluded. No new runtime or unique coverage; historical counts only.
- **Path:** validation/hc11_group06_2026-12-10/eeprom_event/PUBLICATION.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-10/eeprom_event/PUBLICATION.md
- **Evidence commit:** e10af905aba9da145b37f555dc4942549436976e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Original ZIP/stderr, historical source copies; physical EEPROM semantics

### HC11-G6-COP-WAIT-RESET-REQUAL-20261211
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** New scoped native requalification; all eight manifest source/output hashes and four source Git blobs verified, no coordinator rerun
- **Scope:** Replacement implementation, not original historical source recovery. Two final exit-0 runs with identical stdout and empty stderr; trial excluded. Each run: 12 isolated cases, five integration cases, five explicit host-dispatched resets, 15 instructions, 2850755 WAIT E cycles, 269 assertions (61 isolated,75 integration,115 reused clock,18 guard). Overlaps historical HC11-G6-COP-WAIT-RESET-20261209; do not add counts. No autonomous reset arbitration, physical device, stock ROM, CONFIG inference, watchdog service or oscillator timing claim.
- **Path:** validation/hc11_group06_2026-12-11/cop_wait_reset_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-11/cop_wait_reset_requal/REPORT.md
- **Evidence commit:** 4016eb4a351407f4de7a806a42f396f58d46a589
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Original specialized source files for historical COP WAIT RESET; Independent autonomous reset arbitration and physical validation

### HC11-G6-BPROT-READONLY-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified published source SHA-256/Git blobs, final output hashes and manifest summary; no rerun
- **Scope:** 768 register, 64 map and 64 CPU integration scenarios; 4064 instructions, 64 resets, 12416 E cycles. Normal-mode fixed-base read-only 512-byte overlay, externally seeded CONFIG, instruction-end first-write fixture policy. Not programming, physical retention, subcycle behavior, special modes or full peripheral composition. Replacement qualification, not recovery of original historical sources. Two final exit-0 runs, byte-identical stdout, empty stderr; trials excluded. Summary assertion groups independently summed, diagnostic state hashes not recomputed. No additive unique coverage.
- **Path:** validation/hc11_group06_2026-12-12/bprot_readonly_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/bprot_readonly_requal/REPORT.md
- **Evidence commit:** 343af647a879467a687b5309a87b8f40f9b680a2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical specialized original source recovery and parity remain separate; G6/G7 PARTIAL; G8 input pending; G9 physical deferred

### HC11-G6-EEPROM-EVENT-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified published source SHA-256/Git blobs, final output hashes and manifest summary; no rerun
- **Scope:** 72 isolated and 48 integration scenarios; 1056 instructions, 3120 E cycles, 48 resets; 16 completed, 24 interrupted, 8 unscheduled. Host-selected synthetic byte outcomes and read-only mapping, admission protection only; no PPROG programming, later protection changes, brownout or physical persistence. Replacement qualification, not recovery of original historical sources. Two final exit-0 runs, byte-identical stdout, empty stderr; trials excluded. Summary assertion groups independently summed, diagnostic state hashes not recomputed. No additive unique coverage.
- **Path:** validation/hc11_group06_2026-12-12/eeprom_event_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/eeprom_event_requal/REPORT.md
- **Evidence commit:** 343af647a879467a687b5309a87b8f40f9b680a2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical specialized original source recovery and parity remain separate; G6/G7 PARTIAL; G8 input pending; G9 physical deferred

### HC11-G6-G7-UNIFIED-IRQ-RESET-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified published source SHA-256/Git blobs, final output hashes and manifest summary; no rerun
- **Scope:** 16 unique scenario rows and 7664 row E cycles independently summed; 3440 steps, 16 resets/IRQ/RTI. Four explicit host reset causes, two timer divisors, two prior I-mask states; old OC1/OC3 epoch isolation and new timer comparison. Timer-only replacement; no full peripheral composition, automatic reset arbitration or physical timing. Replacement qualification, not recovery of original historical sources. Two final exit-0 runs, byte-identical stdout, empty stderr; trials excluded. Summary assertion groups independently summed, diagnostic state hashes not recomputed. No additive unique coverage.
- **Path:** validation/hc11_group06_2026-12-12/unified_irq_reset_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/unified_irq_reset_requal/REPORT.md
- **Evidence commit:** 343af647a879467a687b5309a87b8f40f9b680a2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical specialized original source recovery and parity remain separate; G6/G7 PARTIAL; G8 input pending; G9 physical deferred

### HC11-G6-G7-SAME-STACK-RESET-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified published source SHA-256/Git blobs, final output hashes and manifest summary; no rerun
- **Scope:** 32 scenarios, 4640 instructions, 11336 E cycles, 32 old IRQs/resets/new IRQs/RTIs. Same logical stack reuse following actual SEI/LDS startup, host reset at completed instruction boundaries; CPU/timer only. Full rows not emitted; no EEPROM retention, asynchronous reset or automatic arbitration. Replacement qualification, not recovery of original historical sources. Two final exit-0 runs, byte-identical stdout, empty stderr; trials excluded. Summary assertion groups independently summed, diagnostic state hashes not recomputed. No additive unique coverage.
- **Path:** validation/hc11_group06_2026-12-12/same_stack_reset_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/same_stack_reset_requal/REPORT.md
- **Evidence commit:** 343af647a879467a687b5309a87b8f40f9b680a2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical specialized original source recovery and parity remain separate; G6/G7 PARTIAL; G8 input pending; G9 physical deferred

### HC11-G6-G7-RESET-IN-ISR-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified published source SHA-256/Git blobs, final output hashes and manifest summary; no rerun
- **Scope:** 32 unique scenario rows and 11592 row E cycles independently summed; 4688 instructions, 32 old IRQs/resets/new IRQs/RTIs. Separate stack after host reset, read-only synthetic storage retention, timer isolation. No full historical peripheral composition, nested IRQ, automatic arbitration, actual ROM or physical persistence. Replacement qualification, not recovery of original historical sources. Two final exit-0 runs, byte-identical stdout, empty stderr; trials excluded. Summary assertion groups independently summed, diagnostic state hashes not recomputed. No additive unique coverage.
- **Path:** validation/hc11_group06_2026-12-12/reset_in_isr_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/reset_in_isr_requal/REPORT.md
- **Evidence commit:** 343af647a879467a687b5309a87b8f40f9b680a2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical specialized original source recovery and parity remain separate; G6/G7 PARTIAL; G8 input pending; G9 physical deferred

### HC11-FCC-UNIFIED-PROFILE-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified published source SHA-256/Git blobs, final output hashes and manifest summary; no rerun
- **Scope:** Eight unique scenario rows and 51176 row E cycles independently summed; 25184 instructions, eight resets, 16 completed and eight interrupted ordinary SPI transfers, four completed/four interrupted synthetic EEPROM events. CPU/timer/SCI/SPI/ADC/OPTION/CONFIG/COP/BPROT/storage composition. Ordinary SPI peer replaces missing historical FCC Link adapter, no protocol parity. Declarative profile/test, not production API. Owner reports initial failed COP timing expectation corrected, subsequent trial passed; both excluded. No actual ROM, automatic COP reset, IRQ admission, SCI RX, PPROG, GPIO or electrical qualification. Replacement qualification, not recovery of original historical sources. Two final exit-0 runs, byte-identical stdout, empty stderr; trials excluded. Summary assertion groups independently summed, diagnostic state hashes not recomputed. No additive unique coverage.
- **Path:** validation/hc11_group06_2026-12-12/unified_profile_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/unified_profile_requal/REPORT.md
- **Evidence commit:** 343af647a879467a687b5309a87b8f40f9b680a2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical specialized original source recovery and parity remain separate; G6/G7 PARTIAL; G8 input pending; G9 physical deferred

### HC11-G7-FCC-LINK-BYTE-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified source SHA-256/Git blobs, FCC reference blobs, final output hashes and all scenario row totals; no rerun
- **Scope:** Logical Link byte fixture, not recovered historical original. 32 unique integrated CPU scenarios: 24 two-byte successes and eight first-byte timeouts; 48 CPU-driven bytes, 5304 instructions, 13408 E cycles, 5834 categorized assertions per final run independently summed. Owner reports 24 isolated overlay cases and one separate direct serviced byte; individual overlay rows not emitted. Two final exit-0 runs, identical stdout and empty stderr, trial excluded. No second-peer routing, second-byte timeout cleanup, actual LinkError, complete frame semantics, active SCI/COP behavior, IRQ admission, actual stock ROM, physical I/O or silicon timing. No additive unique coverage.
- **Path:** validation/hc11_group06_2026-12-12/fcc_link_byte_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/fcc_link_byte_requal/REPORT.md
- **Evidence commit:** 4a83e65a10a998d864357e3b1320f33653e7c873
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical original fixture recovery and parity; FCC SPI routing and cleanup; G6/G7 PARTIAL; G8 input pending; G9 physical deferred

### HC11-G7-FCC-SPI-ROUTE-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified 16 source SHA-256/Git blobs, four FCC reference blobs, four final output hashes and integrated scenario row totals; no rerun
- **Scope:** Independent synthetic ordinary selected master SPI routing requalification, not recovered historical original. 16 isolated cases (32 direct transfers), 32 distinct integrated CPU scenarios (128 CPU transfers), 8640 instructions, 19776 E cycles, 9664 categorized assertions per final run. Two final exit-0 runs, identical stdout, empty stderr; trial excluded. Counts 496 isolated, 144 guards, 352 composition, 8672 clock; clock predicates count vector equality per instruction, plus final elapsed comparison. Independent peer queues and serviced completion ownership only; guard policies not physical hardware characterization. No Link READY/strobe/frame/cleanup composition, active-transfer reset, actual ROM, physical I/O or silicon timing qualification. No additive unique coverage.
- **Path:** validation/hc11_group06_2026-12-12/fcc_spi_route_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/fcc_spi_route_requal/REPORT.md
- **Evidence commit:** 4c03da5d76c86fabcda5c126e6df682a5c8e7e15
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical original recovery and parity; Link frame, handshake, cleanup and reset during active transfer; G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED

### HC11-G7-FCC-LINK-FRAME-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator verified 17 source pins (15 exact previously verified SHA-256/blob pairs reused, two newly hashed), three FCC reference blobs, four output hashes and 46 history row totals; no rerun
- **Scope:** Synthetic host-delimited Link records using shared SPI routing; 46 distinct policy/history pairs, four distinct program fixture digests, 110 attempts, 286 Link bytes, 13926 instructions, 39660 E cycles. Owner summary reports 64 accepted, 40 timeouts, four bad checksums, two bad headers, two retry rollovers, 46 driver bytes; individual outcome rows not emitted. 1230 frame + 46 guard + 13926 clock predicates = 15202 per final run, two exit-0 runs identical stdout and empty stderr, trial and assembly helper checks excluded. Historical 60356 repeated assertions documentary only; 30404 new repeated assertions not additive unique coverage. No stock command semantics, actual LinkError dummy read, physical companion reset, hardware timing, active ADC/SCI/COP or IRQ integration. Strict unowned SPDR read rejects; cleanup remains separate. Zero suffix checked in synthetic RAM, not arbitrary prefilled memory. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED; S01 C01 OPEN.
- **Path:** validation/hc11_group06_2026-12-12/fcc_link_frame_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/fcc_link_frame_requal/REPORT.md
- **Evidence commit:** 918abb1a8df0266533eb4498a459c96c143d5421
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical replay/parity not established; LinkError cleanup and physical reset outside scope; G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED

### HC11-G7-FCC-LINK-FRAME-CLEANUP-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator verified 18 source pins (16 previously verified exact SHA-256/blob pairs reused, two newly hashed), six output hashes, strict regression runner and exact prior stdout blob, and summary arithmetic; no rerun
- **Scope:** Restricted host-authorized idle unowned discard contract; authorization by synthetic instruction PC in test, not generic taint tracking. Owner reports 92 histories (46 witness pairs), 220 attempts, 128 accepted, 80 timeouts, eight bad checksums, four bad headers, 572 Link bytes, 92 cleanup reads including 52 unknown, four retry reloads, 26564 instructions and 76008 E cycles. Individual history rows not published, diagnostic digest only. Categorized total 2276 frame + 415 cleanup + 93 guards + 26564 clock = 29348 per final run; two identical exit-0 runs, empty stderr; exploratory and assembler helper checks excluded. Strict prior Frame replay 15202 checks exact prior stdout; repeated not incremental. No driver exchange, actual ROM, real LinkError, physical companion reset, active or pending transfer cleanup, full 256-witness sweep or hardware. Historical counts documentary, original archive not independently verified. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED; S01 C01 OPEN.
- **Path:** validation/hc11_group06_2026-12-12/fcc_link_frame_cleanup_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/fcc_link_frame_cleanup_requal/REPORT.md
- **Evidence commit:** 567f808c2ca79b5b1a78a41b42c06e6b2b276195
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Historical archive and parity not independently verified; actual LinkError, active-transfer cleanup and full witness sweep outside scope; G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED

### HC11-G7-FCC-STARTUP-PROFILE-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified 20 source SHA-256/Git blob pins, four final output hashes, FCC reference blob and summary arithmetic; no rerun
- **Scope:** Selected reconstructed startup writes, offline synthetic CPU, not complete ROM boot. Two identical exit-0 runs, empty stderr. Diagnostic digest only; individual scenario histories not published. Historical original package and unique coverage not independently established; no additive global coverage. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED; S01 C01 OPEN.
- **Path:** validation/hc11_group06_2026-12-12/fcc_startup_profile_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/fcc_startup_profile_requal/REPORT.md
- **Evidence commit:** 94fcae6b9fb36b0b5003399b63eefe2a108fdb6f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Complete actual ROM boot, full register mapping, warm RAM, active SCI and integrated Link/cleanup composition; G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED

### HC11-G7-SPI-UNKNOWN-CLEANUP-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native synthetic PASS; coordinator independently verified 16 source SHA-256/Git blob pins, four final output hashes and summary arithmetic; no rerun
- **Scope:** Explicit host PC-scoped authorization in CPU test; unknown idle no pending completion, preceding status read, valid byte witness only. Preserve strict known path and unknown backing state. Full RAM SHA-256, CPU and peripheral equality for all witnesses within each BAUD policy. No automatic taint propagation, WCOL/MODF, actual ROM, physical I/O or general busy/unknown semantics. Separate generic adapter; previous frame wrapper unchanged.. Two identical exit-0 runs, empty stderr. Diagnostic digest only; individual scenario histories not published. Historical original package and unique coverage not independently established; no additive global coverage. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED; S01 C01 OPEN.
- **Path:** validation/hc11_group06_2026-12-12/spi_unknown_cleanup_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/spi_unknown_cleanup_requal/REPORT.md
- **Evidence commit:** 94fcae6b9fb36b0b5003399b63eefe2a108fdb6f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Unified adapter composition; active transfer, WCOL/MODF and actual ROM/physical scope; Historical package parity; G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED

### HC11-G6-G7-FCC-UNIFIED-EPOCH-REQUAL-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native PASS; coordinator output hashes PASS, source manifest PARTIAL (21/22 declared SHA-256 pins match, one malformed digest)
- **Scope:** 16 synthetic cases and resets, 52384 instructions, 111120 model E cycles, 105584 assertions per final run (752 state + 104800 clock + 32 guards). Two identical final stdout files and empty stderr; diagnostic digest only. Reused 18 exact previously checked pins on unchanged descendant; 3 additional source pairs pass. fcc_sci_timed_model.mjs manifest SHA-256 has 61 characters, file Git blob 2a86046bf607bb2b348b8bd9437e3a7e19cf861c and bytes match earlier independently checked startup profile; correct SHA-256 a56c2eebe41005b56f07e6bf4056dd9f59cd63d216a980191779cb1dc9f30b5f. Original manifest retained, owner correction pending. Host-directed synthetic resets and event schedules; no actual ROM boot or physical qualification. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED; C01 OPEN.
- **Path:** validation/hc11_group06_2026-12-12/unified_epoch_requal/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/unified_epoch_requal/REPORT.md
- **Evidence commit:** 5606b9e21b30e0c4d9804c8573a9df3336971245
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Owner correction of malformed manifest digest; Full scenario trace, exhaustive negative-path/adapter regression and real ROM; IRQ/RTI, automatic watchdog delivery and physical qualification

### HC11-G6-G7-CLOSURE-AUDIT-20261212
- **ROM:** Documentary audit of synthetic requalification packages; no new stock ROM execution
- **Architecture:** HC11E
- **Level:** DOCUMENTARY PASS / coordinator independently verified 14 manifest Git blobs, 14 final-A stdout SHA-256/Git blobs, ledger arithmetic and one malformed source digest correction; G6/G7 remain PARTIAL
- **Scope:** 14 packages, 370234 checks per combined single-final set, 740468 recorded checks across paired final runs; recovery total 1505397 including 15202 strict replay, 637859 historical final checks and 111868 historical replays. These are documentary execution totals, not new runtime or unique coverage. Owner reports 165/165 source Git blob pin occurrences in 40 distinct paths, 14 paired stdout identities and 28 empty stderr files; coordinator did not repeat full tree or final-B/stderr review. Coordinator independently verified final-A hashes, manifest blob identities, run-declaration consistency and accounting sums. Eight of 14 G6/G7 requirements PASS_SCOPED; other six remain partial/open/reference- or requirement-driven. G8 OPEN_INPUT_PENDING; G9 DEFERRED. Independently confirmed malformed 61-character SHA-256 in unified_epoch manifest; actual source matches startup manifest and identical Git blob. Correct digest recorded separately without altering original owner manifest. Older 513371415 assertion baseline not combined. No new functional coverage.
- **Path:** validation/hc11_group06_2026-12-12/g6_g7_closure_audit/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/g6_g7_closure_audit/REPORT.md
- **Evidence commit:** beac90ddb1f979d4833cab77675bce7dddfea83e
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G7-06 unified IRQ admission/RTI; G6-05 automatic modeled COP reset delivery; G7-04 unified discard parity; G6-06 exact-device reference; G8 stock comparison; G9 physical qualification; S01 C01 OPEN; Owner source manifest correction remains pending; original preserved

### HC11-G7-06-UNIFIED-OC1-ADMISSION-20261212
- **ROM:** Synthetic directed CPU/peripheral fixtures; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped NATIVE PASS; coordinator independently verified 22/22 source SHA-256/Git blob pairs, four output hashes, all eight scenario keys and summary/accounting consistency; user independent native repeat PASS, original repeat ZIP CRC and 9/9 manifest hashes verified by coordinator
- **Scope:** Eight directed cases, two BAUD policies x two timer divisors x two explicit host-selected reset causes; 24088 instructions, 48984 model E cycles, eight resets, eight IRQ entries, eight RTIs and 48664 assertions per final run. Two identical final outputs, empty stderr, recorded exits zero; 97328 final checks. Source inspection confirms opt-in fixed OC1 admission using existing pendingVector and enterInterrupt, HPRIO writes explicitly rejected, COP event rejection, CLI defer, existing unified epoch memory/clock checks. Owner test covers stack, RTI, concurrent peripheral activity and EEPROM, old epoch isolation; coordinator verifies published sources and summary, not full event-level replay. Correct SCI digest in new manifest independently matches published source; older manifest remains unchanged. G7-06 PASS_SCOPED for host-polled running CPU fixed-priority OC1 only; G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Recovery documented subtotal 1602725, older baseline separate. No new coordinator execution or additive unique coverage. User repeat on Node v22.22.1: two actual runs, 97328 repeated assertions, both stdout byte-identical to original reference digest, empty stderr, exits zero. Count separately as repeat executions; no new scenario or additive unique coverage and prior owner recovery subtotal retained pending reconciliation.
- **Path:** validation/hc11_group06_2026-12-12/unified_oc1_admission/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/unified_oc1_admission/REPORT.md
- **Evidence commit:** 9b0f9c2f868ddbcc860020a1d182f1e599c47c36
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** G6-05 automatic modeled COP delivery; G7-04 unified discard parity; HPRIO CC propagation, other vectors, nested IRQ, WAIT/STOP entry and general scheduler unqualified; Stock ROM and hardware; S01 C01 OPEN

### HC11-G6-05-UNIFIED-COP-SCHEDULER-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native PASS; coordinator independently verified four output hashes, summary, and two new source SHA-256/Git blob pairs; prior exact pins reused
- **Scope:** 16 synthetic histories; 262312 instructions, 140 explicit WAIT cycles, 525628 total elapsed model E cycles; 787384 checks per run. Selected modeled automatic reset delivery, not full reset arbitration. Two final exit-0 runs with identical stdout and empty stderr. No new coordinator runtime, stock ROM or physical qualification. Repeated and overlapping checks not additive unique coverage. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** validation/hc11_group06_2026-12-12/unified_cop_scheduler/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/unified_cop_scheduler/REPORT.md
- **Evidence commit:** a6d4488b15604c2d8c7cab31f5c565ed2244bfef
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact device reset/retention reference; general scheduler, other rates, unmasked WAIT and entry/RTI cases; G6/G7 PARTIAL; G8 OPEN; physical DEFERRED

### HC11-G7-04-UNIFIED-CLEANUP-PARITY-20261212
- **ROM:** Synthetic fixture; no stock ROM
- **Architecture:** HC11E
- **Level:** Owner scoped native PASS; coordinator independently verified four output hashes, summary, and one new source SHA-256/Git blob pairs; prior exact pins reused
- **Scope:** 512 synthetic CPU histories; 38912 instructions, 124928 E cycles, 47802 checks per run, 54 directed guard outcomes. Restricted explicit host authorization, not general unknown-data inference. Two final exit-0 runs with identical stdout and empty stderr. No new coordinator runtime, stock ROM or physical qualification. Repeated and overlapping checks not additive unique coverage. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED.
- **Path:** validation/hc11_group06_2026-12-12/unified_cleanup_parity/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/unified_cleanup_parity/REPORT.md
- **Evidence commit:** a6d4488b15604c2d8c7cab31f5c565ed2244bfef
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Requirement-driven expanded peripheral support and scheduler interaction; actual stock ROM; G6/G7 PARTIAL; G8 OPEN; physical DEFERRED

### HC11-G6-G7-ACCEPTANCE-DELTA-20261212
- **ROM:** Documentary comparison; no stock ROM execution
- **Architecture:** HC11E
- **Level:** Documentary acceptance delta; coordinator verified ledger counts and arithmetic; no new runtime
- **Scope:** 11/14 scoped contract rows PASS_SCOPED; one reference-open, one deferred optional, one requirement-driven unqualified. G6/G7 remain PARTIAL. G8 candidate proposed, not agreed or newly byte-verified. Documentary cumulative count 3273097 and earlier separate baseline not unique coverage; no repeated checks counted as new functional coverage. Earlier manifest erratum retained by owner audit.
- **Path:** validation/hc11_group06_2026-12-12/g6_g7_acceptance_delta/REPORT.md
- **Moved to:** DDex89/neon-fcc-firmware:research/validation/hc11_group06_2026-12-12/g6_g7_acceptance_delta/REPORT.md
- **Evidence commit:** a6d4488b15604c2d8c7cab31f5c565ed2244bfef
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact device reset/retention and BAUD reference; Group 02 shared stock baseline and dynamic input contract; G8 OPEN, G9 DEFERRED

### HC11-G06-DYNAMIC-ADC-CPU01
- **ROM:** Synthetic offline model; no stock FCC ROM
- **Architecture:** HC11
- **Level:** Owner scoped native reproduction PASS; coordinator verified published primary member SHA-256; original ZIP publication OPEN
- **Scope:** 448 previously observed cases reproduced; native and expected host stdout byte-identical; zero new distinct credit.
- **Path:** validation/hc11_group06_2026-12-13/dynamic_adc_cpu01/owner_node_033353/NATIVE_RESULT.md
- **Evidence commit:** f828b92a84f74ba0152bd1baa00d6388be1bbd6d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact FCC applicability and physical qualification; Remaining integrated peripheral combinations per coverage audit; Exact original ZIP publication

### HC11-G06-DYNAMIC-ADC-OPTION01
- **ROM:** Synthetic offline model; no stock FCC ROM
- **Architecture:** HC11
- **Level:** Owner scoped native reproduction PASS; coordinator verified published primary member SHA-256; original ZIP publication OPEN
- **Scope:** 384 peripheral plus 48 CPU cases reproduced; native and expected host stdout byte-identical; zero new distinct credit.
- **Path:** validation/hc11_group06_2026-12-13/dynamic_adc_option01/owner_node_034810/NATIVE_RESULT.md
- **Evidence commit:** f828b92a84f74ba0152bd1baa00d6388be1bbd6d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact FCC applicability and physical qualification; Remaining integrated peripheral combinations per coverage audit; Exact original ZIP publication

### HC11-G06-DYNAMIC-ADC-EPOCH01
- **ROM:** Synthetic offline model; no stock FCC ROM
- **Architecture:** HC11
- **Level:** Owner scoped native reproduction PASS; coordinator verified published primary member SHA-256; original ZIP publication OPEN
- **Scope:** 288 external-reset cases reproduced; native and expected host stdout byte-identical; zero new distinct credit.
- **Path:** validation/hc11_group06_2026-12-13/dynamic_adc_epoch01/owner_node_040910/NATIVE_RESULT.md
- **Evidence commit:** f828b92a84f74ba0152bd1baa00d6388be1bbd6d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact FCC applicability and physical qualification; Remaining integrated peripheral combinations per coverage audit; Exact original ZIP publication

### HC11-G06-DYNAMIC-ADC-UNIFIED01
- **ROM:** Synthetic offline model; no stock FCC ROM
- **Architecture:** HC11
- **Level:** Owner scoped NATIVE PASS; coordinator verified exact original outer archive identity and primary member hashes
- **Scope:** 32 direct plus 32 CPU compositions; two parity histories summary-only; 32 tie cases subset, not additional; A/B identical.
- **Path:** validation/hc11_group06_2026-12-13/dynamic_adc_unified01/owner_node_042825/NATIVE_RESULT.md
- **Evidence commit:** f828b92a84f74ba0152bd1baa00d6388be1bbd6d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact FCC applicability and physical qualification; Remaining integrated peripheral combinations per coverage audit

### HC11-G06-DYNAMIC-ADC-COP-EPOCH01
- **ROM:** Synthetic offline model; no stock FCC ROM
- **Architecture:** HC11
- **Level:** Owner scoped NATIVE PASS; coordinator verified exact original outer archive identity
- **Scope:** 16 synthetic automatic COP reset histories; owner reports A/B equal and 10/10 internal hashes; coordinator verified original outer bytes, did not decompress.
- **Path:** validation/hc11_group06_2026-12-13/dynamic_adc_cop_epoch01/NATIVE_RESULT.md
- **Evidence commit:** f828b92a84f74ba0152bd1baa00d6388be1bbd6d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact FCC applicability and physical qualification; Remaining integrated peripheral combinations per coverage audit

### HC11-G06-DYNAMIC-ADC-COP-BOUNDARY01
- **ROM:** Synthetic offline model; no stock FCC ROM
- **Architecture:** HC11
- **Level:** Owner scoped NATIVE PASS; coordinator verified exact original outer archive identity
- **Scope:** 36 synthetic reset-boundary histories; owner reports A/B equal and 10/10 internal hashes; coordinator verified original outer bytes, did not decompress; no silicon priority claim.
- **Path:** validation/hc11_group06_2026-12-13/dynamic_adc_cop_boundary01/NATIVE_RESULT.md
- **Evidence commit:** f828b92a84f74ba0152bd1baa00d6388be1bbd6d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Exact FCC applicability and physical qualification; Remaining integrated peripheral combinations per coverage audit

### HC11-G06-ADC-COP-COVERAGE-AUDIT01
- **ROM:** Documentary synthetic model evidence; stock applicability OPEN
- **Architecture:** HC11
- **Level:** Documentary reconciliation COMPLETE
- **Scope:** Six scoped native records admitted separately without summing cases/checks into historical aggregate. Standalone input native OPEN; three original binary containers publication OPEN; existing exact primary members verified. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No additional runtime assertions.
- **Path:** validation/hc11_group06_2026-12-13/adc_cop_coverage_audit01/REPORT.md
- **Evidence commit:** f828b92a84f74ba0152bd1baa00d6388be1bbd6d
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Standalone dynamic ADC input native reproduction; Three exact original ZIPs; Group02 target identity/ROM SHA and shared reference scenario; Unified remaining rate/phase combinations, requirement-driven IRQ/WAIT/STOP/clock monitor; physical deferred

### HC11-G06-UNIFIED-COP-ABSENT-CONTRACT01
- **ROM:** None; isolated synthetic scheduler API, test doubles only
- **Architecture:** HC11
- **Level:** Owner LOCAL NATIVE PASS, isolated API only; coordinator primary output readback and arithmetic reconciliation PASS
- **Scope:** Two equal published JSON outputs with six finite histories per run, saved exit 0 and empty stderr. 384 synthetic tick calls, 10 WAIT advances, 194940 synthetic clock units, 1989 state and 28 guard checks = 2017 per run. Second run is repeat evidence, not extra distinct histories. No actual HC11 instruction execution or full disabled-COP model qualification.
- **Path:** validation/hc11_group06_2026-12-14/unified_cop_absent_contract01/NATIVE_RESULT.md
- **Evidence commit:** acfa06c7007f1c23b85b556fa5ad0a0c2175392f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** RUNNING-RATES01 full-module native result; G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED; Actual model integration and physical qualification

### HC11-G06-UNIFIED-CONFIG-EVENT-CONTRACT01
- **ROM:** Synthetic model fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** Owner native Node bounded contract PASS; coordinator documentary readback PASS
- **Scope:** Actual Node fixture composition with test doubles; no actual CPU instruction execution. Saved equal A/B outputs, exit zero and empty stderr verified.
- **Path:** validation/hc11_group06_2026-12-14/unified_config_event_contract01/NATIVE_RESULT.md
- **Evidence commit:** dc999c5f7d90b5da6fbef91bf3f5d29000ad6495
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical and stock-ROM qualification OPEN; Full native integration gate OPEN

### HC11-G06-UNIFIED-COP-SERVICE-TIE-CONTRACT01
- **ROM:** Synthetic model fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** Owner native Node bounded contract PASS; coordinator documentary readback PASS
- **Scope:** Actual Node fixture composition with test doubles; no actual CPU instruction execution. Saved equal A/B outputs, exit zero and empty stderr verified.
- **Path:** validation/hc11_group06_2026-12-14/unified_cop_service_tie_contract01/NATIVE_RESULT.md
- **Evidence commit:** dc999c5f7d90b5da6fbef91bf3f5d29000ad6495
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical and stock-ROM qualification OPEN; Full native integration gate OPEN

### HC11-G06-UNIFIED-COP-RUNNING-RATES01-HOST
- **ROM:** Synthetic model fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** Owner V8 HOST DIAGNOSTIC PASS; coordinator documentary readback PASS; native Node OPEN
- **Scope:** Custom V8 host adapter; limited loader/assertion replacements. No Node ESM or process exit claim. Native replay pending.
- **Path:** validation/hc11_group06_2026-12-14/unified_cop_running_rates01/HOST_DIAGNOSTIC.md
- **Evidence commit:** dc999c5f7d90b5da6fbef91bf3f5d29000ad6495
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical and stock-ROM qualification OPEN; Full native integration gate OPEN

### HC11-G06-UNIFIED-COP-ABSENT-INTEGRATION01-HOST
- **ROM:** Synthetic model fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** Owner V8 HOST DIAGNOSTIC PASS; coordinator documentary readback PASS; native Node OPEN
- **Scope:** Custom V8 host adapter; limited loader/assertion replacements. No Node ESM or process exit claim. Native replay pending.
- **Path:** validation/hc11_group06_2026-12-15/unified_cop_absent_integration01/HOST_DIAGNOSTIC.md
- **Evidence commit:** dc999c5f7d90b5da6fbef91bf3f5d29000ad6495
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical and stock-ROM qualification OPEN; Full native integration gate OPEN

### HC11-G06-UNIFIED-COP-SERVICE-TIE-INTEGRATION01-HOST
- **ROM:** Synthetic model fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** Owner V8 HOST DIAGNOSTIC PASS; coordinator documentary readback PASS; native Node OPEN
- **Scope:** Custom V8 host adapter; limited loader/assertion replacements. No Node ESM or process exit claim. Native replay pending.
- **Path:** validation/hc11_group06_2026-12-15/unified_cop_service_tie_integration01/HOST_DIAGNOSTIC.md
- **Evidence commit:** dc999c5f7d90b5da6fbef91bf3f5d29000ad6495
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical and stock-ROM qualification OPEN; Full native integration gate OPEN

### HC11-G06-UNIFIED-COP-SERVICE-TIE-RATES01-HOST
- **ROM:** Synthetic model fixtures; no stock ROM
- **Architecture:** HC11
- **Level:** Owner V8 HOST DIAGNOSTIC PASS; coordinator documentary readback PASS; native Node OPEN
- **Scope:** Custom V8 host adapter; limited loader/assertion replacements. No Node ESM or process exit claim. Native replay pending.
- **Path:** validation/hc11_group06_2026-12-15/unified_cop_service_tie_rates01/HOST_DIAGNOSTIC.md
- **Evidence commit:** dc999c5f7d90b5da6fbef91bf3f5d29000ad6495
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Physical and stock-ROM qualification OPEN; Full native integration gate OPEN

### HC11-G06-F02-F04-DYNAMIC-ADC-HANDOFF01
- **ROM:** None; documentary
- **Architecture:** HC11
- **Level:** Documentary preparation/readback
- **Scope:** Owner documentary dependency comparison 19/23 shared identities, four absent at pinned group02 revision; coordinator report readback only. Group02 acceptance and exact reference integration OPEN.
- **Path:** validation/hc11_group06_2026-12-15/f02_f04_dynamic_adc_handoff01/REPORT.md
- **Evidence commit:** dc999c5f7d90b5da6fbef91bf3f5d29000ad6495
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Native integration and group02 acceptance OPEN

### HC11-G06-NATIVE-COP-REPLAY-API01
- **ROM:** None; documentary
- **Architecture:** HC11
- **Level:** Documentary preparation/readback
- **Scope:** Owner native replay preparation and toy launcher qualification only; four actual Node suites remain OPEN. Coordinator verified referenced output summaries, not source manifest identities or native replay.
- **Path:** validation/hc11_group06_2026-12-15/native_cop_replay_api01/REPLAY_GATE.md
- **Evidence commit:** dc999c5f7d90b5da6fbef91bf3f5d29000ad6495
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Native integration and group02 acceptance OPEN

### HC11-G06-ADC-REGRESSION-BINARY-CLOSURE-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Coordinator independent 59/59 member SHA256 and original outer match
- **Scope:** Publication closure only. No repeat runtime credit.
- **Path:** validation/hc11_group06_2026-12-16/adc_acceptance_handoff03/REPORT.md
- **Evidence commit:** 795b50fe34de82d94bcdfa32b486d24c1b63367b
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### HC11-G06-ADC-READINESS-COST01-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner clock-only native diagnosis PASS
- **Scope:** Microbenchmark only; shared model unchanged; isolated candidate and nine-suite regression required.
- **Path:** validation/hc11_group06_2026-12-16/adc_readiness_cost01/REPORT.md
- **Evidence commit:** 795b50fe34de82d94bcdfa32b486d24c1b63367b
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### HC11-G06-STARTUP-GUARD-PHASE01-20261216
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner scoped native diagnostic PASS; coordinator test and A/B stdout SHA256 3/3
- **Scope:** Modeled SCI preamble active at peer four-E interval; idle guard broader than reference caution per owner. Disabled COPRST semantics unresolved. No CPU or actual stock execution; no guard removed.
- **Path:** validation/hc11_group06_2026-12-16/startup_guard_phase01/REPORT.md
- **Evidence commit:** 338fd53459316e2984d0fa5e091984ceac35b8f2
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### HC11-G06-ADC-READINESS-CANDIDATE-NATIVE-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner isolated candidate native regression PASS; source delta independently compared
- **Scope:** 11 synthetic suites A/B exact per owner, 22 processes, 71 member hashes per owner. Both shared branches retain old blob. No stock speedup or adoption asserted.
- **Path:** validation/hc11_group06_2026-12-17/adc_readiness_candidate_handoff01/REPORT.md
- **Evidence commit:** 49d0fe862ce051ba7315c29d23955943cbe219b6
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### HC11-G06-SPI-RETAINED-CANDIDATE-NATIVE-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner scoped native candidate PASS; documentary readback
- **Scope:** Retained SPI synthetic histories; 11 historical suites unchanged; 78 extracted members reported published, original ZIP not published. Separate ADC optimization absent.
- **Path:** validation/hc11_group06_2026-12-17/spi_retained_candidate_native01/REPORT.md
- **Evidence commit:** 3335f4b8cc6162527243ebdd0f3e69e8730cbd74
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### HC11-G06-ADC-SPI-COMBINED-CANDIDATE-HOST-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Host-adapted PASS; native OPEN
- **Scope:** Combined isolated source uses exact ADC and SPI model blobs; 24 joint host scenarios, 2424 assertions each pass. 26 native processes are planned, not observed.
- **Path:** validation/hc11_group06_2026-12-17/adc_spi_combined_candidate01/REPORT.md
- **Evidence commit:** 1176f0fa873c885d98cd7addb50565f951f31e46
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### HC11-G06-ADC-SPI-COMBINED-CANDIDATE-NATIVE-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner scoped synthetic native PASS
- **Scope:** Closes combined native gate for 13 suites A/B, same joint 24 histories as host candidate; no additional unique histories credited for native transport. Stable adoption pending.
- **Path:** validation/hc11_group06_2026-12-17/adc_spi_combined_native01/REPORT.md
- **Evidence commit:** 8f044a36bd2552fe4f349d5eb19522993ddcfb57
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### HC11-G06-DISABLED-COP-DIAGNOSTIC-CANDIDATE-20261217
- **ROM:** Not separately specified in intake; exact image applicability in scope and primary evidence
- **Architecture:** HC11
- **Level:** Owner direct native model and unified host PASS; broad native OPEN
- **Scope:** Separate opt-in synthetic disabled COP service-pairs policy, strict default unchanged. Do not confuse with combined ADC/SPI or actual target configuration.
- **Path:** validation/hc11_group06_2026-12-17/disabled_cop_diagnostic_handoff01/REPORT.md
- **Evidence commit:** 802bb636bb3c20420c44a05d261c492d4c544905
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Technical scope and remaining gates unchanged; see primary evidence and intakeDisposition.gateNote.; Canonical integration HOLD until PR15 is integrated and this batch is separately reviewed.

### HC11-G06-DISABLED-COP-OWNER-NATIVE-20261217
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** native — scoped owner evidence read back
- **Scope:** Exact isolated COP candidate 7e8823c, Windows owner archive; Strict default; independent replay separate, no new unique coverage from repeats.
- **Path:** validation/hc11_group06_2026-12-17/disabled_cop_native01/OWNER_NATIVE_ADMISSION.md
- **Evidence commit:** 9911ff444339dea4576639207b7f8d70378b8630
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### HC11-G06-DISABLED-COP-INDEPENDENT-NATIVE-20261217
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** native — scoped owner evidence read back
- **Scope:** Independent Linux replay of exact same suite/source; Close scoped native regression, not stable adoption or hardware.
- **Path:** validation/hc11_group06_2026-12-17/disabled_cop_native01/INDEPENDENT_NATIVE_PASS.md
- **Evidence commit:** 9911ff444339dea4576639207b7f8d70378b8630
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### HC11-G06-SCI-EQUAL-RATE-CANDIDATE-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** Explicit equal-rate active preamble opt-in, 4 stock witnesses; Strict mode retained; no hardware divider phase or stable promotion.
- **Path:** validation/hc11_group06_2026-12-18/sci_equal_rate_preamble01/REPORT.md
- **Evidence commit:** 7b307823e6a92be6ed25ac84893d10c0836bbb90
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### HC11-G06-G02-D03-EXACT-ADOPTION-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** transport — scoped owner evidence read back
- **Scope:** Approved G06 then G02 exact three-blob adoption, 21-path closure; Source integration CLOSED; reuse prior qualification, no repeat or new test credit.
- **Path:** validation/hc11_group06_2026-12-18/d03_combined_adoption01/REPORT.md
- **Evidence commit:** a4dd2790cd910463d29d272a7a22fd2dae99fbaf
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### HC11-G06-SPI-REPLY-SENSITIVITY-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** Four original ROMs; exhaustive hypothetical first SPI byte; No actual reply; G02 extended later, no global overlap count.
- **Path:** validation/hc11_group06_2026-12-18/spi_reply_sensitivity01/REPORT.md
- **Evidence commit:** 9fd627a793e3ebe7fd9037edd352e501e2255cab
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### HC11-G06-LINK-FIRST-PULSE-CANDIDATE-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** One isolated preframe latch-only pulse, retained read composition; No Link data or synthesized READY; strict default unchanged.
- **Path:** validation/hc11_group06_2026-12-18/link_request_pulse01/REPORT.md
- **Evidence commit:** af9214b44df6455fcdc5dcde084011f265194a95
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### HC11-G06-PPROG-IDLE-ZERO-CANDIDATE-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** Isolated idle-zero-only EEPROM model and first retry boundary; Nonzero programming denied; G02 all-ROM check pending.
- **Path:** validation/hc11_group06_2026-12-18/pprog_idle_zero01/REPORT.md
- **Evidence commit:** b56bdbb615124eebba91f7f302a4b867bc0021a8
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### HC11-G06-LINK-RETRY-STATE-WITNESS-20261218
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** diagnostic — scoped owner evidence read back
- **Scope:** Instrumentation only; after timeout/cleanup/release/SPCR reset; Second-pulse policy unqualified; no stable change.
- **Path:** validation/hc11_group06_2026-12-18/link_retry_state01/REPORT.md
- **Evidence commit:** d3f640f103647ee2914a4ffa3347c861b3a0c514
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.

### HC11-BOUNDED-E9-20261220
- **ROM:** See pinned evidence
- **Architecture:** HC11
- **Level:** bounded diagnostic
- **Scope:** Four ROMs. Missing second driver reply at E9. Synthetic response bit 0 affects branch. 17-image check open.
- **Path:** validation/hc11_group06_2026-12-20/link_bounded_handoff01/REPORT.md
- **Evidence commit:** a128e1e32129c6d33ec07b81c1f58ced5cb94b9f
- **Owner:** DDex89/ECU-Test-Bench
- **Open:** Preserve owner scope and open gates. Documentary staging only.
