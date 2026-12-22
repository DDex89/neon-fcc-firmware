# FCC Stock S01 — SCI-REGRESSION-44 pinned-source regression and registry reconciliation

2026-12-05. Follow-up to [SCI-RESET-43](FCC_STOCK_S01_SCI_RESET.md), [SCI-CPU-42](FCC_STOCK_S01_SCI_CPU.md) and [SCI-COMPOSE-41](FCC_STOCK_S01_SCI_COMPOSE.md). Preflight repository snapshot 4f3187b5a8eb9875bb19cbb1d47c9558cdbf711e. Reviewed recent FCC, SBEC3, ReCore, wiki and bench commit histories and canonical research register/worklist. Archived CPU16 transfer and Enhanced C4 evidence remain distinct. No new firmware research coverage claimed.

## Same-source-revision results
| Test module | Assertions | Execution |
|---|---:|---|
|test_fcc_sci_timed_model.mjs|641|Native Node|
|test_fcc_sci_configured_model.mjs|12416|Native Node|
|test_fcc_sci_tx_control.mjs|992|Native Node|
|test_fcc_sci_rx_control.mjs|1440|Native Node|
|test_fcc_sci_control_model.mjs|416|Native Node|
|test_fcc_sci_composed_model.mjs|1344|Native Node|
|test_fcc_sci_reset_lifecycle.mjs|33280|Native Node|
|test_fcc_sci_clock_bridge.mjs|19224|Equivalent JS|
|test_fcc_sci_control_bridge.mjs|19260|Equivalent JS|
|test_fcc_sci_composed_cpu.mjs|19716|Equivalent JS|
|Total|108729|10/10 PASS|

Seven standalone Node v22.16.0 processes exited 0; 50529 assertions. All 13 local dependency/test files were matched against the Git blob identities from the pinned snapshot before interpreting results. The three synthetic CPU/timer suites were separately executed using the exact pinned connector sources in combined JS (imports/exports and direct-entry CLI wrappers removed), 58200 assertions across 36 configurations, all pass. Final clocks match previous reports (646/3846/5126 E; 650/3850/5130 E; 738/3938/5218 E). This is mixed-environment same-revision regression, not a full standalone Node run. The 108729 assertions repeat existing coverage, not new evidence counts.

## Reproducibility identities
Native model blobs: timed 2a86046bf607bb2b348b8bd9437e3a7e19cf861c; configured 9e942aafd88d81668c25a9f1dcbd7286f671929c; TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e; RX 956ea1b8f6529479dcd665aada957b04b35f6449; control 774c3ed1e8a5bfd9641754225ba0b597267df4e7; composed 9d215e1e6b6c121282e8c79755379eb9d880a97f.
Native test blobs in table order: 5ed910a120eee34934bbd1b224d7f3d564e27341, a95946308c129b63b7eceecc9f762ddb47f84956, 905e71bceae40030cd41e6137c4589840761482b, 7ad1513aa672c790d5d71f61c621e59436384289, bd2d6ea8c75a080f0961df9e7246e450485c1bb6, ea08e224b037f24c6e8fd3014ef3d6bfddd2467a, a57de687a03dcba57721ffb60d4b6987e9b54458.
Equivalent-JS CPU/timer blobs 5999dce85a74501bb8c99e82fd85ebedbcf558df / a30cabead19ac4fc55d1756657acc53db28f42d8; clock/control bridges 79a673fd7045793453dfca70a6cf5a8f0bc709af / 80af4f88336555e1179d964e2de3b5c0e5e20f6f; three test blobs 047229c0f9410ebbdad49693180c62050b2afb23 / f58f85e621e29c3652834d572c4530ed46e0b875 / 8a773952a5ac4f3c4b7a6e1bbd37cb6e7a3f903c.

## Limits and remaining tasks
Direct git access failed due to DNS; native integration dependencies not fully materialized. Three CPU/timer tests still require standalone module execution. No full ECU RESET, actual ROM execution, serial IRQ, physical validation, or new diagnostic-session result. Next: exact-source native integration regression and generic reset lifecycle qualification, then review remaining peripheral conformance gaps. F04 remains open, and the stock-first S01 gate is unchanged. No production firmware/ASM/FLASH/BIN/XDF/calibration/CI/hardware modifications. Keep native stock execution evidence (DTC-IRQ-34) separate from generic model regressions.
