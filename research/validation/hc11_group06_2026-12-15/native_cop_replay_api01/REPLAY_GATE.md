# HC11-G06-NATIVE-COP-REPLAY-API01 — preflight COMPLETE; native execution OPEN

2026-12-15. Group06 only. Immutable baseline 6369b04a89f2fc850cf6c8090e4b085355d5008a, tree 1fae91eb48e172c08793a2f7255f34d62ad61169. HC11-100 stop rule: consolidate existing HOST PASS evidence instead of adding another optional matrix. Authorized GitHub API access works. Direct git ls-remote in the assistant's separate Linux environment still fails DNS; no gh executable there. No claim about the owner's network. No new HC11 execution in this cycle.

## Exact inventory

Four source manifests and their reference outputs reopened from the pinned tree. All 96 declared source path/blob pairs match (27 distinct files, 23 shared dependencies and four entries; zero conflict). Reference outputs match the pinned tree and each summary's status, row count and assertion arithmetic.

| Suite | Source manifest blob | Reference output blob | Cases | Instructions | Elapsed modeled E units | Checks | Resets |
|---|---|---|---:|---:|---:|---:|---:|
| RUNNING-RATES01 | 6941cbed1b036588c17d02e1445cfe05bd2e0f51 | f03e9943592ea2dc1108b6d313d2516b9aede5f6 | 6 | 1835022 | 5505084 | 5507551 | 6 |
| ABSENT-INTEGRATION01 | 19e82c64f399b24cc7ba7d062860a753a8afbb23 | 0bc807c7a1357883e8fa58655a208b31448522f1 | 5 | 10948 | 2883662 | 35137 | 0 |
| SERVICE-TIE-INTEGRATION01 | 8743c3f71494d9f2b585be0812c4c1cc7b5600ab | 048be99e6ee35f9306773df32cd1a41ab1dc16c1 | 6 | 98300 | 262202 | 295144 | 6 |
| SERVICE-TIE-RATES01 | 7f15d6b59eda0a74871b8dad5154e1c06a4fc3c0 | a3871198cbca3656dd562d02659fcffb5ffd361e | 9 | 647815 | 11010129 | 1943902 | 9 |
| Total per proposed pass | | | 26 | 2592085 | 19661077 | 7781734 | 21 |

These are prior HOST counts and planned native replay expectations; no new functional coverage or native assertion executions credited. Repeated A/B would be 15563468 counted checks if all match. Counts are not unique states.

## Consolidated API-only owner runner

tools/run_hc11e_native_cop_replay_api_20261215.py; exact Git blob 3e569b2a57176553950c0c590947b9a8cde8f06a; SHA-256 fbca8c6832ffb36b73f78e5c4648d5ced9779ef14dbc16f62a0b67871c36a687; 8633 bytes. Uses existing authorized gh CLI session, no direct git checkout, no authentication changes, no automatic push. Fetches the eight pinned manifest/reference blobs and the union of 27 source blobs, decodes and validates exact Git object identity, computes SHA-256 and runs node --check. Runs each exact original test twice under actual Node.js, not the V8 adapter. Acceptance per suite: both process exits zero, empty stderr, byte-identical A/B and exact prior HOST JSON. Saves per-run stdout/stderr, expected reference, source manifests, environment and summary; ZIP CRC checked, member hashes recorded; desktop fallback HOME. Temporary files removed only after successful packaging. Failures remain recorded as FAIL; other suites continue after ordinary test failures. An interruption or preparation failure does not qualify a suite.

## Actual local launcher qualification only

Python 3.13.5 compilation PASS. Mock API response decoding and rejection of inconsistent size PASS; 27 toy source files with four dummy entry scripts passed Node v22.16.0 syntax. Two passes of four dummy programs (eight actual Node processes) produced matching expected output. Negative control deliberately changed one dummy entry, and a second eight-process replay rejected identical but wrong A/B while other three passed. ZIP CRC and every member SHA-256 independently verified. Initial mock rejection check failed because its response was frozen by the test harness; corrected the mock to construct the response at each call; rerun passed without modifying runner. These are launcher-only checks using toy inputs, not emulator execution. API transport itself not tested locally against live gh due to missing CLI/DNS. Native A/B of the four real suites OPEN pending actual artifact.

Group01: record replay preparation and identity reconciliation COMPLETE, no new native coverage. Group02 common exact-ROM reference remains separate. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No changes to existing core/models, firmware, main, CI, shared registry or other groups.
