# HC11-93 — nominal SCI reconfiguration and instance isolation

2026-12-05. Generic offline clean 8N1 character-level model. No production ROM, hardware or external connection.

## Reuse and delta
Reviewed HC11-92 and prior SCI composed, scope, conformance, long-clock and reset lifecycle tests. Prior tests establish nominal clean transfers, selected idle configuration transitions, reset lifecycle and clock partition invariance. This test adds the complete 32-by-32 matrix of ordinary disabled-idle BAUD transitions and checks independent instances with different clock origins during alternating execution. No historical assertions counted again.

## Evidence
[Test](../tools/test_hc11_sci_nominal_reconfiguration_93.mjs), commit aa1619ac008a4f6c5cab07deefcb330c6779e692, blob 40f9b44331c2c74e7d250ce2f05eed0bd17f7199. Four model files extracted from owner archive; local Git blob hashes compared with published sources at test commit, 5/5 identical including test.
- timed: 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- TX: 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- RX: 956ea1b8f6529479dcd665aada957b04b35f6449
- composed: 9d215e1e6b6c121282e8c79755379eb9d880a97f

Two unmodified native Node v22.16.0 runs exited zero, stdout byte-identical. SHA256 56d4a0a1151dc5c1dd76127e7161dc9dd1351d5e9a0811732ad38db5a2f3e196.

Output: {"checks":151552,"cases":2048,"frames":16384,"baudPairs":1024}

Each case covers a pair of supported BAUD values, one of two clock origins, and two distinct instances alternating clean epochs. Compare frame duration, configuration readback, local clock continuity, expected clean data/status, complete ordered history and peer snapshots. 16384 clean TX/RX frame pairs, not a count of unique payload combinations. Reproduction: node tools/test_hc11_sci_nominal_reconfiguration_93.mjs.

PASS within modeled nominal subset. No claim about active-transmission reconfiguration, electrical timing, optional SCI modes or actual ECU integration. No changes to core, peripheral models, firmware, calibration, CI or hardware. Fixed historic manifests unchanged.
