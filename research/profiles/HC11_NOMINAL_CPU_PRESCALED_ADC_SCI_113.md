# HC11-113 — nominal CPU/timer/ADC/SCI composition with startup prescaler

2026-12-05. Ordinary offline synthetic model contract. No production ECU image, external device, active interrupt service or physical I/O.

## Reconciliation
Preflight fc367adc8dec5d7de0d38cd28b9480198f748450. HC11-103 covers host-driven prescaled timer/SCI composition; HC11-110 covers a CPU-driven settled conversion and clean SCI exchange with the default timer divider; HC11-112 remains execution pending for repeated conversions. HC11-113 is a separate directed startup prescaler composition requirement, not a replacement for HC11-112. Four ordinary divider settings, two representative BAUD settings and two ADC modes with a fixed synthetic sample. Divide-by-one is the internal comparison baseline; no claim of 16 independent new states.

## Published candidate
[Test](../tools/test_hc11_nominal_cpu_prescaled_adc_sci_113.mjs), commit 380b57b1e9e3e0a32aceb81b89be2d297a69d61c, Git blob f1ee0de9bbee4c4ebafb19df10d194fc9736c6c3. Read back from immutable publication commit. All seven imported repository dependency blobs match the HC11-111 baseline in the complete GitHub publication tree. No native Node syntax check or model invocation performed in this session.

## Arithmetic verification
The model counts elapsed startup cycles at the old divider before applying the new selection. Candidate expects selection at the end of the initial six modeled cycles; subsequent ticks are floor((end-6)/div) plus six, and residual phase is (end-6) modulo div. This is a model-contract expectation, not independently measured silicon timing.

Standalone arithmetic recurrence checked against the closed form for divisors 1/4/8/16, two expected final clocks, and interval partitions of 1/17/37/256. 21304 comparisons of the counter-and-phase pair, zero discrepancies. No repository emulator modules executed by this arithmetic check. Neither final clock reaches a wrap; rollover is outside this candidate's directed scope.

| BAUD | Planned cases | Planned instructions | Planned assertions | Expected final clock |
|---|---:|---:|---:|---:|
| 0 | 8 | 1784 | 5472 | 687 |
| 18 | 8 | 11176 | 33648 | 4209 |
| Total | 16 | 12960 | 39120 | — |

These counts and final clocks are derived from the candidate, not observed native output.

## Disposition
Arithmetic oracle check PASS. GitHub dependency identity 7/7 PASS. Candidate PREPARED / EXECUTION_PENDING. A full native run, local input identities and repeatability remain outstanding. HC11-112 also remains pending. No new runtime assertion count; provisional historical aggregate remains 73 paths / 511332787 recorded assertions. G7 PARTIAL, physical DEFERRED. No core, model, firmware, calibration, CI configuration, hardware or RAM-OWNERSHIP changes.

## Owner Windows execution — 2026-12-05

Owner console log shows successful fast-forward to 96c1a6edce3635d6ed5db4a7ba61df1553575838 followed by:

```json
{"cases":16,"instructions":12960,"conversions":16,"checks":39120}
```

All reported counters equal the candidate predictions. GitHub tree at the pulled revision is complete; test blob f1ee0de9bbee4c4ebafb19df10d194fc9736c6c3 and all seven static import dependency blobs match the published candidate and HC11-111 baseline (8/8 remote identities). Owner-reported execution PASS within the stated nominal scope: Ordinary four-component integration with startup timer divisors 1/4/8/16; rollover not exercised. No error shown in the supplied output. Explicit exit code, local working-tree hashes, Node version and independent repeatability were not supplied. This supersedes the initial execution-pending status for owner-reported evidence only.

Combined HC11-112/113 increment: 24 cases / 32256 instructions / 40 conversions / 135736 assertion executions. Provisional cumulative aggregate: 75 leaf paths / 511468523 recorded assertions, not unique states or a single run. Arithmetic-only HC11-113 checks excluded from that aggregate. G7 PARTIAL; physical qualification DEFERRED. No executable, calibration, CI or hardware changes in this evidence update.
