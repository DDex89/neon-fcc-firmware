# HC11-CORE-QUALIFICATION-10 — native byte and word callback qualification

2026-12-05. OPEN. Current core `ab66b128d0b6ef3e836623676fa70b05c731e812`. Node v22.16.0. Existing local phase-08 source copy verified by Git blob; exact phase-09 test restored and hash-verified. Published new byte test matches executed local source.

| Test | Cases | Assertions | Exit | stderr | Elapsed |
|---|---:|---:|---:|---|---:|
| [Word hook](../tools/verify_hc11_word_hook_contract.mjs) | 24576 | 172032 | 0 | empty | 0.330 s |
| [Byte hook](../tools/verify_hc11_byte_hook_contract.mjs) | 65536 | 458752 | 0 | empty | 0.471 s |

Both native PASS, no failed assertions. Word hook is a native replay of prior phase-09 evidence, not new independent coverage. New byte matrix covers ordinary loads/stores A/B, direct/extended/indexed X/indexed Y, eight representative values, all CCR seeds and four callback combinations. Tests read override, write ownership, logical callback ordering, instruction metadata, modeled cycle totals, context and adjacent data. Physical bus cycles and peripheral integration not established.

Reproduce in checkout:
```bash
node tools/verify_hc11_word_hook_contract.mjs
node tools/verify_hc11_byte_hook_contract.mjs
```

Fixed phase-08 22-suite native evidence and manifest preserved. Earlier integration blockers not retested; no new DNS assertion. No core, firmware, calibration, XDF, CI or hardware changes. RAM-OWNERSHIP-49 remains paused 30/42; 37 potential ROM bytes unqualified.
