# HC11-122 — residual peripheral requirements and qualification routing

2026-12-06. Documentary requirements review, following HC11-121 owner-run evidence reconciliation. Sources: [SCI-SCOPE-53](FCC_STOCK_S01_SCI_SCOPE.md), [RESET-EVIDENCE-57](FCC_STOCK_S01_RESET_INTEGRATION.md), [HC11-100](HC11_SOFTWARE_READINESS_100.md), [HC11-117](HC11_G6_G7_RECONCILIATION_117.md), [HC11-120](HC11_HOST_BRANCH_REPLAY_120.md). No new model execution or firmware changes.

| Requirement | Current evidence | Disposition / next prerequisite |
|---|---|---|
| Ordinary SCI 8N1, ADC settled conversions, timer dividers and nominal rollover | HC11-103, 105–110, 112/113, 116; local replay 115/118 | PASS within selected modeled scope; stop repeating nominal matrix |
| Host restart policy and branch-local time | HOST-LIFECYCLE-60, HC11-101/102, 119/120 | PASS within bounded synthetic fixture; not device restart |
| SCI nine-bit word | SCI-WORD-52 separate reference, not integrated into ordinary baseline per SCI-SCOPE-53 | Requirement-driven; first establish documented ordinary bench use and independent reference |
| SCI wake, receiver wake-up, break | SCI-SCOPE-53 outside ordinary baseline | Deferred until documented use; no assertion of stock non-use |
| BAUD reset convention | RESET-CONTRACT-55 / RESET-EVIDENCE-57 two explicit alternatives | Unresolved reference discrepancy; do not silently choose hardware semantics |
| INIT/SPCR | RESET-EVIDENCE-57 selected backing-byte values | Actual relocation/SPI not implemented by this fixture; require independent documented contract before changes |
| Complete reset and actual retention | RESET-EVIDENCE-57, STORAGE-EVIDENCE-58 | Separate full-device acceptance and authorized physical reference required |
| Electrical sampling and timing | SCI-SCOPE-53, HC11-100 | Physical qualification deferred |
| Independent second-host reproduction | HC11-115/118/120 owner-host repeated evidence | Separate provenance gate, not functional coverage gap |

## Next acceptance action

Review the documented ordinary serial word reference and bench requirements for a specific independently justified non-8N1 use case before extending the model. If no such use is documented, keep the optional feature deferred and continue other documented ordinary bench requirements. Preserve distinction between source reference, model behavior, native evidence, and measured device behavior. Do not turn unknown or deferred capabilities into PASS, infer hardware semantics from backing bytes, or count replay as added coverage.

No new runtime assertions; historical accounting 77 leaf paths / 513371415 recorded assertions, 11246608 owner replayed assertions in HC11-115/118/120 excluded from increment. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No changes to CPU core, models, firmware, calibrations, CI or hardware.
