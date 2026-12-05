# C4 Spark resource compaction — research index (2026-12-04)

Not a release, not a reservation of RAM or ROM. The evidence owner is ECU-Test-Bench; do not duplicate or rerun unchanged matrices. Default C4 builder, firmware, calibration and XDF are unchanged.

- [Resource ownership survey](https://github.com/DDex89/ECU-Test-Bench/blob/50a32eff56bc5d6e1766f282a34d4a98e3dd9e2a/profiles/FCC_C4_SPARK_RESOURCES.md): reject FASTDAX and LD045 padding; 046A remains conditional because of DRB aliases.
- [StartFuel](https://github.com/DDex89/ECU-Test-Bench/blob/fecad877d6e2d78a2f0b248bf4ed02cb960b3e07/profiles/FCC_C4_SPARK_RECLAIM.md): five extra bytes, selected -10 E; dead stack return residue differs.
- [Snapshot cleanup](https://github.com/DDex89/ECU-Test-Bench/blob/5ceaad97624074958a6c7fe7dd473679c8aaa1ac/profiles/FCC_C4_SPARK_SNAPSHOT_COMPACT.md): two extra bytes, +3 E before CLI on commit; lower priority pending timing.
- [FeedbackGuard](https://github.com/DDex89/ECU-Test-Bench/blob/a5bfba2fa57dff48742eab4eae26d27e354a6d33/profiles/FCC_C4_SPARK_FEEDBACK_COMPACT.md): eleven extra contiguous bytes at DF3D..DF47, zero selected timing delta, 20224 paired conditions and 101120 checks. No change to flag-write sequence. [Runner](https://github.com/DDex89/ECU-Test-Bench/blob/326a95991f5375c7b0adffdd6da7a3f307b4c7ac/tools/probe_fcc_c4_feedback_compact.mjs).

Combined potential 18 additional bytes, not a combined image or qualified allocation. Preserve existing Stock-first worklist and research register at [ECU-Test-Bench](https://github.com/DDex89/ECU-Test-Bench/blob/main/RESEARCH_REGISTER.md). Next Row0Signed/Unsigned size screen, combined native IRQ timing/indirect references, independent Spark validity ownership. No engine or flash approval.

## Row0 layout follow-up

- [Row0 comparison](https://github.com/DDex89/ECU-Test-Bench/blob/0078298ca36617641cb491fad96960166fc832e6/profiles/FCC_C4_SPARK_ROW0_COMPACT.md): existing 18-byte zero gap relocated to FF1C..FF2D, no code-size reduction, no selected timing or stack delta. Shared helper optional: six additional bytes, 11 E and two stack bytes extra. 16384 conditions,98304 grouped checks zero mismatch. [Runner](https://github.com/DDex89/ECU-Test-Bench/blob/9cb0b94e126eedd27b2b12ae466099ed52733fcf/tools/probe_fcc_c4_row0_compact.mjs).

Prefer layout-only, do not double-count existing 18-byte gap as new savings. Total new code bytes remain 18, or 24 with optional shared helper; no combined or IRQ qualification yet. Next combined regression and actual interrupt/reference qualification.

## Combined regression

- [Combined evidence](https://github.com/DDex89/ECU-Test-Bench/blob/760c7635f1d7b2c47b7961780c6b74c8f6b823c0/profiles/FCC_C4_SPARK_COMPACTION_COMBINED.md): all four preferred variants tested together in memory, 93 changed bytes, no non-checksum overlap or calibration changes, checksum33. 2016 full selected Fuel/Spark pairs,10080 checks zero mismatch, 224 cold off-idle cases complete with reused 18:E0 model fix. Fuel -7 E commit/-10 E discard, Spark0. Four disjoint candidate runs total45 bytes,18 newly recovered. [Runner](https://github.com/DDex89/ECU-Test-Bench/blob/8db20a88f7639d8c2f197baf386e61136cff2815/tools/probe_fcc_c4_compaction_combined.mjs).

Combined selected foreground regression complete, not whole Main/IRQ or placement qualification. Next pending TIC1/OC1 and compare-deadline checks. No firmware image emitted, no default builder changes or allocation.

## Combined interrupt regression

- [IRQ evidence](https://github.com/DDex89/ECU-Test-Bench/blob/0b6b2218503a0670165f07543422b1d9a0915fcd/profiles/FCC_C4_SPARK_COMPACTION_IRQ.md): 212 boundary-event pairs,152 local timer-event pairs,616 accepted/restored IRQs,670 grouped checks. Jointly admitted local Commit +3 E, Discard0; four endpoint admission differences require caller continuation, not proven event loss. [Runner](https://github.com/DDex89/ECU-Test-Bench/blob/d88ca90004f76fe8e204b19c97ef9a46f7bfa082/tools/probe_fcc_c4_compaction_irq.mjs).

Next compare uninterrupted caller continuation and compare deadlines. Prefer three timing-neutral-or-faster changes as qualification control (16 newly recovered bytes); keep Snapshot +3 E optional until proven. No allocation, firmware or hardware changes.

## Owner decision and native caller continuation

- [Optional Snapshot TODO](https://github.com/DDex89/neon-fcc-firmware/commit/48b6aaf539c193c697e66fc95580d157457f7ece): ? necessary at all; two bytes only, deferred unless needed for actual placement. Retain original cleanup in main candidate.
- [Caller evidence](https://github.com/DDex89/ECU-Test-Bench/blob/754eecb60c23e1336198294bce5f22fd54658bfb/profiles/FCC_C4_SPARK_COMPACTION_CALLER.md): three-change candidate, actual 935A through next FB10 call to9360. 144 pairs,432 bounded completion checks,212/180 IRQs accepted/restored; 24 IRQ order/count differences and12 endpoint field differences, including events beyond earlier candidate cutoff. Minimum selected forward Compare distances679/667 ticks, not physical deadline qualification. Next common absolute horizon; no allocation or firmware change.

## Common absolute horizon

- [HORIZON-21](https://github.com/DDex89/ECU-Test-Bench/blob/74a89365ade62250ca8b6420e33ec7cf63f1e31d/profiles/FCC_C4_SPARK_COMPACTION_HORIZON.md): seeded actual parent return9282, continuous native MainSubLoop and scheduler, 12000 E common nominal horizon. 144 pairs,1152 checks,96/96 IC1 captured/accepted per image, zero capture loss, all selected fields/phase equal. Four residual IRQ order/count differences in invalid BARO adjacent IC1/OC1 events; min selected forward Compare margin679/667 ticks. Not full timing equivalence. [Runner](https://github.com/DDex89/ECU-Test-Bench/blob/b1b58d1619bb389b23ee9d3ec1e77c71a92f33de/tools/probe_fcc_c4_compaction_horizon.mjs).

Next residual event sequence and compare/pin timing with longer horizon and next phase0 event. Snapshot remains optional TODO. No allocation or working firmware changes.

## Residual Phase0 and timing-neutral control

- [PHASE0-22](https://github.com/DDex89/ECU-Test-Bench/blob/e108f6f50cae4d6e88261405d2144190b4759d8d/profiles/FCC_C4_SPARK_COMPACTION_PHASE0.md): four residual cases extended with two next capture times, eight conditions x three variants,104 checks. Same scheduler input and coil compare target words; three-change variant shifts modeled force output up to1132 E. Two-change control (original StartFuel and Snapshot) matches all eight selected timing projections. Prefer FeedbackGuard/layout-only Row0; 11 newly recovered bytes,37 in three candidate spans plus original single DFFF byte. [Runner](https://github.com/DDex89/ECU-Test-Bench/blob/c6e4f1759a9d68ddd23f2aa049797172d77dfff8/tools/probe_fcc_c4_compaction_phase0.mjs). Next ownership and wider timing qualification, no allocation or firmware changes.

## Ownership screen

- [OWNERSHIP-23](https://github.com/DDex89/ECU-Test-Bench/blob/4f96930aedd42e3fe8d11a943d5730de38d49857/profiles/FCC_C4_SPARK_COMPACTION_OWNERSHIP.md): seven bounded dispatch tables/116 entries classified, 40->33 open graph entries; no direct/annotated target or manifest overlap for three candidate spans, 67 raw word matches remain. Frozen 8041 table enumeration shows no overlap with046A, DRB RAM2 and FASTDAX aliases still block unconditional ownership. Static pre-existing DRB 5144 final-table-entry anomaly remains open, no native reachability or severity claim. [Runner](https://github.com/DDex89/ECU-Test-Bench/blob/c74ac951a68bbfed7f11d6a8a89cb4c1909f5cc4/tools/audit_fcc_c4_compaction_ownership.mjs). No allocation, firmware or hardware changes. Next classify raw/indirect references and RAM lifetime.

## Raw-reference triage

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/b7a15fbd0c351db14438db5b27563e0f8ae21da1/profiles/FCC_C4_SPARK_RAW_REFERENCES.md): fresh SHA256 matches all five C3/C4/DTC/sentinel/ISO-Y stages; selected neutral candidate b1e8d2fcd1572ac9bf5985cfce34375ac9e755b1b19558812628dd99e4621fef. All 67 raw matches reproduced (1/3/63), all source pairs unchanged. 51 provisional instruction boundary patterns, 3 AIS/BRCLR source/word boundaries, 3 manifest overlaps, 9 other calibration-region sources, 1 padding/copyright boundary. Next independent operand alignment and calibration consumer proof; 33 graph entries and RAM/DRB ownership remain open. No new native tests, standalone CLI, allocation, firmware, calibration, XDF, EEPROM, CI or hardware changes. Stock-first separate.

## Raw-reference alignment and calibration source roles

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/f97d690e71e83498a4f8e62f054ec2caa18de0db/profiles/FCC_C4_SPARK_RAWREF_ALIGNMENT.md): reproduced 20879 nodes/20873 decoded/33 open and 67 raw matches; all 51 provisional rows aligned (46 instruction boundaries,5 bit operands). All 12 calibration source sites mapped via complete stock ASM directive walk, with named lookup/scalar consumers; CCB5 consumer and filler/indexed ownership still open. 67/67 structurally categorized, no exhaustive reference or allocation proof. Prior exact hashes reused; no new native execution, CLI, firmware, calibration, XDF, EEPROM, CI or hardware changes. Next decode/outside and indirect target provenance. Stock-first separate.

## Conditional dispatch reconciliation

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/53e60158aaeb7d808dc60cc68019f2b40becf9d9/profiles/FCC_C4_SPARK_DISPATCH_DELTA.md): 17 conditional indirect sites resolved using prior FCC ISO/AC/fan/AIS/math audits and two OBD table sets; graph 20879 nodes unchanged, open 33->16. Same 67 raw matches, no new candidate ROM references. Six non-indirect entries triaged (RAM jump, interior label, TEST pointer, OBD data), retained pending typed root validation. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/d62d136246d7caf30875a9feacadb229fc91e0a5), standalone CLI not run, prior SHA reused. Ten indirect sites remain. No allocation, new native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes. Stock-first separate.

## Remaining bounded dispatch follow-up

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/b7f324ceafc0d2d3f23f320f23ff071f391d43d2/profiles/FCC_C4_SPARK_DISPATCH_FOLLOWUP.md): eight conditional indirect sites mapped using 245 selected table words, graph 20879 nodes unchanged, open 16->8. Same 67 raw matches, no new candidate ROM references. ATM table has 63 declared words but selected 64th belongs to adjacent DRBMemoryTable; included conservatively, no runtime defect claim. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/fa69feb24c8fc67a47681f0dc409c5f0320fd276), standalone CLI not run, prior SHA reused. Two indirect sites and six decode/outside entries remain. No allocation, new native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes. Stock-first separate.

## Typed root comparison

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/e636a2d8b0f5723c5df1a7ad8434de8da824ec10/profiles/FCC_C4_SPARK_TYPED_ROOTS.md): typed initial root comparison, graph 20879->20838 nodes, open 8->3, 19 root occurrences/10 distinct addresses removed, 41 nodes removed. AIS +6 field and OBD mask/descriptor data confirmed; all five decoder failures absent in typed graph, 67 raw matches unchanged and no new candidate ROM references. Three residual domains 021E/5144/6CBD retained. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/e7ea7abe5d36677bc22cd19b7cf0ade404c7d7be), standalone CLI not run, prior SHA reused. Next indexed ROM reader provenance and RAM046A lifetime. No allocation, new native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes. Stock-first separate.

## Indexed reader inventory

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/6ef5b31c5dbcb4e8c36b0a034e58ff466d0dee70/profiles/FCC_C4_SPARK_INDEXED_READERS.md): typed graph 20838 nodes/3 open; 1433 indexed memory operands (854 read/213 write/366 RMW), 255 immediate predecessor patterns with zero local candidate overlaps, 1178 other sites remain beyond this screen. 902 immediate index loads, sole near-candidate base FE00 is ASD comparison threshold. Seven CCB5-near lookup extents agree with C3/source and exclude CCB5 conditionally. ROM checksum reads all 37 candidate bytes; 256 raw FASTDAX words unchanged, no candidate targets, E1AE->046A retained. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/64dfcc13629b59aa94aedd84622e1d26c4648501), standalone CLI not run, prior SHA reused. No global no-read proof, allocation, new native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes. Next computed bases and RAM046A lifecycle; stock-first separate.

## Indexed predecessor provenance

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/72cae9746ee179edadc99f3d02ec0dd10b5c69d3/profiles/FCC_C4_SPARK_INDEXED_PREDECESSORS.md): conservative reverse predecessor screen on typed graph 20838 nodes/3 open; 1433 indexed sites,513 finite conditional address sets (274 beyond prior local patterns),299 partial,621 no address;22 finite multi-address. No computed overlap with candidate spans,046A or CCB5, but 920 sites lack complete sets, alternate/unmodeled domains remain. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/4b7a89107c17bcb6be20bcd490b8ce5386d4e935), standalone CLI not run, prior SHA reused. Next narrow helper contracts and bounded pointer domains. No allocation, native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes. Stock-first separate.

## Leaf register contracts

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/d33143bc690369bcf2591356b99d89777cb8568a/profiles/FCC_C4_SPARK_LEAF_CONTRACTS.md): conditional direct leaf call contracts,54 preserve X/65 preserve Y/54 both; seven reader/call-site pairs crossed, four new finite sets A508/A50B/A639/A63C all 012F. Indexed 1433 sites: finite513->517,partial299,unknown621->617; no computed candidate/046A/CCB5 overlap,916 lack finite sets. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/a2d2168172f6083d496610f9eae5548a961f8edf), standalone not run, prior SHA reused. Next bounded B/ABX/ABY and stack contracts. No allocation, native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes; stock-first separate.

