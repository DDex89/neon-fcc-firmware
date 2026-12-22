# HC11-CORE-QUALIFICATION-09 — word-access callback contract

2026-12-05. OPEN. Reconciled parallel phase 08 with MD/JSON registry. CPU core unchanged `ab66b128d0b6ef3e836623676fa70b05c731e812`. Native synthetic phase-08 evidence preserved: [raw output](HC11_CORE_QUALIFICATION_08_NATIVE_RUN.json), blob `2d7acd3c26744e2cdc85fa2e2fc823bccbc9b359`.

New [test](../tools/verify_hc11_word_hook_contract.mjs), blob `bbf5eaf152876c9c5663232d5e336ed826c46db0`: 24576 cases / 172032 checks / zero failures. Published test function body re-executed after fetch in session JS. The test covers normal extended word load/store for D, X and Y, four aggregate/fallback read/write combinations, all 256 CCR seeds and eight representative data values. Verified logical byte/word callback order and metadata (instruction location, opcode, page, start/end/cost), afterCycles/afterInstruction order, total modeled cycles, register context and ordinary data transfer. Not physical bus slot qualification. No native CLI invocation of this new test in this session.

Reproduce in checkout: `node tools/verify_hc11_word_hook_contract.mjs`.

Phase-08 fixed 22-suite native report and contract unchanged. New matrix is separate evidence, not represented as a new full native regression. Earlier integration blockers retained; existing manifest pins not changed. Remaining hardware exception/TEST/late arbitration/physical timing and integration gates open. No changes to existing native manifest, core, firmware, calibration, XDF, CI or hardware. RAM-OWNERSHIP-49 remains paused at 30/42; 37 potential ROM bytes unqualified.
