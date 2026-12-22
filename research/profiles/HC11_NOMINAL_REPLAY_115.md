# HC11-115 — fixed-input replay of HC11-110/112/113

2026-12-05. Reproducibility preparation, ordinary offline synthetic regression only. Preflight c2d4e64748e9d7f2590222ae34a62f6d47f9e910. HC11-114 residual-scope decision retained.

[Runner](../tools/run_hc11_nominal_replay_115.mjs), commit b015e9f1ac0e2b9618e4e6876a83618f95c33579, Git blob 4b31eafef5e318ca6914123a47497e5e3111504a, read back from the publication commit. The complete preflight GitHub tree confirms 10/10 pinned input identities (three existing nominal tests and seven shared dependencies). Exact pins are embedded in the runner.

| Suite | Expected cases | Instructions | Conversions | Assertions |
|---|---:|---:|---:|---:|
| HC11-110 | 12 | 716904 | 12 | 3584676 |
| HC11-112 | 8 | 19296 | 24 | 96616 |
| HC11-113 | 16 | 12960 | 16 | 39120 |
| Total per round | 36 | 749160 | 52 | 3720412 |

Two rounds planned, 7440824 replayed assertions. Counts are predictions, not new observed execution. Before the first round and after each round, compute exact raw-byte Git blob SHA-1 for all ten inputs. For each fixed test, check child exit zero, no signal, empty stderr, parsed JSON equality with recorded counters, and matching stdout SHA-256 across both rounds. Record runtime version/platform, input identities and each round's results. Raw-byte checking deliberately rejects line-ending differences as identity mismatches, not as functional emulator failures. No downloads, CI or device access by the runner.

Run from the repository root: `node tools/run_hc11_nominal_replay_115.mjs`.

Status PREPARED / EXECUTION_PENDING. Neither Node syntax check nor native execution of the new runner was performed in this session. Historical owner-reported results remain valid within their stated scope. Successful replay would demonstrate repeatability on the executing host, not independent silicon accuracy or a new functional test. No additions to historical aggregate (75 leaf paths / 511468523 recorded assertions); G7 PARTIAL and physical DEFERRED. No core, model, firmware, calibration, XDF, CI, hardware or RAM-OWNERSHIP changes.

## Owner Windows preflight and CRLF correction — 2026-12-05

Owner log after fast-forward to d101fe1: Node v24.22.1, preflight stopped before any test execution on HC11-110 raw blob mismatch. Reported actual 59c58f76623dceffbd5c16e1e804befcd621a8ec, expected d085b352f54cb2c90ff69532e25ad17fc14c4caa. Independent SHA-1 calculation from the exact published text reproduced both: LF 3324 bytes / d085b352f54cb2c90ff69532e25ad17fc14c4caa; CRLF 3366 bytes / 59c58f76623dceffbd5c16e1e804befcd621a8ec. Thus the reported mismatch is explained by Windows line endings, not evidence of an emulator defect.

Runner-only correction [9bd583f](https://github.com/DDex89/ECU-Test-Bench/commit/9bd583f725893800fa40bceabccc56d650ea83c6), blob d0f38862115228edef2d5fa8685b55e40225e8a2. Exact raw identity remains accepted; otherwise only CRLF pairs are converted to LF while preserving all other bytes. Canonical blob must still equal the pinned identity; both raw and canonical identities are retained and compared before/after each round. No automatic file edits or pin replacement. The corrected runner has not been executed natively in this session. EXECUTION_PENDING; no new model assertions, historical aggregate unchanged. No core, model, firmware, calibration, CI or hardware changes.

## Owner Windows replay results — 2026-12-05

Owner console log after fast-forward to 6200fa9e072f9524e589276f9c0922c2390e941e, corrected runner blob d0f38862115228edef2d5fa8685b55e40225e8a2, Node v24.22.1 / win32: status PASS. All ten canonical Git blobs match the pinned sources; all ten working-tree files reported CRLF-normalized and their raw hashes are recorded below. The runner checks identities before execution and after both rounds. Both rounds report identical counters and stdout hashes, all six child exit codes zero, all stderr lengths zero.

| Suite | Cases per round | Instructions | Conversions | Assertions | stdout SHA-256 (both rounds) |
|---|---:|---:|---:|---:|---|
| HC11-110 | 12 | 716904 | 12 | 3584676 | a01ba6fc53e18b6e659e210c101ace63da5e9ce727125e117564ec920c56d470 |
| HC11-112 | 8 | 19296 | 24 | 96616 | a8313e2908096e30d346f7596d0bfdb3118b5d14c693314a5459e5834e5ed0d8 |
| HC11-113 | 16 | 12960 | 16 | 39120 | c7f8d87b8aea2b3f2be95b06192fcc0a83e89f139e73c58fa55c98c8fdd70b0e |

HC11-112 also reports 24 frame pairs per round. 3720412 assertions per round, 7440824 across both; newFunctionalAssertions=0. Independent readback of the complete GitHub tree at the pulled revision matches all ten canonical input identities and corrected runner identity.

| Input (tools/) | Reported raw Windows Git blob |
|---|---|
| test_hc11_nominal_cpu_adc_sci_110.mjs | 59c58f76623dceffbd5c16e1e804befcd621a8ec |
| test_hc11_nominal_cpu_adc_sequence_112.mjs | 40898e021618d83f0fbbd713393cd1e14624acfc |
| test_hc11_nominal_cpu_prescaled_adc_sci_113.mjs | 010916deaea581d8018a9b71f4fa893824a84c72 |
| verify_fcc_binary_isr.mjs | d1b88179714dafe49ad51dfee758a003d9fe44d2 |
| probe_fcc_audited_timing.mjs | 16143d44a4fff1f538f9a4220c3c19c0bd7d09e7 |
| fcc_sci_composed_model.mjs | bdad706bdd251baf20ebb24a87f0bf8cb9caf713 |
| fcc_sci_control_bridge.mjs | 91abc12d9fff6d93660c629b8bfa450e41879ad2 |
| fcc_sci_timed_model.mjs | d4d2f5fe2c7cfdb9a3e8e2e87c4c03688784caf8 |
| fcc_sci_tx_control.mjs | 339d532e41077abccd0d7443a4fa871a98b9f5bf |
| fcc_sci_rx_control.mjs | 228ccaeb276adcb9542331cc38f8d3bdaedfeb36 |

Git pull emitted pack/index unlink warnings during local housekeeping, but the fast-forward and runner execution completed. These warnings are separate from functional results; local repository maintenance integrity was not independently verified. PASS for owner-host repeatability and normalized input provenance; no independent second-host run or physical qualification. Aggregate unchanged: 75 leaf paths / 511468523 recorded assertions. G7 PARTIAL. No executable or hardware changes in this evidence update.
