# HC11-110 — nominal CPU/timer/ADC/SCI composition candidate

2026-12-05. Directed ordinary synthetic offline regression. No production ECU image, external device, active interrupt service or physical I/O.

## Reconciliation
Preflight main c434dc19140c931ceb376c2a3d7cc867adbb332c, register blob 08d213912def4a76c52143d8acb8096b0506aefd. HC11-99 qualifies CPU/timer/SCI, HC11-106 qualifies host-driven ADC/SCI, HC11-108/109 qualify settled synthetic ADC values and sequences. No direct four-component CPU-driven test is identified in the reviewed HC11 reports. New candidate: three representative BAUD settings, two ordinary ADC modes and two fixture sample values (12 planned scenarios), settled reads and clean serial exchange, common modeled clocks and final CPU context.

## Evidence and disposition
[Candidate test](../tools/test_hc11_nominal_cpu_adc_sci_110.mjs), commit 5337779c76d1af86b7d371ad2ae91523980923ed, blob d085b352f54cb2c90ff69532e25ad17fc14c4caa. Local Node v22.16.0 syntax check exit 0; local git hash-object matches the fetched published blob. Direct Git transport failed DNS resolution in the execution environment; exact runtime dependencies were not locally available. No native model execution or functional PASS claimed. Run from repository root with Node: node tools/test_hc11_nominal_cpu_adc_sci_110.mjs. Record actual stdout, exit status, dependency identities and repeatability before acceptance.

Status PREPARED / EXECUTION_PENDING. Aggregate remains 72 distinct leaf paths / 507748111 recorded assertions from previous evidence, not a combined invocation or unique states. G7 remains PARTIAL; physical qualification DEFERRED. No core, model, firmware, calibration, CI, hardware or RAM-OWNERSHIP changes.

## Owner Windows execution — 2026-12-05

The owner supplied the console log showing a successful fast-forward from c56ad91 to 5a6d46113f7f9d490978dc65233632a3e6b51cf9 and the following test stdout:

```json
{"cases":12,"instructions":716904,"conversions":12,"checks":3584676}
```

The console returned to its PowerShell prompt with no error shown after the result. The remote test blob at the pulled revision is d085b352f54cb2c90ff69532e25ad17fc14c4caa, matching the original publication. One owner-reported execution PASS within the nominal synthetic scope. Local file hashes, dependency identities, explicit exit code, Node version and a second repeatability run were not supplied; independent native reproduction remains pending. This supersedes the earlier execution-pending status for owner-reported evidence only.

Provisional aggregate including this separate reported execution: 73 leaf paths / 511332787 recorded assertion executions (not unique states or a combined run). G7 remains PARTIAL and physical qualification DEFERRED. No model, core, firmware, calibration, CI, hardware or RAM-OWNERSHIP changes in this evidence update.
