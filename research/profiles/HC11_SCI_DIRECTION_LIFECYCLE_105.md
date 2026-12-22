# HC11-105 — independent nominal SCI direction lifecycle

2026-12-05. G7 directed offline character-model test; no CPU program, ECU image, device I/O, electrical sampling or interrupt delivery.

## Delta
At preflight 9898e95e3fab051c261cfc7179febd7aa28a668f, reviewed the register (263 entries), SCI-SCOPE-53, HC11-92/93/100/103, standalone RX/TX and composed/ideal-frame/long-clock tests. Existing evidence includes simultaneous exchange, idle reconfiguration, isolated control and selected transition guards. HC11-105 adds a directed ordinary sequence with independently enabled receive and transmit directions and staggered clean frame completion. No claim of exhaustive control-transition coverage.

## Native execution
[Test](../tools/test_hc11_sci_direction_lifecycle_105.mjs), commit 1dc96fe22ba27e82b1099dc52a947bdfedc5e96e, blob dad28fee717f1d3bff401240d998cfe8d8ed5953. Copied the four model files from the HC11-104 local directory to /tmp/hc11-105. Recomputed each Git blob with git hash-object; all match the GitHub identities at publication:
- composed 9d215e1e6b6c121282e8c79755379eb9d880a97f
- RX 956ea1b8f6529479dcd665aada957b04b35f6449
- timed 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e

Node v22.16.0, two successful direct executions, identical stdout by cmp. Output:
```
{"cases":18,"rxBytes":36,"txBytes":18,"checks":306}
```
SHA-256 cd0da132360f13ef97cbf0c0c5f590be51c688d35ea63ae20b96e0e8729ac84c.
Local and published test blob match. No source or oracle correction required. Command: node tools/test_hc11_sci_direction_lifecycle_105.mjs.

Three representative BAUD settings, three fractional-frame offsets and two ordinary payloads. Check TX enable while receiving, RX disable after consuming a byte, independent TX progress, renewed RX enable, TX disable during a clean receive interval, complete ordered TX history, no discarded TX or queued RX, and common final clocks. PASS only within tested clean character-level control subset. No physical or independent silicon conformance claim.

## Disposition
306 new assertion executions, not unique machine states. Provisional recorded aggregate: 68 distinct leaf paths / 507740999 assertions, not a new combined invocation. G7 remains open outside documented nominal capabilities; optional modes remain requirement-driven per SCI-SCOPE-53. No changes to core, models, production firmware, calibration, CI configuration, hardware or RAM-OWNERSHIP.