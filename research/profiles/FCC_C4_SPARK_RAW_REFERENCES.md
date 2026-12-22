# FCC C4 raw ROM reference triage — 2026-12-04
Research ID FCC-C4/5007033/O2-SPARK-RAWREF-24, continuation of OWNERSHIP-23. Re-read live MD/JSON register and heads of FCC, SBEC3, Test-Bench, ReCore (including active dinofuel-128k TODO), DinoFuel and Wiki. Separate from stock S01. No native test rerun.

## Fresh exact-image identity
Fetched C3 blob f17b24f3143d2059c68738b288a9c0f76b04d8e5 and manifest; parsed 22 C4, 3 DTC and 2 ISO-Y checked builder tuples, applied eight sentinel words, checked original bytes for each tuple and checksum after each layer. Independently computed SHA-256 in session (empty-vector self-check matched). All five expected hashes matched:
- C3 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b
- C4 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda
- DTC 538d6acc6be1dced001b4135959af50280288baedf2d5ec5ed24c4aaa64f4df8
- sentinel 7ad64a152073fbb62fd5013cf31b3364c9e2d48e202a53ab40e2ca53ea9a0578
- ISO-Y 81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13
Applied prior no-cave overlay and only selected FeedbackGuard/layout-only Row0 in memory using exact old-byte signatures from audit_fcc_c4_compaction_ownership.mjs. Original StartFuel/Snapshot unchanged. Neutral candidate SHA256 b1e8d2fcd1572ac9bf5985cfce34375ac9e755b1b19558812628dd99e4621fef, 60928 bytes, sum 33 hex. No binary emitted, no Python builder/Node CLI launched.

## Raw scan and triage
Scanned all 60927 overlapping big-endian pairs. Reproduced 1/3/63 = 67 matches to DF3D..DF47 / FE38..FE3F / FF1C..FF2D. Every matched source pair unchanged from pre-compaction no-cave control. This is source-site triage, not exhaustive pointer or indexed-reader proof.

| Class | Count | Source addresses (hex) |
|---|---:|---|
| Instruction/operand boundary pattern, provisional until independently aligned | 51 | 14ad 2570 2576 26a9 26b1 28df 2ab0 2df0 330b 3b61 3bd6 3d1c 5290 57a4 57c9 62c3 62fb 631e 6d71 7035 738a 7396 7432 774e 7e4b 7ed6 810d 8aa5 8edb 8ee7 9a13 9a78 9aa4 9b62 a0f3 b03b b207 b540 b563 b57e b593 b5b3 db0b dc97 e82e f638 f676 fe50 fe71 fe91 fece |
| AIS table cross-word boundary | 1 | 357c |
| AIS descriptor mask / pointer boundary (source confirmed) | 1 | 3de8 |
| BRCLR mask/relative displacement (source confirmed) | 1 | 6ea9 |
| Calibration manifest overlap | 3 | beb6 c33a c4ee |
| Other calibration region, unresolved semantic ownership | 9 | bc22 c543 c62f c6bb c838 cc85 ccb5 ce69 ce72 |
| Padding/copyright length boundary pattern | 1 | ffa2 |

Examples: 2570 FF27 is low byte of 01FF followed by branch 27; 330B FF27 is trailing FF of immediate FFFF followed by branch 27; 2AB0 FE39 is low byte of 01FE followed by RTS 39. These are patterns, not independent decoded-boundary certification for all 51. The unusual 357C FE38 straddles words 35FE and 3864 at the already bounded odd-base AIS table 3573. 3DE8 DF3E straddles the final mask DF of L3DE5 dc.b 00,00,20,DF and first byte of dc.w L3E4E; corroborated by src/code/10_idle_speed.asm blob 8e60953bac69c94ec01845ea09db1fbdee5f1084. 6EA9 FF2D is mask FF and relative displacement 2D of BRCLR <KeyOnOrEngineRunningTime,#$FF,TransFuel_ClearLeanOutFactor, confirmed by src/code/17_transient_start_fuel.asm blob 3b75a07fc2ede18c2369fea0eb4f953710ef5e0f; the preceding B1 is the direct RAM operand, not extended CMPA opcode. Manifest matches: BEB6 OEM BATOFF injector latency [4] x=255; C33A LOTRPM; C4EE MAPLIM/MAPDEC boundary. FFA2 FF22 is adjacent to copyright header, consistent with stock free_space.md and architecture.md. None of these observations reserves ROM.

## Next gates
Independently align the 51 provisional instruction-pattern rows against decoded instruction starts/operand spans and verify all 12 calibration-region sources (including three named overlaps) against their consumers. Keep 33 graph entries, indexed ROM reader provenance, DRB 5144 anomaly, 046A diagnostic/retention ownership, independent Spark validity and atomic publication open. No new dynamic tests, no working firmware, calibration, XDF, EEPROM, CI or hardware changes. No standalone CLI run. No allocation or release claim.
