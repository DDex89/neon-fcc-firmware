# FCC-stock/S01/F04-B4F3-COOL-IRQ-PROVENANCE
2026-12-12 (Israel local date). Group02. CONDITIONAL PASS for actual retirement/increment order, historical raw observer FAIL preserved. F04/S01 OPEN.

Preflight group02 f50e9615422412e14e5c1a112bf5b841ad48cef2, main 6b9f048996e2b27f7a0a2516c5ceef6138c4ec8b, group06 7bdff3a30cd92386efa66ee83b7386e0146d28e7, FCC 0b7958ef4356380294ff70af3cd4e54b306e02f4. Core/timing blobs ab66b128d0b6ef3e836623676fa70b05c731e812 and a30cabead19ac4fc55d1756657acc53db28f42d8 unchanged. Exact original 5269709 B4F3 length60928 SHA256 d4e9992a6d9a7e9bff33f8cf7bb882ea22d677deee0ebe80cb993d76838e9d98. Node v22.16.0 Linux. Isolated local directory not worktree. Original runner f27f6759cd2577fd40690edc86488fb82565eb0ea81af794ed6298eecda2a2d2; instrumentation only adds retirement, IRQ/RTI and counter-store observations. Only B4F3 Cool repeated. Same conditional seeded runtime111/B2FF, natural increment112, synthetic ADC/ACK, candidate CKP/CMP and scoped FDIV policy. No ROM changes or compression.

All 42 original row fields and 6 selected top-level fields match prior raw JSON exactly. 37409403 repeated instructions, 37440020 iterations, 117300502 E, 30617 balanced IRQ/RTI, 29691 heater IRQ, 1693 ADC conversions/4 aborts/0 early. Endpoint counter560/cool30, status80/80 -> CC/CC -> C8/C8, checksum3782, warm markerAAA5. No EEPROM writes. New and original runner exit1 (28/29, only counterOrder failed); independent audit exit0 2318/2318. 562 pre-arbitration observations versus 561 actual retired observations at 956A, 562 selected stores (initial FFFF and 561 increments). Actual sequence FFFF,0..559 and increment publication 0..560. No new unique functional trajectory credited.

| Event | E | PC | Counter |
|---|---:|---:|---:|
| IRQ FFE8 accepted before instruction | 50335969 | 956A | 232 |
| Entry complete | 50335981 | 1219 | 232 |
| RTI begins | 50336346 | 16B6 | — |
| RTI complete, exact registers restored | 50336358 | 956A | 232 |
| LDY immediate retired | 50336362 | 956E next | 232 |
| STD 0,X begins | 50336396 | 9583 | 232 |
| STD completes | 50336401 | 9585 next | 233 |
| Next observer | 50539458 | 956A | 233 |

389 E between IRQ admission and RTI completion, 82 retired ISR instructions incl RTI. No foreground instruction retired on entry, full A/B/X/Y/SP/PC/CCR restored. ROM 956A bytes 18 CE 10 00, subsequent selected store at 9583 ED 00. One actual 232-to-233 publication; each retired observation correlated with subsequent increment store. Root cause reproduced in exact replay: pre-arbitration observation, not double execution. No confirmed firmware defect. Prior B4C2 Heat witnesses not substituted for this one. Strict actual-retirement scope closed for this B4F3 trajectory; raw observer predicate remains FAIL.

Coordinator evidence:
- FCC_F04_B4F3_COOL_IRQ_PROVENANCE_20261212.md SHA256 7c464cfdd582bb1158e6f14f6d8a0c7a9b6aa03fd2af976762c1d6d0d312862f
- FCC_F04_B4F3_COOL_IRQ_PROVENANCE_20261212_EVIDENCE.zip SHA256 4fe069b53de995339f59727007ec3e20e6435552a263fa4c9958c631046a17c0, 16 files, CRC and 15 internal hashes verified; no ROM payload.
- original raw JSON 0176fdc5d540499f87a9e22a6f1a52e731d84db082897e0931f0280fd79c18d8
- new raw JSON 97710eca5ace19e282a381ffbf62de008a07edadbf9a2eef46fcfeab0fefaf5d
- instrumented runner aab1a75e8541adf200341d961d8c2cd4698525907635752db32db04c97a5e985
- independent audit 1f0f82d97944485958c019981b05ddafa2950d6a10201b7b4f7ded76ed369a13

Archive separately supplied, not uploaded by this text commit. No shared core, stock firmware, calibration, CI, hardware or central register edits. Group01 admission remains separate. No repeat of other timeout paths; next check group06 dynamic ADC interface, then natural runtime-to-heater qualification or another independent F04/F02 gap. Physical DEFERRED.