# HC11-111 — HC11-110 source identity and count reconciliation

2026-12-05. Documentary and arithmetic audit; no new runtime or physical experiment.

## Immutable inputs
Owner console log: fast-forward to 5a6d46113f7f9d490978dc65233632a3e6b51cf9; reported stdout {"cases":12,"instructions":716904,"conversions":12,"checks":3584676}; returned PowerShell prompt. The log does not contain an explicit exit code or local blob hashes.
Compared complete GitHub trees at that revision and preflight 73dad05a77cc2b159a0924ad1a71eba94c64a25e, neither truncated. Inspected static module imports at owner revision; eight repository files in the static import closure, plus Node built-ins.

| File under tools/ | Git blob at both revisions |
|---|---|
| test_hc11_nominal_cpu_adc_sci_110.mjs | d085b352f54cb2c90ff69532e25ad17fc14c4caa |
| verify_fcc_binary_isr.mjs | ab66b128d0b6ef3e836623676fa70b05c731e812 |
| probe_fcc_audited_timing.mjs | a30cabead19ac4fc55d1756657acc53db28f42d8 |
| fcc_sci_composed_model.mjs | 9d215e1e6b6c121282e8c79755379eb9d880a97f |
| fcc_sci_control_bridge.mjs | 80af4f88336555e1179d964e2de3b5c0e5e20f6f |
| fcc_sci_timed_model.mjs | 2a86046bf607bb2b348b8bd9437e3a7e19cf861c |
| fcc_sci_tx_control.mjs | 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e |
| fcc_sci_rx_control.mjs | 956ea1b8f6529479dcd665aada957b04b35f6449 |

8/8 remote identities agree. All seven dependency identities also agree with HC11-106's published baseline. This is not proof of the owner working-tree bytes.

## Independent count arithmetic
Calculated the planned instruction and assertion totals from the published candidate's loop sizes and assertion structure. Four scenarios per BAUD setting.

| BAUD | Cases | Instructions | Assertions |
|---|---:|---:|---:|
| 0 | 4 | 884 | 4472 |
| 18 | 4 | 5580 | 27952 |
| 55 | 4 | 710440 | 3552252 |
| Total | 12 | 716904 | 3584676 |

Matches the four reported counters including 12 conversions (one per case). This is a consistency check, not independent verification of model outputs.

## Remaining nominal coverage
HC11-103 covers host-driven prescaled timer + SCI; HC11-99 covers CPU + timer + SCI at default divider; HC11-106 covers host-driven ADC + SCI; HC11-109 covers host-driven successive conversions; HC11-110 covers a single settled CPU-driven conversion with clean SCI and default timer divider. No new 111/112 test found in the preflight tree. A distinct potential requirement is a CPU-driven repeated settled conversion lifecycle in the same synthetic instance while ordinary serial exchange remains functional. Prefer a small directed acceptance scenario over further broad matrix expansion. Prescaled four-way composition is a separate potential requirement; no blanket cross-product or physical claim.

Remote identity and arithmetic reconciliation PASS. Local input hashes, Node version, explicit exit code and independent repeatability remain pending. No new model execution, no new functional assertion counts. Provisional aggregate unchanged: 73 leaf paths / 511332787 recorded assertion executions. G7 PARTIAL, physical DEFERRED; no changes to core, model, firmware, calibration, CI, hardware or RAM-OWNERSHIP.
