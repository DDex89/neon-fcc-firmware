# F02 — FCC thermistor table identity across all 17 stock variants
Date 2026-12-06. Bench preflight 0adbb12519d8f19f87ae381841094e470e4a88ff..04155198733da4167cbbb9bfd9c9e39cb7626f73: seven commits, six paths; registry blob c87bbbb78d89d5f260c1df30cee3e55f85fd4434. Targeted indexed searches across eight automotive repositories; not exhaustive. Prior broad F02 calibration comparison, temperature-unit review, FCC ADC and parallel warmup dependence evidence retained without rerun.

## Selected source evidence
Directly fetched 17 current FCC calibration source files. Isolated JavaScript extraction by three exact named declarations TMPAMB_TempForScaleAmbientA2D, TMPTL1_TempForColdScaleA2D, TMPTL2_TempForHotScaleA2D. Collected contiguous dc.b declaration rows after each label, excluding comments, and checked length against header breakpoint count (4*n-1). Compared returned byte-sequence signatures across variants. All 51 records present and length-consistent; 1173 source-declared bytes in total. Each of the three table types has one identical byte sequence across all 17 variants (one joint class). No actual ROM extraction, rebuilding or execution in this pass.

| Family | Variant | Source path in DDex89/neon-fcc-firmware | Fetched Git blob | Selected signatures |
|---|---|---|---|---|
| B559 | 4874154 | `src_b559/cal/4874154.asm` | `04bc80e65973e3e7b0436d5a8244d48f66cc7677` | equal |
| B559 | 4874155 | `src_b559/cal/4874155.asm` | `66d9a544a46553e64a84bfa7bb9a214629f708ca` | equal |
| B559 | 4874156 | `src_b559/cal/4874156.asm` | `14f788dcb935d39375bccfdd193f574f2778722f` | equal |
| B559 | 4874157 | `src_b559/cal/4874157.asm` | `9a061783c6f8898ff15e76a45ad0c9933e4eb2bb` | equal |
| B559 | 4874158 | `src_b559/cal/4874158.asm` | `06079f49b9389cb82cc4137697c4fa3d46897bc7` | equal |
| B559 | 4874159 | `src_b559/cal/4874159.asm` | `e6258b61fe3e76b50841c7096a61e4ce1e590a61` | equal |
| B559 | 4874160 | `src_b559/cal/4874160.asm` | `53281f73d3a00fde4416fe784905908e89c6af2f` | equal |
| B559 | 4874161 | `src_b559/cal/4874161.asm` | `262e8962f9740f91f6c494b2b310074d133b651f` | equal |
| B559 | 4874162 | `src_b559/cal/4874162.asm` | `25f0de8baa055d623b0b896bcdb1fed940b4199b` | equal |
| B559 | 4874165 | `src_b559/cal/4874165.asm` | `d5e4c0128c2842e6620af9d82d7e7a2c5dbafb90` | equal |
| B559 | 5013113 | `src_b559/cal/5013113.asm` | `fb22bb09d72f681069cbd3852f56fcbf5c0e7edd` | equal |
| B4F3 | 5269709 | `src_b4f3/cal/5269709.asm` | `ff43b6d2ad99fe1cdb2d4bcb46e2414f6a548fcc` | equal |
| B4F3 | 5269712 | `src_b4f3/cal/5269712.asm` | `be7c4952db7cbf43f29f70839956381bc511ef2d` | equal |
| B4F3 | 5269738 | `src_b4f3/cal/5269738.asm` | `00bab60b509ce015475124956fcb984fd7165eb3` | equal |
| B4C2 | 5269646 | `src_b4c2/cal/5269646.asm` | `d6665627acd1b10e32428d09114557a4bb0b4b83` | equal |
| B4CC | 5007033 | `src/cal/5007033.asm` | `5350e098bdc446bac4be744a656431bd654d4e51` | equal |
| B4CC | 5269718 | `src/cal/5269718.asm` | `e57ec8e4e7d16e15c44d218b1077f9995866ba1a` | equal |

| Table | Breakpoints | Bytes per table | Records | Unique payloads |
|---|---:|---:|---:|---:|
| TMPAMB | 7 | 27 | 17 | 1 |
| TMPTL1 | 7 | 27 | 17 | 1 |
| TMPTL2 | 4 | 15 | 17 | 1 |
| Total | 18 | 69 | 51 | 3 |

The equality result implies 48 redundant table instances out of 51 (94.1176%) for payload-level qualification only. It does not establish equality of lookup implementations, sensor selection, hardware networks, filter behavior, electrical transfer, or physical accuracy. Do not multiply the evidence count by all pair combinations or add it to historical unique runtime coverage. A common table reference may be reused with explicit source identity and separate family implementation qualification.

## Disposition
PASS_SELECTED_SOURCE_TABLE_IDENTITY; 17/17 variants, 51/51 table lengths consistent, three distinct table-type payloads and one joint variant class, zero differences across variants for selected payloads. No full calibration re-comparison, no new model/native or physical execution. F02 and S01 OPEN; physical deferred. Firmware, calibration, emulator, XDF, CI and hardware unchanged.
