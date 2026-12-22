# HC11-77 — generic multiply, division and decimal adjustment

2026-12-05. Synthetic CPU-only fixtures. Sources: [Motorola M68HC11 Reference Manual](https://stuff.mit.edu/afs/sipb/contrib/doc/specs/ic/cpu/m68hc11.pdf), printed A-48, A-55, A-56 and A-72; page images reviewed. [M68HC11E Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), pp. 74 and 76, timing table images reviewed.

## Identities and execution
Core blob acad736957aba8e1786c3b4f233a9c62a62699ea. [Test](../tools/test_hc11_mul_div_daa_77.mjs), commit c235040d1807bfe95da8c2ca4fd2fa50b8dbfa81, blob b5f7617086549b2290556abe5c252df1ffe4489d. Initial execution and repeat of fetched published script/core at the pinned commit produced identical totals. V8 isolate used exact fetched function bodies, export/import declarations removed, final console output replaced by return. Direct Node module invocation not performed; reproduction: node tools/test_hc11_mul_div_daa_77.mjs.

| Group | Cases/check groups | Assertions |
|---|---:|---:|
| MUL | 147456 | 1474560 |
| IDIV | 1200384 | 13204224 |
| FDIV | 1200384 | 13204224 |
| Exceptional division policy | 669209 | 4015219 |
| DAA | 24320 | 243200 |
| BCD instruction sequences | 120000 | 1200000 |
| Total | 3361753 | 33341427 |

All passed. Exceptional groups overlap the division execution cases, except seven additional no-policy rejection cases. Do not treat the sum of check groups as a unique instruction-execution count. Repeat run excluded from assertion total.

MUL: all byte operand pairs with CCR 0 and 255; eight edge values crossed with all 256 CCR states. Carry reflects product bit 7; other flags preserved. IDIV/FDIV: independent BigInt quotient/remainder oracle, full 16-bit range against nine edge values in both operand positions, and edge cross-product with all CCR states. Not exhaustive across 2^32 pairs. Exceptional outcomes verify defined quotient/flags and explicit synthetic remainder policy; without policy the model rejects indeterminate remainder. No hardware value inferred. No-policy tests verify the diagnostic only, not recovery or restart semantics. DAA: derive 380 reachable A/H/C states from all valid packed BCD operand pairs with both carry inputs; test all compatible CCR states (24320 cases). Undefined V excluded from architectural comparison. Actual ABA, ADDA, ADCA followed by DAA: all decimal operand pairs with four initial CCR patterns; 120000 sequences. Registers, PC, step count, timing and running state checked.

## Remaining
Loads/stores/transfers, bit branches, addressing boundaries, stack/interrupt/reset/low-power regression, full direct module execution, registry reconciliation. Four additional encodings added to recent semantic campaigns (185/307 distinct encodings across HC11-69, 72, 74 and 77). Not a global deduplicated coverage claim. Core, production firmware, calibration, CI and hardware unchanged in this pass; physical qualification deferred.
