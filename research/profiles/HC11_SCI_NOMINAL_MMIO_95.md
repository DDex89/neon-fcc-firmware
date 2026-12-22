# HC11-95 — nominal CPU/SCI register integration

2026-12-05. Offline synthetic instruction execution and ordinary clean 8N1 character transfer. No production ROM, diagnostic protocol, external connection or device I/O.

## Reuse and scope
Reviewed HC11-92/93/94, prior SCI composed CPU tests, and the central register including parallel HC11-CORE-QUALIFICATION-13. Earlier integration tested selected BAUD settings and legacy configurations; HC11-94 tested CPU clock composition with host-side register operations. This test covers all 32 modeled BAUD configurations with normal CPU instructions accessing the existing SCI register bridge in cpuOnly mode, using a minimal clock-only timer fixture rather than qualifying a timer device.

## Native evidence
[Test](../tools/test_hc11_sci_nominal_mmio_95.mjs), commit 9aea15166f1a897d4413a72470c97f47a65accd1, blob c9ef0aedadcf34ec36f4dc29ac616ac47c3021b4. Six dependencies extracted from owner archive and locally hashed using git hash-object. All seven source identities at publication commit match local sources:
- CPU core ab66b128d0b6ef3e836623676fa70b05c731e812
- SCI timed 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- SCI TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- SCI RX 956ea1b8f6529479dcd665aada957b04b35f6449
- SCI composed 9d215e1e6b6c121282e8c79755379eb9d880a97f
- SCI bridge 80af4f88336555e1179d964e2de3b5c0e5e20f6f

The first draft failed the final cycle expectation by two E-cycles. Independent recalculation of the fixed prefix gives 26 rather than 24 cycles; the reference offsets were normalized accordingly. No emulator or model correction was made. The corrected test passed two direct, unmodified Node v22.16.0 invocations (0.37 s and 0.33 s, exit zero, identical stdout).

Output: {"cases":64,"instructions":1143954,"checks":2288420}
SHA256: 29880cebfae6b352e1cfe9ad60388bd27d3cb3ad334a710864d290d705ca3fe9.

64 scenarios: 32 BAUD configurations and two clean payloads. Compare CPU register observations, absolute frame history, instruction-boundary callback chronology, cycle totals, final CPU context, and disabled state after ordinary transfer. Reproduce: node tools/test_hc11_sci_nominal_mmio_95.mjs.

## Disposition
PASS for the tested ordinary register-level composition. Clock-only timer stub, synthetic RX input, two payloads, instruction-boundary timing and nominal 8N1 subset are explicit limits. No physical bus timing, optional modes, real timer arbitration, actual ECU or physical integration claim. No changes to core, peripheral models, firmware, calibration, CI or hardware. New test assertion executions 2288420; no historical regression replay or globally unique coverage claim. Parallel phase-13 is separately owned and not added to this count.
