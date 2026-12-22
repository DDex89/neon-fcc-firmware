# FCC Stock S01 — SCI-RESET-43 native generic peripheral lifecycle regression

2026-12-05. Follow-up to [SCI-CPU-42](FCC_STOCK_S01_SCI_CPU.md). Existing models and CPU/timer core unchanged.

## New evidence
Pure character-level SCI model only; no firmware or diagnostic protocol. Across 32 BAUD settings, ten reset offsets around modeled preamble, TX completion, RX completion and idle boundaries, four supplied error combinations and two status-snapshot choices: 2560 cases. Independent expected event counts and flags for the chosen synthetic timeline, reset register state, cleared pending RX/TX and arming state, preserved elapsed clock and completed history, discarded-event accounting, repeated reset, no stale events, post-reset independent reception and transmission. All 33280/33280 grouped assertions pass. This is local peripheral reset, not full HC11/ECU reset or physical timing. Same-time events are processed before reset per fixture convention; no sub-bit priority claim.

## Native Node execution
Node v22.16.0; direct git ls-remote failed (github.com DNS). Reconstructed local copies from connector text; verified exact Git blob hashes before standalone module execution:
- timed model 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- TX model 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- RX model 956ea1b8f6529479dcd665aada957b04b35f6449
- composed model 9d215e1e6b6c121282e8c79755379eb9d880a97f
- TX test 905e71bceae40030cd41e6137c4589840761482b: 992 checks,192 cases
- RX test 7ad1513aa672c790d5d71f61c621e59436384289: 1440 checks,320 cases
- composed test ea08e224b037f24c6e8fd3014ef3d6bfddd2467a: 1344 checks,192 cases
- [reset test](../tools/test_fcc_sci_reset_lifecycle.mjs), commit 6120de382ecbdb7c1095aa8d8885fd879254783e, local and committed blob a57de687a03dcba57721ffb60d4b6987e9b54458: 33280 checks,2560 cases.

All four standalone Node modules exited 0. Total selected native execution 37056 assertions (3776 previous assertions +33280 new),3264 cases. Prior reset test execution repeated, not counted twice. Cumulative previously registered generic SCI assertions 75449 +33280 =108729; not a full same-revision suite execution. Native CPU/timer integration tests not run this stage.

## Remaining
Full ECU reset lifecycle, complete native CPU/timer regression, actual peripheral conformance and physical validation open. No stock ROM, firmware diagnostic session, serial IRQ, production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes. S01 OPEN.
