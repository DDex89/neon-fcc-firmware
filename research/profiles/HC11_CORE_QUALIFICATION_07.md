# HC11-CORE-QUALIFICATION-07 — pinned regression inputs and native wrapper self-test

2026-12-05. OPEN. Predecessor [phase 06](HC11_CORE_QUALIFICATION_06.md). CPU core unchanged `ab66b128d0b6ef3e836623676fa70b05c731e812`.

## Native execution boundary

Node v22.16.0 available locally. Direct `git ls-remote` failed: Could not resolve host: github.com. GitHub connector reads succeeded. The published native runner was copied exactly and verified against Git blob `f9f14d6de7b0a7962752d785984ff21f76483a47`. A separate temporary mock contract and mock child suites exercised seven scenarios/16 assertions on Node: successful child execution, source hash mismatch, missing file, malformed JSON, nonzero child exit, wrong count, and source change during execution. All passed. Published [native self-test](../tools/verify_hc11_native_wrapper.mjs) matches the locally executed source blob `814d2d39bd0caab9f16fda6d00e5cff31424bf97`.

## Strict input and result contract

All 25 source blob identities (CPU, arbiter, runner, 22 tests) re-read from GitHub, matched prior evidence and pinned in the regression contract. The contract itself has recorded blob `29d6a4d4364fff75dedef1f248ae9cebba10c58f`, not self-pinned. New guards require the nested-index capability group and per-page opcode counts/classification rather than only totals. Extended [contract self-test](../tools/verify_hc11_regression_contract.mjs): 25 scenarios/25 assertions, all passed.

| Selected actual suite replay in session JS | Cases | Checks |
|---|---:|---:|
| Nested indexed context | 534368 | 1126816 |
| Opcode inventory | 1020 | 3060 |
| Decode classification | 1024 | 1040 |
| Total | 536412 | 1130916 |

All passed the strengthened result contract. Three negative controls independently rejected omitted capability group and balanced per-page drift (inventory and static classification). The prior 22-suite result 36651399 cases/136953543 checks remains phase-06 evidence on unchanged source; repeated selected cases are not additive independent coverage.

## Reproduce in a local checkout

```bash
node tools/verify_hc11_native_wrapper.mjs
node tools/verify_hc11_regression_contract.mjs
node tools/run_hc11_synthetic_regression.mjs
```

The first command was tested natively on the exact published self-test source, with mock suites. The final command has not yet run against the native repository checkout in this environment.

## Open gates

- All 25 pinned Git blob IDs fetched again and matched previous identities. The contract itself is recorded separately by blob, not self-pinned.
- Native mock wrapper self-test used the byte-identical published runner and a separate minimal mock contract. It verifies process, JSON, source and result failure paths, not native execution of the actual 22 processor suites.
- Actual results of three published suites re-executed in session JS and validated by the tightened contract. Remaining 19 unchanged suites were not re-executed this phase; prior totals not added again.
- No new hardware exception, TEST, late arbitration or physical bus timing implementation. Full native integration remains open.
- No production ROM, firmware, ASM, FLASH, calibrations, XDF, CI or hardware changes.

RAM-OWNERSHIP-49 remains paused 30/42; 37 potential ROM bytes unqualified. [JSON evidence](HC11_CORE_QUALIFICATION_07.json).
