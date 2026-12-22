# HC11-101 — heterogeneous host snapshot regions and restart isolation

2026-12-05. Directed generic in-memory host fixture test under readiness gate G6, not ECU RAM/EEPROM modeling. No CPU instructions, ECU addresses, ROM, hardware, external communications or physical persistence exercised.

## Reuse and concrete delta

HC11-100 retains G6 as PARTIAL. Reviewed host_snapshot_fixture.mjs, test_host_snapshot_fixture.mjs, synthetic_host_lifecycle.mjs, test_synthetic_host_lifecycle.mjs and STORAGE-EVIDENCE-58 at preflight 53ff3c0ea2fe0607987e7945eae24c7d3dea078e. Existing snapshot matrix varies equal region lengths and includes two restart generations; the composed host lifecycle test uses one byte per region. The new test isolates independently sized regions supplied as offset views into a shared backing array, with four generations and independently evolving sibling/parent copies. No previous suite replay.

## Native execution

[Test](../tools/test_hc11_host_snapshot_regions_101.mjs), commit 58238e9d02d124099e8c259d79d03b5029e9f3fe, Git blob 14b7e23b801ae5427378ce449220779811c74586. Extracted only host_snapshot_fixture.mjs from owner archive ECU-Test-Bench-main.zip; independently computed Git blob dfcf1a1de3306bde85a0338381dcfc67544f137e. Both local source identities match published GitHub files at test commit, 2/2.

Node v22.16.0, two direct invocations both exit 0, stdout compared by cmp. Output:
```
{"cases":162,"restarts":1296,"checks":4212}
```
SHA-256 3a5b97fdac901fe43cacef84308c725ed0cd8b64fca700488af82ba1cf8d3e0f.
Command: node tools/test_hc11_host_snapshot_regions_101.mjs.

27 independent length combinations (scratch 0/1/17, session 0/2/64, durable 0/3/256), three seeds, two initial explicit session policies. Four generations with alternating clear/retain, two independent child instances per generation. Checks constructor and replacement detachment from offset views, policy application, detached returned snapshots, parent/sibling isolation, and root state after descendants change. The fixture uses byte arrays only; durable is a region name, not a physical retention claim. No claim of unique machine states.

## Disposition

PASS for the specific host fixture contract. G6 remains PARTIAL for persistent state and complete device restart. S01/F04 and physical qualification unchanged. No RAM-OWNERSHIP re-investigation, changes or allocations. No change to fixture, core, models, firmware, calibration, CI configuration or hardware. New recorded assertions 4212; provisional aggregate of prior HC11-100 evidence plus this module is 65 distinct leaf paths / 507738977 assertions, not a combined run.