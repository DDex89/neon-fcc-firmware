# FCC C4 conditional dispatch delta — 2026-12-05
ID FCC-C4/5007033/O2-SPARK-RAWREF-26. Continuation RAWREF-25 f97d690e71e83498a4f8e62f054ec2caa18de0db. Preflight live register MD 2ddf1453d51b8916e47223744a3cdcfc7f54248e; FCC c5cd92e75622af4e5ec994ca1fc2631eb53b6f31, Bench eac17a4e8df261d5c97f6ec773180f7a202f5dc8. Recent six-repo combined commit search and registry reviewed; other repository heads and active ReCore branch not independently re-read in this pass. Stock-first separate.

## Reuse before extending
Existing FCC irq-dispatch-small-alias-audit.md blob e54378e429ac554617313bb73b496d71210d30ab (ISO 1AC4/1F46/1F60 and B47A/B490/B4A1) and main-priority-nested-dispatch-audit.md blob 1e31620c6803a6c1f736be30c77a60d30cdd6425 (AC/fan nested and AIS getters) already contain conditional target sets. Do not duplicate their original state/timing tests or promote their assumptions to unconstrained invariants. Reconstruct C3 with checked 22/3/2 overlays and eight sentinel words, plus no-cave and timing-neutral two-change overlay as RAWREF-25. Reuse previously established SHA256, not freshly computed. Executed modified existing decoder core in session with original manifest/pointers/seeds. Saved hash-gated standalone survey tools/audit_fcc_c4_compaction_dispatch_delta.mjs commit d62d136246d7caf30875a9feacadb229fc91e0a5; standalone CLI not run.

## Added conditional target sets
| Site | Basis | selected entries | unique |
|---|---|---:|---:|
| 1AC4 | ISO state table 1AC6, 18 allowed states | 18 |18 |
| 1F46 | service1 table 1AEA,22 slots, nonzero excluding PID12 per CONFIG2=80 |16|16|
| 1F60 | service2 table 1B16,14 slots, nonzero |10|10|
| 25C2 | AC 25C5 |16|3|
| 2768 | AC 276B |16|3|
| 2840 | AC 2843 |16|3|
| 2B91 | fan 2B94 |16|3|
| 2C78 | fan 2C7B/2C9B |32|4|
| 2D2E | fan 2D31 |16|3|
| 2DB3 | fan 2DB6 |16|3|
| 4215 | AIS 8+12 ten-byte records at 37DE/3DA9, +4 |20|20|
| 4260 | same conservative AIS getter set |20|20|
| B47A/B490/B4A1 | existing signed/unsigned helper contract B4A8/B4AC |6 total|2/site|
| EA36 | OBD scheduler 10 records E939, stride14,+0 |10|10|
| EA84 | EvalConditionList operation table EA94 |4|4|

EA36 destinations 9449 945E 9881 2F58 A118 428A 6A22 A337 A55F AE3F; EA84 EA9C EA9F EAA4 EAAF. Source src/code/33_map_diag_utils.asm blob 3d5e4550ecd15684f25e4902787f4828c2f83596 confirms record/operation structure. OBD monitor scheduler described dormant in B4CC; conditional structural set does not establish actual invocation. ISO valid offset invariants rely on no alias/reentry/corruption; fan/AC selector and AIS pointer lifetime and math stack ownership retain previous conditions. Table source words unchanged against no-cave pre-compaction control; selected targets all within code ranges and none in candidate spans. Math pair taken from prior source contract, not table enumeration.

Graph 20879 nodes unchanged, open 33->16 (17 conditional site resolutions). Same 67 raw matches 1/3/63, no selected decoded start, incoming direct edge, direct/selected immediate operands or annotated targets into DF3D..DF47/FE38..FE3F/FF1C..FF2D. No allocation.

## Six non-indirect open entries, triage (not removed from graph)
- 021E: outside because actual direct jump at 5341 targets DrbRamProgramEntry in RAM, confirmed src/code/13_drb_sci_diag.asm. Separate dynamic diagnostic domain, not missing ROM bytes.
- 2E85: named seed CODE2e85 falls inside EORB extended at 2E84..2E86 (F8 00 E1). No selected incoming direct/annotated target. src/code/08_radiator_fan.asm blob ed3138afb263cce89e58205611e42557b7c65b67 confirms CODE2e81 contiguous LDAB/EORB/BNE. Candidate stale interior label, not demonstrated runtime entry.
- 3E21: seven annotated pointers (3DAF 3DB9 3DF5 3DFF 3E09 3E13 3E1D) target byte 00, explicitly TEST in src/code/10_idle_speed.asm. Getter targets +4 exclude this address, other descriptor role/lifetime and TEST behavior unqualified. Not simply a stale seed; retain.
- E932/E933: pointer words E967/E975 are +4 mask pointers in OBD records E963/E971, not code pointers. Source ObdMonitorMasks E931..E938 confirmed.
- E96A: artificial conditional fallthrough from decoded E966, itself inside E963 OBD descriptor; E96A lies within +6 fault descriptor word. No actual execution proven; root provenance/pruning needed.
Do not blindly delete all six, or count them as newly closed. Ten remaining indirect entries: 2FAE 45F9 5144 554D 5943 597C 59B5 5A84 6CBD F0AE. Next typed root/data pruning with source-backed validation and remaining indirect target provenance, then diagnostic RAM and independent spark validity. No working firmware/calibration/XDF/EEPROM/CI/hardware changes or new dynamic tests. No ROM output.