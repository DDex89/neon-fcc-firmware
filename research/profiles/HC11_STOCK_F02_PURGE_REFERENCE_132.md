# HC11-132 — B559 Purge Delay calibration reference inventory

2026-12-06. Register preflight 367 researchDeltas. Following HC11-131. Read-only stock calibration review, no control modifications or emulator execution.

Source: neon-fcc-firmware revision b34c1ffef222a4c03d57dbb6d8c89addc11988f4, docs/en/code_bases.md (blob 5d103594dd486fde5081fb1504edff550624a670). Reuse Common/S01-STOCK-RECONCILIATION-01 for prior reset source comparison; no repeat.

All 11 buildable B559 calibration files fetched at pinned revision. Three named field declarations present in each, 33/33 documentary field observations. Ten variants share one parameter group; 5013113 has distinct warm threshold and nominal duration. Cold threshold common. All 11 agree with published feature summary. This is source calibration identity for these three fields only, not whole-image or runtime equivalence.

| Variant | Calibration source blob | Group |
|---|---|---|
| 4874154 | 04bc80e65973e3e7b0436d5a8244d48f66cc7677 | A |
| 4874155 | 66d9a544a46553e64a84bfa7bb9a214629f708ca | A |
| 4874156 | 14f788dcb935d39375bccfdd193f574f2778722f | A |
| 4874157 | 9a061783c6f8898ff15e76a45ad0c9933e4eb2bb | A |
| 4874158 | 06079f49b9389cb82cc4137697c4fa3d46897bc7 | A |
| 4874159 | e6258b61fe3e76b50841c7096a61e4ce1e590a61 | A |
| 4874160 | 53281f73d3a00fde4416fe784905908e89c6af2f | A |
| 4874161 | 262e8962f9740f91f6c494b2b310074d133b651f | A |
| 4874162 | 25f0de8baa055d623b0b896bcdb1fed940b4199b | A |
| 4874165 | d5e4c0128c2842e6620af9d82d7e7a2c5dbafb90 | A |
| 5013113 | fb22bb09d72f681069cbd3852f56fcbf5c0e7edd | B |

Documented nominal timebase: 256 x 10.75 ms = 2.752 s. Nominal duration arithmetic: 1499.84 s and 1799.808 s respectively; ratio 1.2. These are conditional unit conversions, not measured elapsed durations or complete control trajectories. No physical temperature calibration or scheduler qualification. Ordinary emissions system remains unmodified.

F02 OPEN; G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Source inventory complete for the three named fields; native and physical qualification open. Historical 77 leaf paths / 513371415 assertions unchanged; 33 documentary observations not counted as runtime assertions. No executable, model, firmware, calibration, CI or hardware changes.
