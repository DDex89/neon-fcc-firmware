# HC11-94 — synthetic CPU/SCI clock composition

2026-12-05. Scope: generic offline ordinary instruction scheduling and clean character-level SCI. No production firmware, device I/O, physical serial line or diagnostic protocol.

## Reuse
Reviewed HC11-92/93, central research registry, HC11-CORE-QUALIFICATION-10/11/12. Existing SCI host partition tests and ordinary CPU timing tests cover separate components; this test exercises the composition at shared frame observation points. Parallel core campaign results remain separately owned; no duplicate historical counts added.

## Native evidence
[Test](../tools/test_hc11_sci_cpu_clock_94.mjs), commit 0633ded74db0cf128a5aacb9ed2a844475b1a0b3, blob ab77cbca34c69fecce251401a8ec7366b0753139. Node v22.16.0; five dependencies extracted from supplied archive, independently checked by Git blob hash. Published test and dependency identities at commit verified 6/6:
- CPU core ab66b128d0b6ef3e836623676fa70b05c731e812
- SCI timed 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- SCI TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- SCI RX 956ea1b8f6529479dcd665aada957b04b35f6449
- SCI composed 9d215e1e6b6c121282e8c79755379eb9d880a97f

Native command: node tools/test_hc11_sci_cpu_clock_94.mjs
Output: {"checks":6171456,"cases":64,"instructions":2056320,"frames":192}
First exit 0, elapsed 0.35 s; repeat exit 0, empty stderr, byte-identical stdout. SHA256 427acd654c442fb0f6940cbf1a19d85536fb7a213ac035d2da6bf09abae36511.

32 supported BAUD configurations and two initial phases of the same ordinary NOP/BRA loop. Each case has three frame observation intervals. Compare independent expected instruction cost, cumulative cycle total, callback kind, CPU context, expected clean character status/data, absolute completed-frame history, and equivalence to a separate SCI instance advanced only at frame boundaries. The reference instance uses the same SCI implementation, so the equivalence test is a composition/partition invariant, not independent device conformance.

## Disposition
PASS at the modeled instruction-boundary clock and aligned frame observation points. This test deliberately uses host-side model register operations, not CPU MMIO integration, and does not claim sub-instruction bus timing or electrical behavior. No new claim about optional SCI modes, physical hardware, or full ECU integration. No core/model/firmware/calibration/CI/hardware modifications. New assertion executions 6171456, not a globally unique state count. Previously recorded suites not rerun.
