# TCC-21 — FCC nominal relative TPS representation and publication

2026-12-06. Owner: Stock FCC, main. Technical PARTIAL; documentary comparison only. Preflight central MD 390008252bbdda8c649e87ce4089fb95249f0977, JSON 7f1a21e9aae5a4b3070d627e3c704502d20e9bcb (431 researchDeltas), worklist cda0a8ea194964c70b96085fea7596a0f3c19264, FCC index d4a0db19c7288df5f409ca7ec178489db425f801, SBEC3 index 8b561b4f20d545a17eff0942384cdf54c9fe3517. Reuse TCC-20, MAIN-43, FCC F02 diagnostic representation and existing reset evidence.

Four current source files read, selected ordinary relative-throttle publication compared:
- src/code/32_throttle_baro.asm: 7bfb8b600faf2914ff6a91e3bb0810cc187ab12f
- src_b4c2/code/32_throttle_baro.asm: 2b8dde05d1183d12f5a3e362a01941a6c6ca8fc2
- src_b4f3/code/32_throttle_baro.asm: d407865a69e9f3116d5e6b6481f6dcece8152f65
- src_b559/code/32_throttle_baro.asm: db01b231f1fa8e4a50e909e75ca5377687ae6950

All four selected publication sequences match after local-label normalization; ordinary relative representation is max(0, processed TPS minus the baseline at the point of publication). Static source ordering places subsequent baseline adjustments after this publication, so the published value need not reflect the final baseline of a call. This is scoped to paths reaching the reviewed operation, not a global first-use or branch reachability claim. Earlier chat static review distinguished key-on correction, session learning and transition-state handling; separate reset documentation describes cold initialization. Existing FCC diagnostic report uses a different absolute representation; do not equate physical voltage, angle and relative code.

Four source observations, no native or new model execution. Initial lexical search used an incorrect store-mnemonic pattern; corrected and reread four files before accepting the selected comparison. No inference of complete learning equivalence, warm retention, full startup behavior, physical scale or SBEC3 equivalence. TCC-21 PARTIAL, TCC-20 PARTIAL; F02/S01 OPEN. Physical deferred. No firmware, calibration, XDF, emulator, CI or hardware changes.
