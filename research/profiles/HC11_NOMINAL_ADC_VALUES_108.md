# HC11-108 — settled synthetic ADC fixture values

2026-12-05. Directed G7 test of the existing offline conversion fixture, no ECU image, CPU program, physical sensor, external device or interrupt delivery.

## Delta
Preflight 90bb5b69228969323665d138f7ab7278fa3b00d2: 272 research records. HC11-106 compared two instances of the same peripheral model for independence from SCI traffic. HC11-108 uses a separately expressed expected value vector for two ordinary completed-conversion modes and covers all 256 possible values of the fixture's configurable sample. The fixed reference values are fixture conventions, not independently measured analog samples or silicon conformance data.

## Native execution
[Test](../tools/test_hc11_nominal_adc_values_108.mjs), commit 2a02e655f762fff27eb823130fdc37c0f5dae099, blob 9509f234d04345feffbd1c66ce93107b846a2a9a. Two dependencies extracted from owner archive ECU-Test-Bench-main.zip into /tmp/hc11-108. Recomputed Git blob SHA-1 from archive bytes:
- verify_fcc_binary_isr.mjs: ab66b128d0b6ef3e836623676fa70b05c731e812
- probe_fcc_audited_timing.mjs: a30cabead19ac4fc55d1756657acc53db28f42d8

Both source identities and the locally executed test blob match GitHub at the publication commit (3/3).
Node v22.16.0, two direct runs exit 0; stdout identical by cmp.
```
{"cases":1024,"conversions":1024,"checks":5120}
```
SHA-256 a1f06c32d233204c6ae07bd88dc56f499054e1d11a9f90e4ebafdc00a12ae7e9.
Command: node tools/test_hc11_nominal_adc_values_108.mjs.

All 256 sample values, two ordinary mode selections, two host partition sizes. Five checks per case: settled fixture result vector, completion state, one conversion record, recorded model duration and elapsed clock. No early reads, interrupted conversions, physical ADC accuracy or stock consumer behavior assessed. No model or test corrections needed.

## Disposition
PASS within this narrow fixture contract. 5120 fresh assertion executions; provisional HC11 aggregate 71 distinct leaf paths / 507746815 recorded assertions, not a combined invocation or unique-state count. G7 remains open outside qualified scope. Separate bench sensor/voltage/timing and TCC research remain independently accounted. No core, peripheral model, production firmware, calibration, CI configuration, hardware or RAM-OWNERSHIP changes.
