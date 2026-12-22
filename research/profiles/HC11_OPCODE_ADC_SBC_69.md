# HC11-69 / HC11-70 — generic opcode smoke and ADC/SBC conformance

2026-12-05. Software-only synthetic fixtures; no production ROM or hardware. Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), table 4-2, printed pages 72–78, all seven sheets reviewed; ADC and SBC rows on pp. 72 and 77.

## Identities and reproducibility
- Core: tools/verify_fcc_binary_isr.mjs blob 32e947a61734a7db2262e43d8632e50e9c6f7427.
- Test: [test_hc11_opcode_adc_sbc_69.mjs](../tools/test_hc11_opcode_adc_sbc_69.mjs), commit fd46b2acd4c672c978607954890537f913eaaed8, blob a2a95b82a9ede38c4a63d6c13252565f3d92a53d.
- Timing reference: [HC11_OPCODE_TIMING_67.md](HC11_OPCODE_TIMING_67.md), blob d2f7df44b7a3dc4662ef0105fda2c380391751b4.

Actual execution: JavaScript V8 isolate, exact fetched core function bodies (divideHC11, instructionCycles, machine), export declaration keywords removed for in-memory evaluation. Published test fetched back and rerun: imports substituted with a minimal assertion adapter and the exact fetched reference text, final console output replaced by returning totals. No Node CLI or direct module import was executed in this pass. Node reproduction command: node tools/test_hc11_opcode_adc_sbc_69.mjs. The fixture uses a dummy dispatch signature because machine() requires one even for generic instruction tests.

## Results
| Group | Cases | Assertions | Result |
|---|---:|---:|---|
| Timing API repeat | 1024 | 1024 | PASS |
| Legal opcode one-step smoke | 307 | 614 | PASS |
| Invalid opcode rejection | 714 | 2856 | PASS |
| ADC/SBC | 775168 | 5426176 | PASS |

Timing repeat excluded from new-pass assertion count. New-pass dynamic assertion executions: 5429646 (not necessarily unique relative to every earlier campaign; do not add to global unique coverage without deduplication). All 307 supported encodings execute with one step and expected cycles in a single selected input state. 714 invalid encodings rejected before CPU register/PC/clock/power-state mutation; three base-page prefix selectors are excluded from invalid instruction execution because they select other pages. Invalid memory side effects and physical illegal-opcode trap semantics not qualified.

ADC/SBC: ADCA, ADCB, SBCA, SBCB; all 65536 operand pairs, both carry inputs in immediate mode, plus edge set {0,1,15,16,127,128,255} and all 256 CCR values in each of immediate, direct, extended, indexed-X, indexed-Y. Immediate 574464 cases, other modes 50176 each. Independent signed arithmetic range oracle for V, unsigned result and carry/borrow, half carry and preserved CCR bits; check destination, full CCR, other accumulator, index/stack registers, PC, step/clock, source byte. Fixed operand addresses; address wrap, all offsets and bus side effects not covered.

No failures detected. No changes to core, production firmware, calibration, CI, or hardware. Full direct module regression, JSON registry reconciliation and semantic coverage of remaining instruction families open. Physical qualification deferred.
