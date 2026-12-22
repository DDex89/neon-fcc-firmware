# FCC Stock S01 — SCI-CONFIG-38 isolated configuration lifecycle

2026-12-05. Follow-up to [SCI-INTEGRATION-37](FCC_STOCK_S01_SCI_INTEGRATION.md). Existing polling, fixed-BAUD timed model, bridge and CPU/timer cores unchanged.

## Scope
Motorola MC68HC11E Family Technical Data Rev.4, sections 7.8.2–7.8.5, especially SCCR2 TE/RE and Figure 7-7 BAUD reset: https://manuals.plus/m/dc7622db1dcbb41396a8864a9dca5fde16b32b140002f7589e14f496839de575 .
Classic HC11E 8N1 selected subset. Wrapper exposes BAUD and SCCR1/2, idle-only speed changes, TE/RE gating, a one-character preamble delay, reset retaining SCR[2:0] and clearing prescaler/control bits, cancellation of modeled pending TX/RX, monotonic peripheral time and historical completed TX log. No claim of full register accuracy. SCCR1 restricted to zero, SCCR2 to TE/RE. Preamble is a delay/guard, not full shift/holding/TC/TDRE behavior during preamble; no buffering during preamble. Unsupported configurations and busy changes rejected as model guards, not claims of hardware rejection. Idle BAUD change recreates fixed-rate model, resetting internal latch/arming state; no unread data permitted. Reset discards queued synthetic receive events, not a claim about external physical signals. Indeterminate data/ninth bits represented deterministically; no IRQ enable bits, wakeup, break, 9-bit mode or test bits modeled.

## Evidence
32x32 idle BAUD combinations, 1024 cases; 32 additional reset-with-pending-work cases. 12416/12416 grouped assertions passed. Includes disabled TX/RX guards, frame arithmetic, enable delay, post-preamble transfer, receive flags, SCR retention, reset monotonicity, completed history, abandoned synthetic events, invalid-mode guards. Equivalent saved-source JS rerun identical; not counted twice. No stock ROM, diagnostic messages, serial IRQ, CPU/timer bridge integration, standalone Node CLI, physical timing or broad regression executed.

Base model blob 2a86046bf607bb2b348b8bd9437e3a7e19cf861c; wrapper 9e942aafd88d81668c25a9f1dcbd7286f671929c; test a95946308c129b63b7eceecc9f762ddb47f84956.
[Model](../tools/fcc_sci_configured_model.mjs) commit 8617b666be6bf36a978c2df04f55fc6af6136f51; [tests](../tools/test_fcc_sci_configured_model.mjs) commit 6401b9cdb32476d6200a8d125cd1827898f82022.

## Next
Qualify remaining generic SCI register and preamble semantics, then integrate reset/configuration lifecycle into the synthetic clock bridge. S01 OPEN. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