## ABX/ABY bounded address envelopes

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/38663506e26ca7aad16d19f32c5c7f9115ba35b6/profiles/FCC_C4_SPARK_AB_DOMAINS.md): 108 ABX/ABY sites,32 narrowed B intervals,5 singleton; 1433 indexed sites,finite envelopes517->590,partial299->325,unknown617->518. Four partial ROM overlaps originate in three count=3 lookup tables, excluded under normal table contract but general caller provenance remains open. Reset 8E5C normal 12 destinations exclude046A; 530B existing diagnostic RAM writer alias retained. No CCB5 overlap. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/ece0b6c2ba1eded045a042a9d10f9863daabd066), standalone not run, prior SHA reused. Next lookup count/stride, stack/nested contracts, RAM lifecycle. No allocation, native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes. Stock-first separate.

## Lookup4ByteTable input and extent qualification

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/ec4c8b57989571df34f25933cebc7c1b9c3329e6/profiles/FCC_C4_SPARK_LOOKUP_EXTENTS.md): 193 external direct FA9D edges (191 calls,2 JMP);173 finite conditional X sets,9 partial,11 unknown. 159 distinct tables,503 points,1853 bytes,all nonzero counts and unchanged vs control,zero candidate overlaps. C729 nonmonotonic axis 96/97/126/120 unchanged stock;256 source-model input cases,third record never final,read extent remains bounded. General lookup caller/alternate domains remain open. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/d971bec33ac9110ce44450c9ca1792bd7fbf0396), standalone not run, prior SHA reused. No allocation, native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes. Stock-first separate.

