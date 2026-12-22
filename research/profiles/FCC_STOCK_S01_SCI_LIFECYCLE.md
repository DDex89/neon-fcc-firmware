# FCC Stock S01 — SCI-LIFECYCLE-45 synthetic host restart epochs

2026-12-05. Follow-up to [SCI-REGRESSION-44](FCC_STOCK_S01_SCI_REGRESSION.md) and [SCI-RESET-43](FCC_STOCK_S01_SCI_RESET.md). Preflight bench revision 84900c743d1e220d44e3207c5fb74d5818bf6a66; current register and F04 worklist reviewed, separate CPU16 and Enhanced lanes unchanged.

## Scope and lifecycle distinction
The existing CPU start() initializes instruction state and resets its local cycle counter to zero; it is not a complete peripheral reset. Reusing advanced peripheral objects across this operation is not supported by their monotonic-clock contracts (source review, not a failed stock execution). Local SCI reset retains elapsed peripheral time and selected SCR bits. A host restart can instead construct fresh CPU/timer/SCI instances with zero-based local clocks and an explicit external epoch offset. This is a synthetic host convention, not a new hardware reset implementation or a claim about RAM retention, reset vectors, power-on reset, COP, oscillator startup, or ECU behavior.

## New evidence
Synthetic NOP-only HC11 fixture with dummy constructor metadata, no firmware. Three baud settings, two timer-order modes, wordBus on/off = 12 configurations. Four host epochs per configuration; cancel selected queued or completed synthetic peripheral work, retire old instances, create fresh instances, carry only explicit SCI SCR bits and accumulate elapsed cycles externally. Checks cover fresh clocks and register state, scratch isolation, retained old histories and their isolation, local shared clocks, retirement cancellation, and retained SCR. Direct host register writes and supplied synthetic RX, no diagnostic requests or interrupt acceptance.

48 epoch cases; 53184/53184 grouped assertions passed in combined equivalent JS execution. Exact saved test and pinned model/core sources fetched and rerun, same result. No double counting of rerun. Existing models and CPU/timer code unchanged. No full ECU RESET, native firmware session, hardware test, or new stock execution. Node v22.16.0 available; direct git ls-remote failed (DNS); required native CPU/timer dependencies not materialized. Standalone Node execution of this new integration test and three earlier integration suites remains open.

[Test](../tools/test_fcc_sci_host_restart.mjs) commit e60034e6532e859518833e3805c0df009322b67c, blob 4cb52f8e33e51dcde8303f97664defabc1e30e1e. Pinned model/core blobs: CPU 5999dce85a74501bb8c99e82fd85ebedbcf558df; timer a30cabead19ac4fc55d1756657acc53db28f42d8; timed SCI 2a86046bf607bb2b348b8bd9437e3a7e19cf861c; TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e; RX 956ea1b8f6529479dcd665aada957b04b35f6449; composed 9d215e1e6b6c121282e8c79755379eb9d880a97f; bridge 80af4f88336555e1179d964e2de3b5c0e5e20f6f.

## Next
Prioritize native integration dependencies and generic peripheral conformance; retain the real ECU reset and ordinary stable diagnostic-session gates as open. Host epoch fixture is not a reusable complete ECU reset API. S01/F04 OPEN. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
