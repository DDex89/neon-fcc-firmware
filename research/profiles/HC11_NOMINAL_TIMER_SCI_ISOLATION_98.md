# HC11-98 — nominal timer/SCI composition and state isolation

2026-12-05. Offline model-only qualification. RAM-OWNERSHIP is a separate owner-led research lane and was not investigated or changed.

## Reuse and delta
Reviewed HC11-95–97 and existing test_fcc_sci_composed_cpu.mjs / test_fcc_sci_control_bridge.mjs. HC11-95 uses a clock-only timer stub; existing CPU composition suites cover three BAUD settings. This new directed invariant compares an idle reference timer against an identical timer composed with nominal SCI traffic for all 32 supported BAUD configurations. No CPU instructions, production ROM, external capture events, device I/O or interrupt arbitration exercised. Both instances receive the same host time advances. No historical matrices rerun.

## Evidence
[Test](../tools/test_hc11_nominal_timer_sci_isolation_98.mjs), commit a6aae4dd434c33ad0098c83f8e0a2945366aad45, blob f80b80e74ad41c34c5b74ac5b437577ea4ccdbf1. Exact published test blob matches locally executed source. Seven dependencies extracted from owner archive ECU-Test-Bench-main.zip and independently hashed; all seven match fixed GitHub revision d04165b624689fd7d364e400e527210847fad646:
- CPU module (import dependency only): ab66b128d0b6ef3e836623676fa70b05c731e812
- Timer model: a30cabead19ac4fc55d1756657acc53db28f42d8
- SCI timed: 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- SCI TX: 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- SCI RX: 956ea1b8f6529479dcd665aada957b04b35f6449
- SCI composed: 9d215e1e6b6c121282e8c79755379eb9d880a97f
- SCI bridge: 80af4f88336555e1179d964e2de3b5c0e5e20f6f

Native Node v22.16.0. Initial test draft incorrectly described host time notifications as instruction events without opcode metadata and exited with TypeError. Changed test notification kind to the existing bus-event kind; no change to either model. Two corrected invocations exit zero, stdout byte-identical.
Output: {"cases":128,"frames":256,"checks":6912}
SHA-256 dc6b3404912ae2ecfc263971446c108dbca578c2b7c8f13bc653bffb06213521.
Reproduce: node tools/test_hc11_nominal_timer_sci_isolation_98.mjs.

32 BAUD configurations x two timer-order options x two word-bus configuration options, two clean frame pairs per case. Compare timer statistics and complete synthetic backing arrays at shared observation points; verify common clocks, clean status/data and expected frame history. The word-bus option is a configuration dimension only; no CPU word transactions exercised. No external capture events, active interrupt service, physical timing or independent silicon conformance. Identical timer implementations are used in both arms: this is an isolation/composition invariant rather than independent timer correctness.

PASS within this nominal host-driven scope. New assertion executions 6912; not a count of unique states. Actual CPU/timer/SCI combined operation beyond prior qualified scenarios, electrical behavior, optional SCI modes, and full ECU integration remain open. No core, peripheral model, firmware, calibration, CI configuration or hardware changes.
