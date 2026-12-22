# HC11-99 — nominal CPU/timer/SCI composition

2026-12-05. Offline synthetic ordinary execution only. No ECU image, external event inputs, real device, or physical timing. RAM-OWNERSHIP remains independently owned and was not investigated.

## Delta and reuse
HC11-95 used a clock-only timer stub. HC11-98 combined the timer and SCI under host-driven advances, without CPU execution. The historical composed CPU test covers three BAUD settings. HC11-99 checks nominal CPU register observations with the existing timer and SCI models composed, across all 32 supported BAUD configurations. An arithmetic reference checks the free-running counter and wrap count at each instruction notification. No historical suite replay or duplicate count of previously reported executions.

## Native evidence
[Test](../tools/test_hc11_nominal_cpu_timer_sci_99.mjs), commit 886d1f88b49e5ed55610bb2f3370a726115c9367, Git blob 0718a55c69ac2a48b565e2192c79ebaf9d041bc8. Local seven dependency blobs were checked with git hash-object in the previous HC11-98 isolated source set before copying; the corresponding seven GitHub dependency identities at the test commit match.
- CPU ab66b128d0b6ef3e836623676fa70b05c731e812
- Timer a30cabead19ac4fc55d1756657acc53db28f42d8
- SCI timed 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- SCI TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- SCI RX 956ea1b8f6529479dcd665aada957b04b35f6449
- SCI composed 9d215e1e6b6c121282e8c79755379eb9d880a97f
- SCI bridge 80af4f88336555e1179d964e2de3b5c0e5e20f6f

Node v22.16.0; initial draft rejected incompatible timer options (wordBus requires chronological mode). Fixed the test configuration to the existing clearWins mode, without changing the model. Two final native runs exit 0, elapsed 0.88 and 0.89 seconds, identical stdout verified by cmp. SHA-256 9855d58b9d4a0e6458c5678659ca7d13c9fd116e9d4cb17916fdc10299fc390b.
Output: {"cases":64,"instructions":1143954,"checks":5720282}
Reproduce: node tools/test_hc11_nominal_cpu_timer_sci_99.mjs.

32 BAUD settings, two wordBus configuration values, one deterministic payload per BAUD; no word MMIO operation, external events, or interrupt delivery. Check cumulative cycles, CPU/SCI/timer clocks, counter value and wrap count, clean byte observations, absolute frame history, final CPU context. Timer uses default divide-by-one and one chronological order option. This is model composition, not independently established hardware timing or timer/SCI interrupt arbitration.

## Disposition
PASS within the tested nominal subset. 5720282 new assertion executions, not unique states; the CPU instruction pattern overlaps the HC11-95 nominal pattern by design, with a different timer integration contract. Existing reports and historical manifests unchanged. Full ECU/device integration, physical timing, optional modes and active serial/timer interrupt service remain outside this evidence. No core, models, firmware, calibration, CI configuration or hardware modifications. RAM-OWNERSHIP untouched.
