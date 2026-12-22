# HC11-109 — successive settled synthetic ADC conversions

2026-12-05. G7 directed ordinary offline fixture test. No ECU ROM, physical sensor, external events, interrupt delivery, CPU execution or device I/O.

## Delta
Preflight 60e3c15e2b2d826df8df093b0d8d86e9e3b46a47: 277 register entries. HC11-108 verified settled values in fresh independent instances. HC11-109 verifies sequentially completed conversions in a single instance with forward/reverse selection of four ordinary channels and group mode, three idle intervals, two time partitions and four representative fixture sample values. No interrupted conversions or premature reads exercised. Expected values follow existing synthetic fixture conventions, not independent analog measurements.

## Native evidence
[Test](../tools/test_hc11_nominal_adc_sequence_109.mjs), commit 1995e9d3da33fbff82c06305c55cbb0014cceabe, Git blob d69da0b3fe2b72fa9a89e1354452755153eb6371. Copied two unchanged dependencies from /tmp/hc11-108 into /tmp/hc11-109. Local git hash-object and publication commit identities match for the test and both dependencies (3/3):
- probe_fcc_audited_timing.mjs a30cabead19ac4fc55d1756657acc53db28f42d8
- verify_fcc_binary_isr.mjs ab66b128d0b6ef3e836623676fa70b05c731e812

Node v22.16.0. Two direct native runs exit 0, byte-identical stdout verified by cmp.
Output: {"cases":48,"conversions":240,"checks":1296}
SHA-256: 83aa35a4697eda56830ba92e333c9e4589d2b99be604669a1826aba7f32116b0.
Command: node tools/test_hc11_nominal_adc_sequence_109.mjs.

Check settled result vector, conversion completion, ordered history, modeled conversion duration, elapsed clock, and absence of interrupted conversions or premature read records. No source or oracle corrections needed. PASS within this ordinary fixture scope only.

## Disposition
1296 fresh assertion executions. Provisional aggregate 72 distinct leaf paths / 507748111 recorded assertions, not unique states or a combined run. G7 remains open beyond verified contracts. Physical ADC and complete stock/device qualification not established. No changes to model, core, firmware, calibration, CI configuration, hardware or RAM-OWNERSHIP.