## Direct Lookup4ByteTable caller reconciliation

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/b28856cd563375ad5d0580b0ff360a8b8203261b/profiles/FCC_C4_SPARK_LOOKUP_CALLERS.md): 20 residual direct lookup edges reconciled (14 prior/local conditional contracts with signature recheck,6 branch merge DFS);193/193 selected direct FA9D edges conditionally covered. 188 distinct bases,575 points,2112 summed extent bytes,zero candidate overlaps;C729 sole nonmonotonic axis. Normal return X points to selected record not header; scratch/stack and alternate/indirect domains remain open. [Saved survey](https://github.com/DDex89/ECU-Test-Bench/commit/35f6e83312f89f25a4663afcc41157a634e5bcae), standalone not run, prior SHA reused. Next RAM046A lifecycle, independent Spark validity. General indexed inventory unchanged. No allocation, native tests, firmware, calibration, XDF, EEPROM, CI or hardware changes. Stock-first separate.

## RAM lifecycle qualification

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/444eedf09cbb86d30737c7af9c3c60f3f581cb43/profiles/FCC_C4_SPARK_RAM_LIFECYCLE.md): reconstructed C4+DTC+sentinel+ISO-Y,35 checked overlays,2834 selected reset/retention/Shutdown/vector/guard bytes unchanged vs C3. Common clear 0438..04FF with balanced SP, cold/warm bulk domains 955/835 bytes; both 046A/0466 zero at common clear, not retained checksum bytes. 1024 source-model checks, no mismatch; existing diagnostic shared ownership excludes unconditional 046A allocation, whole-byte zero-test non-equivalence excludes unqualified new 0466 bit. No independent storage assigned. Prior SHA reused, no new native or CLI execution, firmware, calibration, XDF, EEPROM, CI or hardware changes. Next candidate validity ownership and isolated lifecycle model. Stock-first separate.

