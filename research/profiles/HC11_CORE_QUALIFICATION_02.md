# HC11-CORE-QUALIFICATION-02 — semantic qualification and standalone CPU fixtures

2026-12-05. **OPEN.** Predecessor [HC11-CORE-QUALIFICATION-01](HC11_CORE_QUALIFICATION_01.md): 307/307 normal-mode opcode encodings, 713 reserved positions fail-fast. The new stage uses synthetic instructions only; no stock image, ECU I/O or physical processor. RAM-OWNERSHIP-49 paused 30/42; 37 potential ROM bytes unqualified.

## Source identity and reference

Baseline `32e947a61734a7db2262e43d8632e50e9c6f7427`; final `4d568611acb7cb3bb6daad77ec1dae51f8f8e60e`. [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), Table 4-2, printed pp.72–78, all seven page images reviewed. Oracles use signed mathematical range tests, independent truth masks, explicit stack byte order and CCR preservation masks, not a copy of the opcode dispatcher.

## New matrices and final-blob replay

| Runner | Cases | Checks | Encodings |
|---|---:|---:|---:|
| [verify_hc11_byte_alu_matrix.mjs](../tools/verify_hc11_byte_alu_matrix.mjs) | 6635520 | 39813120 | 100 |
| [verify_hc11_word_matrix.mjs](../tools/verify_hc11_word_matrix.mjs) | 6302376 | 31511880 | 61 |
| [verify_hc11_unary_matrix.mjs](../tools/verify_hc11_unary_matrix.mjs) | 4128768 | 20119552 | 57 |
| [verify_hc11_inherent_matrix.mjs](../tools/verify_hc11_inherent_matrix.mjs) | 2359296 | 7077888 | 16 |
| [verify_hc11_bit_branch_matrix.mjs](../tools/verify_hc11_bit_branch_matrix.mjs) | 7340032 | 25165824 | 28 |
| [verify_hc11_cpu_only.mjs](../tools/verify_hc11_cpu_only.mjs) | 3 | 9 | fixture |
| [verify_hc11_stack_control_matrix.mjs](../tools/verify_hc11_stack_control_matrix.mjs) | 582912 | 1883648 | 32 |
| New matrix executions | 27348907 | 125571921 | 294 distinct (six instruction matrices) |
| Phase-01 repeat | 856580 | 2711260 | previous coverage |
| Final replay, 15 suites | 28205487 | 128283181 | zero reported mismatches |

Immediate byte ALU: all 65536 pairs and four CCR seeds; remaining addressing modes use 17 lhs boundary values and all rhs values. Word arithmetic: all 65536 lhs and eight rhs boundaries, two CCR seeds for immediate; selected boundaries for other forms. Word loads immediate all 65536 values/four seeds, stores selected boundaries; crossing FFFF/0000 and direct FF/0100 included. Unary byte forms exhaust all byte and CCR values; word shifts exhaust all 65536 input values/four seeds. MUL/ABA/SBA/CBA all byte pairs/four seeds. TAP/TPA/TAB/TBA all byte and CCR states. SP transfers and exchanges across complete 16-bit input range/two CCR seeds. Bit operations all masks and memory values/four CCR seeds; relative branches all displacements and CCR at four PC bases. Byte stores all values and CCR; stack push/pull with wrap and canaries; selected JSR/JMP targets and all BSR offsets. New matrices overlap earlier selected cases; execution counts are not unique states or independent cumulative coverage.

## Standalone mode

[Core commit](https://github.com/DDex89/ECU-Test-Bench/commit/a27e46729926e37846ed76b2ca3a0f83f1295953): `fixture.cpuOnly: true` removes mandatory dispatch metadata and legacy special register fallback from synthetic fixtures. Legacy default behavior retained. Read-only peripheral callback objects no longer throw on a generic memory write. In cpuOnly, legacy `irq()` helper rejects use; `enterInterrupt()` remains available. Baseline negative control reproduced constructor failure. Three new fixture scenarios/nine checks passed. The existing untimed helper paths are deliberately unchanged pending integration tests.

## Additional existing division test

Exact published `verify_fcc_division.mjs` function body, blob db3831a0ad8a1039a4b0d235e792625091c7c1ab, run with empty cpuOnly fixture rather than original CLI fixture: 9760 division cases, 19688 assertions including register checks, 2499 undefined-remainder cases correctly handled by existing fail-closed policy. Separate reproducibility result, not included in 15-suite total. Not a hardware proof of unspecified values.

## Remaining gates

- Exhaustive Cartesian products not claimed for 16-bit operands or memory-address domains; selected CCR patterns except explicitly all-CCR matrices.
- Full CPU integration, deferred mask/interrupt recognition, reset and illegal-opcode trap, special TEST mode, bus cycles and oscillator startup remain unqualified.
- runSlice and irq still use untimed legacy execution; no full native pinned integration regression or manifest update.
- Previous overlapping matrices and parallel evidence not independent additional coverage; new matrix totals count test executions, not unique states.
- No physical MCU or ECU firmware qualification.

All function bodies retrieved from GitHub and executed in session JavaScript. Standalone Node CLI and repository-wide integration not executed. Old manifests and historical pins unchanged. No new RAM/ROM allocation and no changes to production firmware, ASM, FLASH, calibrations, XDF, CI or hardware. Machine-readable record [HC11_CORE_QUALIFICATION_02.json](HC11_CORE_QUALIFICATION_02.json).
