# HC11-104 — fixed-input recent integration replay

2026-12-05. Reproducibility gap closure for the five separately published nominal model and host-fixture tests HC11-98/99/101/102/103. No new functional coverage, no ECU image, physical device, production firmware or CI invocation.

## Native evidence
[Runner](../tools/run_hc11_recent_integration_104.mjs), commit 6d2a36f90de185e7bdf8d1a880cbace9ead6af5f, Git blob e9cc66d7c814322db2ea06b419eca576992f5709. Collected the unchanged locally preserved source files from the five prior isolated test directories into a single directory. Ten dependencies and five test files: 15/15 independently computed Git blob identities match the published source pins before and after both runs. All 15 GitHub source identities at the runner publication commit also match. The published runner Git blob is identical to the locally executed file.

Node v22.16.0, two complete native runs, exit 0, elapsed 2.21 s and 2.05 s. Identical aggregate stdout verified by cmp. Aggregate SHA-256: c16925c10390319646fb5d9a954c20e304d13b021d66ac572eac7811b1f15d26.

| Test | Recorded assertions | Replayed assertions | Output SHA-256 matches original |
|---|---:|---:|---|
| HC11-98 | 6912 | 6912 | YES |
| HC11-99 | 5720282 | 5720282 | YES |
| HC11-101 | 4212 | 4212 | YES |
| HC11-102 | 1296 | 1296 | YES |
| HC11-103 | 420 | 420 | YES |
| Total | 5733122 | 5733122 | 5/5 |

The runner checks exact input identity, child exit status, empty stderr, assertion counts and each child's exact stdout SHA-256. It uses fixed filenames, a timeout and the installed Node executable, and never downloads dependencies or launches CI. Invoke from repository root: node tools/run_hc11_recent_integration_104.mjs. Any future intentional source change requires a separate requalification; do not silently repin. Tested on Node v22.16.0 in the current local environment, not Windows or other Node versions.

## Disposition
PASS for the combined reproduction of the five selected suites; no additional leaf test and no new functional assertions. Prior aggregate remains 67 distinct leaf paths and 507740693 recorded assertion executions. Not a single run of all 67 tests. G6/G7, complete ECU integration and physical qualification remain at their previous scoped status. RAM-OWNERSHIP remains parked. No changes to core, models, historical tests, firmware, calibrations, CI configuration or hardware.
