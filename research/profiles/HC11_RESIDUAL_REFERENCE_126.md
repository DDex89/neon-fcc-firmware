# HC11-126 — residual requirements and BAUD reset reference reconciliation

2026-12-06. Follows HC11-125; current register preflight contained 343 researchDeltas, including HC11-125 and FCC-stock/S01/ADC-CONSUMER-OWNER-REPLAY-20261206.

## ADC routing

Targeted documentation search in neon-fcc-firmware for continuous scan, ADC scan and acquisition modes did not establish a required ordinary FCC continuous scan use case. The documented finite group acquisition remains covered within the previous scope. Keep continuous scan as OPTIONAL_DEFERRED for the general-purpose emulator; this does not prove absence from every firmware variant or qualify the integrated model.

New parallel owner ADC mathematical replay (409a2f23cba10c3d9fff24fc5faff8ff7a1f737a) reports 69307478 core and 45 historical summary assertions, 24/24 field groups matching. Reuse its evidence without incrementing HC11 functional coverage.

## BAUD reset reference

RESET-CONTRACT-55 and RESET-INTEGRATION-56 already qualify two explicit synthetic alternatives. No repeat matrix needed. Independent primary-document reconciliation:
- [M68HC11E Data Sheet Rev.5.1, p.84 section 5.3.7](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf#page=84): reset summary states a fixed 0x04.
- [p.37 register overview](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf#page=37), [p.113 Fig.7-7](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf#page=113) and [p.115 SCR description](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf#page=115): upper five bits cleared and lower three unaffected.
- Additional [M68HC11E Series Programming Reference Guide Rev.2.1, p.29](https://www.nxp.com/docs/en/reference-manual/M68HC11ERG.pdf#page=29) corroborates the bit-level retention diagram. Page images of all five references reviewed.

The detailed register convention has stronger documentary support for a modeled reset with a known prior state. Retain both existing fixture alternatives without changing defaults; the fixed 0x04 summary is not silently discarded. No proof that either convention represents a particular FCC silicon, power-on condition or external reset. Exact hardware semantics remain OPEN until identified-device evidence. This is a reference-level preference, not a new implementation or test result.

## Next routing

G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Independent second-host reproduction of pinned existing nominal suites remains a provenance gap, not new functional coverage. Prioritize this over duplicating covered tests; preserve actual device reset/retention and physical qualification as separate gates. Historical HC11 total 77 paths / 513371415 assertions unchanged. No new model execution; no core, firmware, calibration, model, CI or hardware changes.
