# HC11-78 — generic loads, stores and transfers

2026-12-05. Synthetic CPU-only fixtures. Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), Table 4-2, printed pages 75–78, page images reviewed.

## Pinned evidence
Core tools/verify_fcc_binary_isr.mjs blob ab66b128d0b6ef3e836623676fa70b05c731e812. [Test](../tools/test_hc11_load_store_transfer_78.mjs), commit a7d9caec70b5897ef6113a8cd50bbc0b4d8cdee6, blob d4c422f29ed40b161fa6a8091402ed371490a326. Initial execution and repeat of fetched published script at the pinned commit produced identical totals. Executed exact fetched core and test function bodies in a V8 isolate, removing export/import declarations and replacing console output with return. Direct Node module invocation not performed. Reproduction: node tools/test_hc11_load_store_transfer_78.mjs.

| Group | Encodings | Cases | Assertions |
|---|---:|---:|---:|
| Load 8 | 10 | 655360 | 8519680 |
| Store 8 | 8 | 524288 | 6815744 |
| Load 16 | 20 | 2667520 | 34677760 |
| Store 16 | 16 | 2134016 | 27742208 |
| Transfer and exchange | 10 | 1099264 | 10992640 |
| Total | 64 | 7080448 | 88748032 |

All passed. Repeat execution excluded from totals. LDAA/B, LDD, LDS, LDX, LDY; STAA/B, STD, STS, STX, STY across applicable modes. TAB/TBA/TAP/TPA, TSX/TSY/TXS/TYS, XGDX/XGDY. Byte operations: all 256 input values crossed with 256 CCR states. Word memory and stack-pointer transfers: all 65536 values with CCR 0 and 255, then nine edge values with all CCR states. Exchanges: full range of each operand against one fixed representative of the other, plus nine-by-nine edge cross product with all CCR states. Oracle checks full registers, CCR, PC, one instruction, E-cycles and running mode. Memory cases check operand bytes and neighboring sentinels; big-endian word ordering. Indexed stores of their own index register vary effective addresses with source value; alternate synthetic program locations avoid overlaps. Not exhaustive over every address/mode combination; no bus-level trace or physical memory semantics inferred. TAP deferred IRQ admission is outside this test, which checks register effects only.

Recent campaign coverage: 249/307 distinct encodings (81.11%) across HC11-69/72/74/77/78; historical tests not yet deduplicated. Remaining bit branches, index arithmetic, flag/control operations, stack/IRQ/reset/low-power, address-space qualification and full regression. Core, production firmware, calibration, CI and hardware unchanged by this pass. Physical qualification deferred.
