# HC11-74 / HC11-75 / HC11-76 — logic, unary, shifts and masks

2026-12-05. Synthetic CPU-only qualification. Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), Table 4-2, printed pp. 72–78; all seven page images inspected.

## Pinned evidence

Core tools/verify_fcc_binary_isr.mjs blob acad736957aba8e1786c3b4f233a9c62a62699ea.
[Test](../tools/test_hc11_logic_unary_shift_74.mjs), commit 11e217d15e72ab393b3d0376ce3dd385f0a9d96f, blob cf724f74ae9883920f8b229d045bd0204da5ae20. Initial execution and repeat after fetching published script and core at that commit produced identical totals in V8. Execution used exact fetched function bodies with export/import declarations removed and final console output replaced by a return; no direct Node CLI module invocation. Reproduction: node tools/test_hc11_logic_unary_shift_74.mjs.

| Group | Encodings | Cases | Checks |
|---|---:|---:|---:|
| AND, OR, EOR, BIT | 40 | 3276800 | 36044800 |
| NEG, COM, INC, DEC, CLR, TST | 30 | 1966080 | 21626880 |
| ASL, ASR, LSR, ROL, ROR | 25 | 1638400 | 18022400 |
| ASLD, LSRD | 2 | 528896 | 5817856 |
| BSET, BCLR | 6 | 491520 | 5406720 |
| Total | 103 | 7901696 | 86918656 |

All checks passed; repeat executions are not counted again. Aliases LSL/ASL share encodings. Logical and mask operations: all 65536 operand pairs in every applicable mode with deterministic initial CCR, then all 256 CCR values for each pair in edge set {0,1,15,16,127,128,254,255}. Unary/byte shifts: all 256 values and 256 CCR states per encoding. Word shifts: full 65536 input values with CCR {0,1,254,255}, plus nine edge values crossed with all CCR states. Checks: full A/B/X/Y/SP, CCR, PC, step, E-cycles, source/result memory byte and adjacent sentinel where applicable. Fixed synthetic addresses, no complete memory-diff or bus transaction qualification. The architectural effects oracle is separate from CPU implementation.

## Status

Together with HC11-69 ADC/SBC (20 encodings) and HC11-72 arithmetic (58 encodings), these campaigns cover 181 distinct encodings at the described semantic depth (58.96% of the 307 normal-mode encodings), not a complete CPU qualification and not deduplicated against every historical campaign. All 307 had prior one-state smoke coverage. No production firmware, core, calibration, hardware or CI changes made in this pass. Hardware qualification deferred. Remaining: MUL, division and DAA, loads/stores/transfers, bit branches, full address-space and stack/IRQ/low-power/reset regression, registry reconciliation and direct module invocation.
