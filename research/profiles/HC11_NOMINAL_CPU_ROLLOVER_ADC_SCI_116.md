# HC11-116 — directed nominal timer rollover with CPU/ADC/SCI composition

2026-12-05. Ordinary offline synthetic regression, no production ECU image, external device, active interrupt service or physical I/O. Preflight 6e73b7a53394a0b9237e5ea7f0c471cca11e6943. HC11-114 identifies the residual directed nominal contract; HC11-115 confirms owner-host repeatability of the existing baseline. HC11-113 covers the four startup divisors but does not reach a counter wrap. This test adds one ordinary wrap per divisor, with a fixed BAUD and ADC fixture, avoiding a duplicate parameter matrix.

[Candidate](../tools/test_hc11_nominal_cpu_rollover_adc_sci_116.mjs), publication e49088546ebd085a2212b7a61d9a1121edd053c6, Git blob d39328a26e4279e5dfc1935c1f94f118eb68e637. Read back from the publication commit. Complete remote tree confirms all seven static import dependency identities match HC11-115 (7/7).

## Planned acceptance

The existing HC11-113 timer-state oracle is reused. Independent arithmetic checks the expected wrap position and that the nominal ADC conversion and SCI transmit preamble span that position for each divisor. Candidate checks the timer state and common clocks at every modeled instruction boundary, exactly one rollover, settled ADC result, clean SCI exchange and final CPU context. No claim of physical timing, interrupt delivery, or arbitrary multi-wrap integration.

| Divider | Expected wrap clock | Planned instructions | Planned assertions |
|---:|---:|---:|---:|
| 1 | 65536 | 22030 | 66109 |
| 4 | 262126 | 87560 | 262699 |
| 8 | 524246 | 174935 | 524824 |
| 16 | 1048486 | 349683 | 1049068 |
| Total | 4 wraps | 634208 | 1902700 |

Expected stdout counters: cases=4, instructions=634208, conversions=4, checks=1902700. These are calculated predictions, not runtime evidence.

Run: `node tools/test_hc11_nominal_cpu_rollover_adc_sci_116.mjs`.

PREPARED / EXECUTION_PENDING. No native Node syntax check or model execution performed in this session. Record actual stdout, exit status and reproducibility before accepting. Historical aggregate unchanged: 75 distinct leaf paths / 511468523 recorded assertions. G7 PARTIAL; physical DEFERRED. No changes to core, models, firmware, calibration, CI, hardware or RAM-OWNERSHIP.

## Owner Windows execution — 2026-12-05

Owner console log shows successful fast-forward from 6200fa9 to da6aec18a1eeba14840f0574b8f99561c5762229, followed by:

```json
{"cases":4,"instructions":634208,"conversions":4,"checks":1902700}
```

All four counters match the planned values. No execution error shown; PowerShell prompt returned. Complete remote Git tree at the pulled revision confirms the candidate and seven static dependency identities (8/8). PASS for the owner-reported directed nominal rollover contract, one rollover per startup divider, including ADC and SCI preamble overlap. Explicit exit code, local input hashes, runtime version for this specific invocation and second execution were not supplied. This supersedes preparation status for owner-reported evidence, not independent reproduction. New leaf increment 1902700 recorded assertions; cumulative 76 distinct leaf paths / 513371223 recorded assertions, not unique states or a combined run. G7 remains PARTIAL for other requirements; physical DEFERRED. No executable, calibration, CI or hardware changes in this evidence update.
