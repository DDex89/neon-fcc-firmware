# HC11-92 — SCI host clock partition invariance

2026-12-05. Generic offline clean 8N1 model only. No production ROM, ECU diagnostic protocol, external connection or hardware interaction.

## Reuse and scope
Reviewed HC11-90, stock F04 live worklist, SCI-SCOPE-53, SCI-CONFORMANCE-50 / SCI-NATIVE-51 and the existing SCI long-clock and ideal-frame tests. Those qualify clean frames, nominal stream order and large absolute clocks; this new test isolates the effect of subdividing host time advances at otherwise identical observation boundaries. No repeated historical assertions counted as new. Parallel HC11-CORE-QUALIFICATION-10 remains separately owned; its byte/word hook coverage is not added here.

## Native evidence
[Test](../tools/test_hc11_sci_clock_partition_92.mjs), commit d9143eeb57943462a1e5486a90659c9f1d170acc, blob 9247e76708e1b23b7c2c971a96766a50cb8e70d8. Node v22.16.0; direct native invocation from isolated temporary directory with four model files extracted from supplied archive. Local Git blob hashes match fetched published blobs at test commit, 5/5 including test.
- timed: 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- TX: 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- RX: 956ea1b8f6529479dcd665aada957b04b35f6449
- composed: 9d215e1e6b6c121282e8c79755379eb9d880a97f

32 BAUD settings x 3 starting clocks x 3 inter-character idle intervals = 288 cases; 2304 reference frame pairs, each exercised in four independently instantiated models. Four partitions: single advance, near-boundary cuts, thirds/half, quarter cuts with repeated endpoint. Compare composed state, TX history, discarded/reset history at common observation points; independently check expected byte, clean status, absolute frame positions, idle notification/consumption, final clock and history length.

Native output: {"checks":86592,"cases":288,"frames":2304,"partitions":4}
Repeat native output SHA-256: 613d08e9d2b98574625e76ef47cb139a5f4a9bc69cdd20c73adaf701d24f488e. Both invocations successful; no discrepancies. Reproduce: node tools/test_hc11_sci_clock_partition_92.mjs.

## Disposition
PASS for this clean character-level host scheduling invariant. No electrical sampling, optional SCI modes, physical bus timing or full ECU integration implied. Prior fixed manifests and model sources unchanged. Hardware remains deferred. No edits to core, firmware, calibration or CI. New test assertion executions 86592; no claim of globally unique machine states.
