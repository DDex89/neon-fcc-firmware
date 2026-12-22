# FCC Stock S01 — SCI-COMPOSE-41 generic peripheral composition and regression

2026-12-05. Follow-up to [SCI-RX-40](FCC_STOCK_S01_SCI_RX.md) and [SCI-CONTROL-39](FCC_STOCK_S01_SCI_CONTROL.md). No earlier model changed.

## New evidence
Separate composed character-level 8N1 model combines TX control, RX latch including IDLE, selected BAUD/SCCR registers, common monotonic time and local reset. New stable synthetic tests cover simultaneous RX/TX, error metadata combinations, status and data reads, independent TX/RX clearing, IDLE during TX, configuration guards and reset cancellation. Rejected control changes leave state unchanged in selected tests. No actual ROM, diagnostic protocol or external equipment used.

192 cases over all 32 BAUD settings; 1344/1344 grouped assertions pass. Re-read saved sources and rerun all eight previous/current generic SCI test functions in combined JS execution: 641 + 12416 + 19224 + 992 + 416 + 19260 + 1440 + 1344 = 55733 assertions, all pass. Prior 54389 are regression assertions, not new coverage. Standalone Node CLI not launched.

[Model](../tools/fcc_sci_composed_model.mjs) commit 9a8b636293de99688f5e0c871c16561a40f21671, blob 9d215e1e6b6c121282e8c79755379eb9d880a97f; [tests](../tools/test_fcc_sci_composed_model.mjs) commit 4dddc9ac7dc7d10beabbe3733f49eb3672ab18b0, blob ea08e224b037f24c6e8fd3014ef3d6bfddd2467a.

## RX FE-only branch disposition
Source-level invariant of the existing character model: FE is introduced with RDRF on accepted input; overrun retains existing flags; a status snapshot that observes FE also observes RDRF; data read clears the observed flags together. No accepted frame can install FE while RDRF remains set. Reset clears both. Thus FE without RDRF is not established as reachable through the modeled API. This is a model limitation, not a claim about hardware. The FE-only transfer-block branch remains unqualified; no artificial mutation of internal flags, no removal of the branch.

## Remaining
Conservative idle BAUD/RE guards, boundary timing and supplied RX errors remain. Composed model has not yet been integrated into CPU execution (older bridge regression is not proof of new composition). No full reset, SCI IRQ, ordinary firmware session, physical timing, wider emulator regression or hardware qualification. Next generic synthetic CPU integration and peripheral conformance review. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes. S01 OPEN.
