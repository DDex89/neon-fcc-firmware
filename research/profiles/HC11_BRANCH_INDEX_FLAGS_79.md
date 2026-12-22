# HC11-79 — generic branches, index arithmetic, flag control and JMP

2026-12-05. Synthetic CPU-only fixtures; no production ROM. Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), Table 4-2, printed pages 72–75 reviewed in this pass; timing inventory from HC11-67.

## Pinned evidence
Core tools/verify_fcc_binary_isr.mjs blob ab66b128d0b6ef3e836623676fa70b05c731e812. [Test](../tools/test_hc11_branch_index_flags_79.mjs), commit 6bcd5fcc5de7030be844874909e286dd3c630f77, blob 12d619cc38f7040523dead5000d1de121173769f. Executed in V8 with exact fetched core function bodies and test body, export/import declarations removed and final console output replaced by return. Fetched the published script and core at the pinned commit and repeated the run with identical totals. Direct Node module execution not performed. Reproduction: node tools/test_hc11_branch_index_flags_79.mjs.

| Group | Encodings | Cases | Assertions |
|---|---:|---:|---:|
| Relative branches | 16 | 1048576 | 10485760 |
| Bit branches | 6 | 2021376 | 22235136 |
| Index arithmetic, INS/DES | 8 | 1085440 | 10854400 |
| CCR control and NOP | 7 | 1792 | 17920 |
| JMP | 3 | 196608 | 1966080 |
| Total | 40 | 4353792 | 45559296 |

All passed. Relative branches: all 256 CCR states and 256 relative displacements for each encoding at fixed program address. Bit branches: all byte/mask pairs crossed with five offsets, and all CCR states for six-by-six edge pairs. Oracle tests individual selected bits, including zero masks. Index arithmetic: entire 16-bit register range, five representative B values for ABX/ABY, plus eight register edge values crossed with all CCR states and six B values for ABX/ABY. Flag instructions: every CCR state. CLI check covers register effect, not deferred interrupt admission. JMP: all target PC values in extended, indexed X and indexed Y; does not execute target code. Full register state, PC, step count, cycles and running mode checked, plus bit branch operand unchanged. Fixed source addresses; not a full memory/bus conformance claim.

Recent campaigns cover 289/307 distinct encodings (94.14%); earlier evidence not yet reconciled. No new defects in tested cases. No changes to production firmware, core, calibration, hardware or CI. Direct module regression, consolidated registry and hardware qualification remain open.
