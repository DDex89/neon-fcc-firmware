# FCC Stock S01 — SCI-RX-40 isolated receiver qualification

2026-12-05. Follow-up to [SCI-CONTROL-39](FCC_STOCK_S01_SCI_CONTROL.md). Previous models unchanged.

## Scope and evidence
Motorola MC68HC11E Family Technical Data Rev.4 sections 7.7, 7.8.4, 7.10 (receiver flags), https://manuals.plus/m/dc7622db1dcbb41396a8864a9dca5fde16b32b140002f7589e14f496839de575 .
Isolated character-level receive latch with supplied error metadata, RDRF/IDLE/OR/NF/FE, status-then-data clearing, overrun retaining unread data, no repeated IDLE until new activity, local reset and receiver enable guard. Full character idle interval measured conservatively from modeled frame completion; equal-time tie recognizes completed idle interval before next start. These are explicit abstraction conventions, not sub-bit hardware observations. Reset data represented as zero although hardware contents are indeterminate. Receiver disable with queued frames is a model guard.

320 synthetic scenarios across all 32 classic BAUD settings, 1440/1440 grouped assertions. Per setting: idle/rearm case, four error combinations with overrun and recovery, four idle gap cases, one reset/enable case. Saved-source equivalent JS rerun identical, not counted twice. The separate FE-only transfer-block branch is not independently exercised. No claim of full noise/framing detection, physical IDLE threshold, or actual firmware timing. No stock ROM, diagnostic traffic, serial IRQ, full reset or CPU integration in this matrix. Standalone Node CLI and broader regression not launched.

## Artifacts
[Model](../tools/fcc_sci_rx_control.mjs) commit 281caa1859a71ad33dff7cd6ba9c7d81bbddf81e, blob 956ea1b8f6529479dcd665aada957b04b35f6449.
[Tests](../tools/test_fcc_sci_rx_control.mjs) commit 547e7802d05ae2454c48c3f9e76d1b8951efa27b, blob 7ad1513aa672c790d5d71f61c621e59436384289.
Rate helper blob 2a86046bf607bb2b348b8bd9437e3a7e19cf861c.

## Next
Generic receiver conformance, composition with TX/control and synthetic CPU clock lifecycle, and regression. S01 OPEN. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
