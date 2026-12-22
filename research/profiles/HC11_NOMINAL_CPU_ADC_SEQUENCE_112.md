# HC11-112 — nominal CPU-driven ADC sequence with continuous SCI

2026-12-05. Ordinary offline synthetic model contract; no production ECU image, external device, active interrupt service or physical I/O.

## Reconciliation
Preflight 21145a0bb74ccd4c7603bad452dae71d5158efba. HC11-109 covers host-driven successive conversions, HC11-110 covers a single CPU-driven conversion with clean serial exchange. HC11-112 adds repeated settled conversion and serial exchange in one CPU instance, with SCI enabled continuously during the sequence. Two BAUD settings, two fixture sample values, two three-mode orders; eight planned cases, 24 completed conversions and 24 clean frame pairs. No broad matrix expansion.

## Candidate and evidence
[Test](../tools/test_hc11_nominal_cpu_adc_sequence_112.mjs), commit a074a36b405182f302053d734206e387711f6e8c, blob 16e31fec9c43bb7e1f819b61b54940654d84d9e2. Node v22.16.0 syntax check exit 0; local Git blob matches published test. Complete publication tree: seven static import dependency blobs match HC11-111 baseline (7/7).

Planned counts, arithmetic from candidate:
| BAUD | Cases | Instructions | Assertions |
|---|---:|---:|---:|
| 0 | 4 | 2604 | 13088 |
| 18 | 4 | 16692 | 83528 |
| Total | 8 | 19296 | 96616 |

Expected settled ADC vectors, ordered conversion history, clean SCI observations and TX history, common timer/CPU/SCI clock and final context. These are acceptance criteria, not observed outcomes. Direct Git DNS resolution failed; runtime dependencies unavailable in the local execution environment. Native model execution not performed. PREPARED / EXECUTION_PENDING. Reproduce from repository root: node tools/test_hc11_nominal_cpu_adc_sequence_112.mjs.

Aggregate remains 73 leaf paths / 511332787 recorded assertion executions, provisional and not unique states or a combined run. G7 PARTIAL; physical DEFERRED. No changes to core, models, firmware, calibration, CI, hardware or RAM-OWNERSHIP.

## Owner Windows execution — 2026-12-05

Owner console log shows successful fast-forward to 96c1a6edce3635d6ed5db4a7ba61df1553575838 followed by:

```json
{"cases":8,"instructions":19296,"conversions":24,"framePairs":24,"checks":96616}
```

All reported counters equal the candidate predictions. GitHub tree at the pulled revision is complete; test blob 16e31fec9c43bb7e1f819b61b54940654d84d9e2 and all seven static import dependency blobs match the published candidate and HC11-111 baseline (8/8 remote identities). Owner-reported execution PASS within the stated nominal scope: Repeated settled ADC conversions and clean SCI exchanges in one ordinary synthetic instance with continuous SCI enable. No error shown in the supplied output. Explicit exit code, local working-tree hashes, Node version and independent repeatability were not supplied. This supersedes the initial execution-pending status for owner-reported evidence only.

Combined HC11-112/113 increment: 24 cases / 32256 instructions / 40 conversions / 135736 assertion executions. Provisional cumulative aggregate: 75 leaf paths / 511468523 recorded assertions, not unique states or a single run. Arithmetic-only HC11-113 checks excluded from that aggregate. G7 PARTIAL; physical qualification DEFERRED. No executable, calibration, CI or hardware changes in this evidence update.
