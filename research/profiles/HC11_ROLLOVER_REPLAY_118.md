# HC11-118 — focused rollover replay and G6 acceptance separation

2026-12-05. Preflight d7cf8f4431b0205b1c00599f74edb121f26a7c82. HC11-117 remains the gate reconciliation. No new runtime execution or production ECU activity.

## G7 remaining reproducibility item
HC11-116 owner-reported PASS lacks repeated execution and local source identity verification. All eight pinned input files match the complete preflight GitHub tree. Reuse the corrected HC11-115 replay logic (raw and CRLF-only normalized blob verification before/after each round, fixed subprocess, exit/stderr and stdout SHA-256 comparison), selecting only HC11-116. Historical runner and tests unchanged.
[Runner](../tools/run_hc11_rollover_replay_118.mjs), publication a1bd1e164a45e5ad67169d76c1f1b6bd18c03f73, blob 9f22c0be6b7b9162272f24787f7b0765e5dba1b7. Read back from publication.

Expected per round: 4 cases / 634208 instructions / 4 conversions / 1902700 assertions. Two rounds: 3805400 replayed assertions, zero new functional assertions. Run from checkout: node tools/run_hc11_rollover_replay_118.mjs. PREPARED / EXECUTION_PENDING; native syntax and execution not performed in this session. A successful owner-host replay does not constitute independent second-host or physical evidence.

## G6 remaining requirements
Reopened RESET-CONFORMANCE-54, RESET-CONTRACT-55, SCI-RESET-43, HOST-LIFECYCLE-60 and the actual reset fixture. The three initialization discrepancies described in RESET-CONFORMANCE-54 are already handled in the opt-in fixture contract; they are not newly found failures. SCI local reset has its own historical test evidence. The fixture exposes bounded NOP stepping and a selected snapshot, not a complete device reset transition. Two BAUD policies remain explicit conventions because the cited data sheet summary and figure conflict. INIT/SPCR values are backing bytes, not relocation or SPI semantics. Host state copying and branch-local time already qualified. Full device reset/retention, cause-specific semantics and physical validation remain open; no new generic lifecycle test is warranted without a documented requirement and reference. No assumed physical or production behavior.

## Disposition
G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Aggregate remains 76 leaf paths / 513371223 recorded assertions. No new execution, core/model/firmware/calibration/CI/hardware or RAM-OWNERSHIP changes.

## Owner Windows replay result — 2026-12-05

Owner console log after fast-forward to 75a9adb167f685ec4d45a142df460688580ce8bd: Node v24.22.1 / win32, PASS. Both HC11-116 runs returned 4 cases, 634208 instructions, 4 conversions and 1902700 assertions, exit 0, zero stderr bytes. Identical stdout SHA-256 cb01ac1448369d428b9fc824181e081b785c27ecd76a979f5b6b16e790d5b0e7. All eight canonical input hashes match after CRLF-only normalization; the runner verifies the recorded raw and canonical identities before and after each round. The complete remote tree at the pulled revision independently matches all eight pins and runner blob 9f22c0be6b7b9162272f24787f7b0765e5dba1b7. 3805400 repeated assertions, zero new functional coverage. Owner-host repeatability PASS; independent second-host execution and physical qualification remain unestablished. G6/G7 PARTIAL.
