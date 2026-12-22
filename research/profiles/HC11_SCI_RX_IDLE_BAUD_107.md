# HC11-107 — receive-only idle SCI reconfiguration

2026-12-05. Directed G7 qualification of the existing offline generic 8N1 character model. No CPU program, ECU image, device I/O, interrupts or electrical behavior.

## Delta
Preflight fced99e3525d99daeedc0e08ec7497fcaa82fe39: 266 registry entries. HC11-93 previously qualified disabled-idle BAUD transitions; HC11-105 covered selected independent TX/RX enable/disable sequences. This test isolates an existing model-supported configuration change with the receiver enabled and idle, transmitter disabled, all received data consumed. It does not qualify reconfiguration during an active frame.

## Native evidence
[Test](../tools/test_hc11_sci_rx_idle_baud_107.mjs), commit 64544fd43fceafbdabe033c25a33adb6e62ee365, Git blob 9808c3b863ed5bf1ba7ee2fca58674c3a81dd4bd. Four unchanged dependencies copied from /tmp/hc11-105 to /tmp/hc11-107; git hash-object and published GitHub identities match:
- composed 9d215e1e6b6c121282e8c79755379eb9d880a97f
- RX 956ea1b8f6529479dcd665aada957b04b35f6449
- timed 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e

Node v22.16.0. Two direct native invocations exit 0; identical stdout verified using cmp. Output:
```
{"cases":12,"changes":24,"bytes":36,"checks":312}
```
SHA-256 of stdout: 398aee4f47cfc0353f9e21a7fecd8e141880228a7f2230205e79a72d9fa99b20.
Command: node tools/test_hc11_sci_rx_idle_baud_107.mjs.
No test or model correction required. Local test blob matches published file.

Six ordered distinct pairs from three representative rates, each at two clock origins (0 and 2^40); three clean receive epochs per case, including return to initial rate. Verify model configuration, clock continuity, completion boundary against expected frame duration, data consumption, final idle notification and absence of TX/reset events. This is a software model contract, not an assertion that silicon supports arbitrary live BAUD changes or that firmware needs this operation.

## Disposition
PASS for the selected receive-only idle configuration sequence. 312 new assertion executions, 70 distinct leaf paths / 507741695 provisionally recorded assertions in the HC11 aggregate; not a combined run or unique-state count. G7 remains open beyond its qualified scope. Prior runners unchanged. No changes to core, models, firmware, calibration, CI, hardware or RAM-OWNERSHIP.