## Independent validity lifecycle and direct-page ownership

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/98d019733e78c1870d5e961b608408907d6f15cf/profiles/FCC_C4_SPARK_VALIDITY_LIFECYCLE.md): all 15 apparent direct-page candidates have conditional existing ownership (11 adaptive cells,4 cruise bytes) and retained checksum coverage; no unconditional allocation. Independent abstract Spark lifecycle:40 reachable states,480 edges,4320 predicate checks,0 violations; three negative models detect20/24/92 failed predicates. 768 abstract CCR identity checks (not native proof),384 unconditional-enable differences. [Saved model](https://github.com/DDex89/ECU-Test-Bench/commit/8e0d9a8a4cd04da4587102ec8132b0a8c6fac062). Startup unavailable distinct from prior base; no implicit recovery/fuel-clear resurrection. No fresh ROM reconstruction/hash, standalone CLI, native execution, firmware/ASM/FLASH/calibration/XDF/EEPROM/CI/hardware changes. Next independent state ownership and selected native preservation. Stock-first separate.

## Isolated context qualification and representation gate

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/2981ff100fdec1a8c8ce2831a19e3371a4f05e16/profiles/FCC_C4_SPARK_CONTEXT_QUALIFICATION.md): isolated synthetic HC11 instruction/RTI context test,10240 cases,28672 checks,3072 accepted/6144 masked IRQ attempts,zero mismatch,24 modeled E cycles without IRQ. [Saved fixture](https://github.com/DDex89/ECU-Test-Bench/commit/3e84febc810d699c391268cf5c277bf4e50b9f79), equivalent rerun not counted twice. Arbitrary byte-pair/base-only/unavailable representation conditional bound65793 states/17 bits; no reachable-domain or allocation proof. Prior stack and dual arithmetic evidence reused, no actual ROM execution or publisher, fresh hash, standalone CLI, firmware/ASM/FLASH/calibration/XDF/EEPROM/CI/hardware changes. Next reachable representation domains and lifetime qualification. Stock-first separate.

## Cold fixture recovery and conditional value domain

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/6df8883483c4fd10f3631051479091a614253b52/profiles/FCC_C4_SPARK_COLD_AND_VALUE_DOMAIN.md): 224 formerly blocked cold off-idle selected stack fixtures now complete using current HC11 18:E0 support,896 grouped checks,zero mismatch,68 E selected additional cost,minSP04EB. Historical stable coverage1008/1008 across core revisions, not fresh full regression. 512 selected raw AF/AIS tail calls yield signed correction -4..4;589824 host arithmetic combinations give2304 pairs/2561 logical states, conditional 12-bit bound vs17 unrestricted. No encoding or allocation proof, no new IRQ, publisher, standalone CLI, fresh hash, firmware/ASM/FLASH/calibration/XDF/EEPROM/CI/hardware changes. Existing runners reused. Next representation assumptions and ownership, same-revision regression. Stock-first separate.

