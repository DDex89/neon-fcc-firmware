# HC11-G06-F02-F04-DYNAMIC-ADC-HANDOFF01 — documentary COMPLETE; cross-group integration OPEN

Preflight group06 532a588674c93eaae8adec5863d664bbef3c9006; group02 79cc4e03e15adfdc9f82b5afa5ae3ccb90712278; main a4c99e614dd7d69fbaa5a2050acb9d56919884c7. Read-only comparison of other branches; no merge or changes outside group06.

## Concrete dependency

Group02 F03 B4CC heat reconciliation (blob 56b3d8603ac5f187bdfa2e1ba425de8eb6e21867) explicitly names dynamic ADC integration as a group06 dependency. F04 B4F3 cool IRQ provenance (a6f16e5768d1d157abf84e797eeb89da5f823b51) requests review of group06 dynamic ADC interface and closes only the actual-retirement observer discrepancy for its selected trajectory. F02 initialization class report (fe796f114f8721b3e5eb7fd45c28ccaf0a9a4e65) identifies additional class-B stock initialization as group02 work, not a new generic COP requirement. Do not duplicate stock lifecycle or repeat historical heat/cool trajectories. Existing S01 heater/Link/COP study (8ad1e17c5c5facdd955f34c8a825cd8be994ce3f) uses assumed watchdog intervals and conditional reset; does not establish actual CONFIG, phase or rate.

## Independent source identity audit

Reopened original RATES01 ZIP, SHA-256 b22ff4e7d46fe00bf816bc82d8fbe9e991b0e838cafb54c0f79258b4f14f00be, Git blob 242f4fc1a69529daae8ea43fb550307c14b8e73a: CRC and all ten manifest hashes PASS. Compared its 23 dependency identities (exclude RATES01 entry test) against current group06, RUNNING-RATES01 pin 67cfa0fb415b821d4993277b68bc296791a29c9b and group02 recursive trees. Group06 current and candidate pin both match 23/23; group02 19/23 identical, zero differing shared paths, four paths absent. This is a comparison of the prior dependency inventory, not a new exhaustive import analysis or runtime test.

| Absent in group02 pinned tree | Group06 Git blob |
|---|---|
| tools/hc11e_dynamic_adc_fixture_20261213.mjs | 0976556dd7b69f65e592e94c47fc45649957e7c4 |
| tools/hc11e_reset_peripheral_dynamic_20261213.mjs | 20a9947b8662429d250650b808072b49d04194f0 |
| tools/hc11e_fcc_spi_route_dynamic_20261213.mjs | ac5528a67f0883b206cb8eed9dffca1401073a2b |
| tools/hc11e_fcc_unified_dynamic_20261213.mjs | 878910c855a0f06c8017439702b1c98d2e1a967c |

The four sibling modules exist in group06; do not merge the branch wholesale or replace the original shared core. Core/timing blobs ab66b128d0b6ef3e836623676fa70b05c731e812 and a30cabead19ac4fc55d1756657acc53db28f42d8 are identical in both inspected trees.

## Proposed common acceptance reference — group02 decision required

Candidate B4F3 5269709, reported original size 60928 bytes and SHA-256 d4e9992a6d9a7e9bff33f8cf7bb882ea22d677deee0ebe80cb993d76838e9d98 from F04 provenance. Not a newly verified ROM payload. Select one bounded ordinary ADC consumer observation from the already recorded trajectory, not the whole long cool run. Group02 owns input identity, reference scenario, ordinary observable contract and stock lifecycle. Group06 owns finite raw ADC row capture, clock and publication contract. Confirm the exact part/CONFIG/OPTION and E-clock assumptions or state unknown; do not infer target rate/phase from conditional historical watchdog tests. Compare selected unchanged-input observations first, including sample identity and retired consumer observations, then a single independently specified dynamic input case only if relevant. Physical/analog calibration and full lifecycle remain separate.

Available evidence: INPUT01 bd00de819439986b2b215dd2c78c0ad545c71081 (11864 checks per run); UNIFIED01 2bf01f8cab0d06abda3fa7ed3555b9061a6c7b39 (32 direct and 32 CPU compositions plus 2 parity histories, 25892 checks per run); COP-BOUNDARY01 bcef5d19108cfd582a4bd716b0ecd319c71679c0 (36 synthetic histories); RATES01 7a13866b66098e0b4fc525a4cfb835662dc64bbe (12 histories). Finite E-clock ADC provider captures immutable eight-byte row at command write; modeled results and boundary observations only. No analog accuracy, continuous SCAN/RC qualification, general IRQ arbitration, or exact ROM admission inferred.

## Residual priority

HC11-100 stop rule (350ed5d51fa4280ea24173e5f7280d46e265f340): finish existing RUNNING-RATES01 native gate before expanding optional COP matrices. Test 5516c8e55c9cb4c90cea47dbecd5d021b6a310c6 and launcher 3bdeb9a03b7cfdedf913cc6af6ecaae3091f0fe1 remain pinned; no new artifact observed. Assistant runtime direct Git DNS still failed during this cycle; owner reports their own DNS repaired. Do not conflate these environments. Full module run not executed here. Disabled-COP and service/deadline tie interface results remain bounded doubles evidence, not complete integration. No concrete new stock requirement for additional optional COP combinations established in reviewed documents.

Group01 handoff: record documentary dependency comparison COMPLETE and exact missing four paths in group02 as of its pin, zero new runtime assertions. Group02 handoff is published here for coordination, not delivered to a separate chat or accepted by group02. G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED. No firmware, source-model, main, CI, common registry or other-group changes.