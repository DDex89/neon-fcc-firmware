# FCC Stock S01 — SCI-CPU-42 synthetic shared-clock integration

2026-12-05. Follow-up to [SCI-COMPOSE-41](FCC_STOCK_S01_SCI_COMPOSE.md). Existing CPU, timer, and SCI model files unchanged. Reuse the register-aware bridge from SCI-CONTROL-39 with the composed RX/TX model.

## New evidence
Synthetic HC11 instruction-only fixture with dummy constructor metadata; no stock ROM or diagnostic protocol. Twelve configurations: three fixed BAUD settings (01h,12h,22h), both timer order models, wordBus on/off. CPU writes BAUD/SCCR2 and queues a synthetic TX byte during preamble; timer word read/write; synthetic RX byte; CPU reads status/data/status into separate scratch bytes after the modeled idle interval. Expected status 240, data 51, cleared status 192. Verify shared CPU/timer/SCI/RX/TX clock after each instruction, TX order and local SCI reset followed by continued CPU execution.
19716/19716 grouped assertions, all pass; exact saved-source equivalent JS rerun identical, not counted twice. Final clocks 738/3938/5218 E for the three rates respectively. No actual full ECU reset, serial IRQ, firmware diagnostic traffic, sub-bit or physical qualification.

[Test](../tools/test_fcc_sci_composed_cpu.mjs), commit 8b0d29227e9c27a827fcc1f61ed8a1d7cb80971d, blob 8a773952a5ac4f3c4b7a6e1bbd37cb6e7a3f903c. CPU blob 5999dce85a74501bb8c99e82fd85ebedbcf558df; timer a30cabead19ac4fc55d1756657acc53db28f42d8; bridge 80af4f88336555e1179d964e2de3b5c0e5e20f6f.

## Native Node module verification
Node v22.16.0 available; git ls-remote failed due to DNS (github.com). Reconstructed five local source files from connector text, verified exact Git blob SHA-1 before executing the original standalone test module:
- timed model 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- TX control 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- RX control 956ea1b8f6529479dcd665aada957b04b35f6449
- composed model 9d215e1e6b6c121282e8c79755379eb9d880a97f
- composed test ea08e224b037f24c6e8fd3014ef3d6bfddd2467a

Native node test_fcc_sci_composed_model.mjs exited 0: 1344 checks,192 cases,32 BAUD configurations. This is a rerun of SCI-COMPOSE-41, not new coverage. The new CPU integration module was executed via equivalent JS, not native Node; remaining standalone CPU tests and broad regression remain open. Previous 55733 assertions plus19716 new =75449 selected generic SCI assertions, not a new full-suite rerun in this stage.

## Remaining
Full ECU reset lifecycle and physical peripheral conformance remain open; next qualify generic reset lifecycle and native regression infrastructure. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes. S01 OPEN.
