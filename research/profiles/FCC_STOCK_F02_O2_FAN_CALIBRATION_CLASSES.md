# FCC stock F02 — O2 and fan source-calibration equivalence classes

2026-12-05. Read-only comparison of current GitHub calibration source blobs. Prior F02 whole-inventory comparison: 286cec045e4c3b055863bb4aa8b913e9c6427a20. This pass groups selected named calibration categories across all four families, including cross-family pairs, rather than repeating the earlier whole-inventory within-family comparison.

## Method and scope
All 17 numerical calibration ASM files enumerated from the FCC main tree and fetched through the connector. Each returned blob SHA matched its tree entry. For each exact group annotation, collect the following named label and its dc.b/dc.w declarations until the next label. Normalize case and whitespace in operands, exclude comments, compare ordered label/declaration signatures. No empty selected field declarations. These are source-text equivalence classes, not independently assembled byte equivalence, resolved symbol/scale equivalence, or proof of runtime behavior. Other categories and unannotated data are outside this result.

| Group | Fields per variant | Total fields | Distinct signatures | Equal variant pairs / 136 | Class sizes |
|---|---:|---:|---:|---:|---|
| O2 Sensor Diagnostics | 3 | 51 | 1 | 136 | 17 |
| O2 Controller | 10 | 170 | 4 | 55 | 10,5,1,1 |
| O2 Controller Ramps | 2 | 34 | 8 | 19 | 3,1,4,5,1,1,1,1 |
| Fan | 6 | 102 | 3 | 105 | 15,1,1 |

357 field declarations across 17 files; 544 group-level pair comparisons, 315 equal and 229 different. Counts are derived from exact signature partitions, not newly executed ECU tests. Group counts cannot be added to infer a joint functional equivalence class. Identical signatures justify reuse of static comparisons within their scope only; differing signatures require separate nominal calibration validation.

## Source pins
```
src/cal/5007033.asm 5350e098bdc446bac4be744a656431bd654d4e51
src/cal/5269718.asm e57ec8e4e7d16e15c44d218b1077f9995866ba1a
src_b4c2/cal/5269646.asm d6665627acd1b10e32428d09114557a4bb0b4b83
src_b4f3/cal/5269709.asm ff43b6d2ad99fe1cdb2d4bcb46e2414f6a548fcc
src_b4f3/cal/5269712.asm be7c4952db7cbf43f29f70839956381bc511ef2d
src_b4f3/cal/5269738.asm 00bab60b509ce015475124956fcb984fd7165eb3
src_b559/cal/4874154.asm 04bc80e65973e3e7b0436d5a8244d48f66cc7677
src_b559/cal/4874155.asm 66d9a544a46553e64a84bfa7bb9a214629f708ca
src_b559/cal/4874156.asm 14f788dcb935d39375bccfdd193f574f2778722f
src_b559/cal/4874157.asm 9a061783c6f8898ff15e76a45ad0c9933e4eb2bb
src_b559/cal/4874158.asm 06079f49b9389cb82cc4137697c4fa3d46897bc7
src_b559/cal/4874159.asm e6258b61fe3e76b50841c7096a61e4ce1e590a61
src_b559/cal/4874160.asm 53281f73d3a00fde4416fe784905908e89c6af2f
src_b559/cal/4874161.asm 262e8962f9740f91f6c494b2b310074d133b651f
src_b559/cal/4874162.asm 25f0de8baa055d623b0b896bcdb1fed940b4199b
src_b559/cal/4874165.asm d5e4c0128c2842e6620af9d82d7e7a2c5dbafb90
src_b559/cal/5013113.asm fb22bb09d72f681069cbd3852f56fcbf5c0e7edd
```

## Disposition
F01 closed previously; F02 remains open. Static equivalence scope narrowed for these selected groups, no further core qualification, native ECU execution, fresh binary hashes, defects or RAM-ownership claims in this pass. F03/F04 unchanged; no production edits or CI execution.
