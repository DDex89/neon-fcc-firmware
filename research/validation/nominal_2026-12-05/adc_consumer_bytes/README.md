# FCC stock ADC compensation — named calibration byte-span reconciliation
2026-12-05. Static data comparison only; no ECU execution or physical qualification. Follow-up to [catalogue comparison](../adc_consumer_catalogue/README.md).
Source snapshot [FCC 69cebe5](https://github.com/DDex89/neon-fcc-firmware/tree/69cebe5d65e113567a6f4571d387de5dc44c3cce): [5007033](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/src/cal/5007033.asm) blob 5350e098bdc446bac4be744a656431bd654d4e51; [5269718](https://github.com/DDex89/neon-fcc-firmware/blob/69cebe5d65e113567a6f4571d387de5dc44c3cce/src/cal/5269718.asm) blob e57ec8e4e7d16e15c44d218b1077f9995866ba1a. Catalogue diff blob 5f6e7c49d9c114c301f389c7d225befad1ea01b4.

Method: in-session JavaScript extracted each named calibration declaration up to the next explicit label or comment separator, expanded dc.b and dcb.b literal byte declarations, checked equal span lengths, compared corresponding byte values and joined the documented difference counts. Span lengths include any literal padding within the declaration; not claims of active table lengths. Initial parser rejected dcb.b; repeat after explicit repeat-byte support completed.

| Name | Bytes per variant | Different bytes | Catalogue difference count |
|---|---:|---:|---:|
| STFBAR | 39 | 0 | 0 |
| STFTMP | 15 | 0 | 0 |
| STRTFL | 39 | 10 | 10 |
| EPPMUL | 27 | 5 | 5 |
| BATOFF | 19 | 12 | 12 |
| MAPFAC | 15 | 0 | 0 |
| CURV3D | 93 | 69 | 69 |
| CLDLDP | 93 | 68 | 68 |
| CLDLDI | 93 | 68 | 68 |
| BAROCP | 15 | 0 | 0 |
| BARENR | 15 | 8 | 8 |
| BARMAP | 15 | 5 | 5 |
| BARRPM | 31 | 0 | 0 |
| AIRTMP | 19 | 8 | 8 |
| AIRMAP | 11 | 10 | 10 |
| AIRRPM | 11 | 6 | 6 |
| BASCHG | 15 | 12 | 12 |
| BARAIS | 15 | 0 | 12 |
| BARFLR | 15 | 0 | 0 |
| Total | 595 | 281 | 293 |

All 19 pairs have equal declaration lengths. Twelve named spans differ, seven match; 18/19 difference counts agree with catalogue. BARAIS is the sole attribution discrepancy. Its own 15-byte span, including the seven-byte two-breakpoint representation and eight remaining bytes, matches. Adjacent TABLEc681 (15 bytes) also matches, whereas TABLEc690 (28 bytes) differs in 12 positions. The full BARAIS-to-ACCTBL grouping therefore agrees with the published aggregate of 12 differences; these are not differences in BARAIS itself. TABLEc690 semantic ownership remains unqualified. Across the named spans and these two additional labels, 638 bytes per variant were compared, 293 differ. This refines the earlier catalogue-only 13/19 count to 12/19 named spans and does not reinterpret the separate unidentified original 11/19 selection.

No fresh ROM reconstruction or hash verification, firmware execution, interpolation or physical calibration. No changes to stock source, calibration, models, firmware, CI, hardware. S01 remains OPEN. Reuse earlier historical test counts without increment. Next: independent nominal numerical reference comparison, with explicit active table boundaries and verified units; TABLEc690 documentation attribution remains a separate open item.