## Same-revision regression and representation sensitivity

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/d0bf42a5fff4eb677f3c01bb1deb0fffd31b5bcb/profiles/FCC_C4_SPARK_REGRESSION_AND_DOMAIN.md): same-core regression of existing matrix,1008/1008 stable and336/336 selected IRQ,4704 checks,zero mismatch/blocked;68..133 E selected added cost,minSP04DA with IRQ. [Updated historical completion gate](https://github.com/DDex89/ECU-Test-Bench/commit/1a80556ffb553653373724aadfc8a3fa4adfaa2a). Abstract arithmetic domain sensitivity across129 correction intervals,zero formula disagreements;12-bit bound for symmetric radius<=6,13 at7,17 unrestricted under stated representation assumptions. No production encoding or allocation proof. Regression not additive coverage; standalone CLI and fresh hash not performed. No firmware/ASM/FLASH/calibration/XDF/EEPROM/CI/hardware changes. Next independent ownership and representation assumptions. Stock-first separate.

## Calibration coverage and legacy state accounting

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/3e53b60f718d6ea26cf99fdd20bff6786a308510/profiles/FCC_C4_SPARK_CALIBRATION_STATE_CONTRACT.md): C3 BIN readback 145/145 manifest entries match, XDF 145 physical addressed definitions, no intersections with 40-byte ADO2 limit/table domains under packed geometry. Current package does not expose these structures; arbitrary edits/other XDF not covered. Alternative abstract state count preserving both old legacy and base values on invalidation:4609/13 bits at r4 vs2561/12 when invalid pairs collapse; not incremental storage or allocation proof. No fresh C4 reconstruction/hash, emulator/CLI or firmware/ASM/FLASH/calibration/XDF/EEPROM/CI/hardware changes. Next consumer semantic equivalence and ownership. Stock-first separate.

