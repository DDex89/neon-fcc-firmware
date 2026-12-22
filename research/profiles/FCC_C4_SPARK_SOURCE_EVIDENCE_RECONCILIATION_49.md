# FCC C4 Spark source evidence reconciliation — 2026-12-05
Supporting RAM-OWNERSHIP-49, independent of concurrent HC11 emulator work. Read-only review of selected stock source and published experimental C4 evidence. No application execution.
## Source-reference cross-check
Repository DDex89/neon-fcc-firmware, six selected source files fetched and inspected; comments excluded, lexical exact symbol match and mnemonic classification. Blobs:
- src/code/02_charging_drb_ram.asm 1a703fb8e2b2be2faf3cb4a1558f85bd5629a257
- src/code/06_iso_diagnostics.asm 0cc5d94ec884791e9719bc34a73ece97597a0fb8
- src/code/13_drb_sci_diag.asm 2bafdc8d9a445a83891a9b747969a6659c893c5b
- src/code/26_spark_advance.asm 929e0c93fb1acff07f43e88edcf711c7f8ed8dac
- src/code/20_crank_cam_fuel.asm a4f77b3ea1144fc0422951f88042b59d3d9d8305
- src/code/27_dwell_knock.asm ff74279cb98c3b2e26892b2f37801760b005f035
| Symbol | Reads | Writes | RMW |
|---|---:|---:|---:|
| CalculatedSparkAdvance |3|1|0|
| KnockRetardSum_AllCyls |8|2|0|
| SparkScatter |0|2|0|
| O2AdvanceIncrement |1|2|0|
| AdvanceTemporary |7|1|0|
| Total |19|8|0|
27 selected symbolic instruction references, no unclassified matching statements. Four symbol count triples agree with [RAM-OWNERSHIP-42](FCC_C4_SPARK_RAM_REFERENCE_DELTA.md); O2AdvanceIncrement differs by one additional stock-source read. The earlier report is a selected experimental C4 structural graph, not the stock source inventory. This difference is an unresolved cross-scope evidence discrepancy, not a verified firmware or scanner defect. Do not infer absent consumer from a missing decoded reference; preserve ordinary and existing interface semantics. No active diagnostic execution or new access mechanism. This lexical screen is not a global numeric/indirect or dynamic reference proof.
## Independent report arithmetic
Parsed all eleven data rows of RAM-OWNERSHIP-42 (blob af2aa8058e9ce0123e2f057a15fb4480fcf42ebc): direct 36 reads +17 writes +1 RMW =54, zero wide direct. Finite indexed incidences 82 read +12 write =94; partial 43 read +10 write =53. Total 147 indexed site/byte incidences over those eleven bytes, not 147 unique instructions, not additive to the 42 candidate sites and not evidence of runtime admission. These are distinct counting units. Recomputed reset range sets from RAM-OWNERSHIP-35 and 43: cold955, warm835, intersection835, cold-only120, warm-only0. This verifies prior range arithmetic, not all initialization behavior or retained data validity. 
## Status
Record the stock-source versus experimental-graph mismatch for later exact-image evidence review. No new owner-row coverage: 30/42 unchanged. No new allocation, actual application defect, firmware/ASM/FLASH/calibration/XDF/EEPROM/emulator/CI/hardware changes. No native test, fresh ROM reconstruction/hash, or standalone CLI. Stock-first and parallel emulator task unchanged.
