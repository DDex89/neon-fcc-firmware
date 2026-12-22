# HC11-106 — nominal ADC/SCI composition

2026-12-05. G7 directed offline composition test. No ECU ROM, CPU instruction execution, real sensor input, external capture event, interrupt delivery or device I/O.

## Delta
At preflight 58a2315c1e4311236844b82cc0d19167ff6ff21a, reviewed the current registry (264 records), HC11-100 and HC11-105. Existing HC11-98/99/103/105 qualify selected timer and nominal SCI composition contracts; the prior timer fixture also contains a nominal standalone ADC conversion check. This pass checks ordinary concurrent conversion and clean SCI transfer using the unchanged existing peripheral models. BENCH-NOMINAL-ANALOG-20261205 remains separate physical-bench/host numerical evidence; no claim of sensor transfer-function qualification or stock consumer coverage.

## Native execution
[Test](../tools/test_hc11_nominal_adc_sci_106.mjs), commit 29b0bafdedb2365eed29d79c12f6b2f0677fc002, Git blob c59e29ee2d37b5b302120e9060c016f2907c117f. Copied seven unchanged model dependencies from /tmp/hc11-104 into /tmp/hc11-106; git hash-object confirmed the following identities, all matching the publication commit:
- CPU import: ab66b128d0b6ef3e836623676fa70b05c731e812
- Peripheral model: a30cabead19ac4fc55d1756657acc53db28f42d8
- SCI composed: 9d215e1e6b6c121282e8c79755379eb9d880a97f
- SCI bridge: 80af4f88336555e1179d964e2de3b5c0e5e20f6f
- SCI timed: 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- SCI TX: 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- SCI RX: 956ea1b8f6529479dcd665aada957b04b35f6449

Node v22.16.0, two direct native invocations, both exit 0, stdout byte-identical by cmp. Output:
```
{"cases":12,"conversions":24,"framePairs":24,"checks":384}
```
SHA-256 of stdout: 4bad20a48871b17932af7c75f5220920cf8fd1c367e2bc55feab6470be457569.
Command: node tools/test_hc11_nominal_adc_sci_106.mjs.

Three representative BAUD configurations, two ordinary ADC conversion mode selections and two host partition sizes. Two sequential ordinary conversion/clean-frame intervals per case. The reference and composed instances use the same peripheral model and advances; reference has no SCI. Check settled result bytes and conversion records against the reference, modeled conversion duration, ordinary clean received data, complete TX ordering, absence of discarded TX data and agreement of modeled timer and SCI clocks. This establishes independence within the selected software composition, not independent ADC numerical accuracy, analog or electrical behavior, or silicon timing. No CPU program or early-read/interrupt scenarios exercised.

## Disposition
PASS for the stated ordinary composition contract. 384 new recorded assertion executions. Provisional aggregate 69 distinct leaf paths / 507741383 recorded assertions, not unique states or a combined run. G7 remains open beyond the qualified scope. No prior suite replay, no RAM-OWNERSHIP investigation, core, model, firmware, calibration, XDF, CI configuration or hardware changes.