## Consumer semantics and incremental state accounting

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/d80c0899f52f1e16271330965522b814e53cc3ca/profiles/FCC_C4_SPARK_CONSUMER_STATE_ACCOUNTING.md): named C8 source ownership: one publisher, three readers including two alternate scatter branches; cold/warm bulk clear includes C8 and 018C..018E. Prior consumer evidence reused; numeric/indexed aliases and admission remain open. Abstract incremental state accounting conditional on existing legacy byte:33024 set checks,zero formula disagreements; current r4 worst-case19 states/5 additional information bits, unrestricted513/10; no layout, allocation or reachability proof. No fresh ROM reconstruction/hash, native/CLI regression, firmware/ASM/FLASH/calibration/XDF/EEPROM/CI/hardware changes. Next semantic equivalence and independent ownership. Stock-first separate.

## RAM reference reconciliation

- [Primary evidence](https://github.com/DDex89/ECU-Test-Bench/blob/59df8f2baaf7e5ccac85775ba019ae0ad06c6c1a/profiles/FCC_C4_SPARK_RAM_REFERENCE_DELTA.md): reconstructed composite and reused structural survey (20838 nodes,1433 indexed sites,590 finite envelopes);54 distinct recognized direct sites across11 inspected RAM bytes. C8 direct3 reads/1 write matches named source, no new wide direct operand; indexed envelopes overlap inspected fields, not actual admission. 018C/018D each two direct writers, no direct readers in selected graph but possible indexed consumers. 843 incomplete indexed sites remain; no allocation or new defect. No fresh hash, standalone CLI, native execution, firmware/ASM/FLASH/calibration/XDF/EEPROM/CI/hardware changes. Next ordinary bulk and shared-owner reconciliation, independent state ownership. Stock-first separate.
