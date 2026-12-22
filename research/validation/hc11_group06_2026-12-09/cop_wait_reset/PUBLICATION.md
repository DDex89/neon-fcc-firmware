# COP WAIT RESET — historical evidence recovery, 2026-12-11

Status: HISTORICAL NATIVE RESULT / INCOMPLETE SOURCE PACKAGE. No new CPU execution; no new qualification or coverage increment.

Original run: 2026-12-09, Node v22.16.0 Linux x86_64; local commit cf3bbbbb0742a79f8a9f83c9f2dde7c9c8fdabcb. Original log records exit 0, two syntax checks, one native invocation. Stderr was not separately captured or hashed. The original report and ZIP were not recoverable from available files.

Recovered manifest and log with terminal LF restored; SHA-256 matches the group 06 handoff: manifest 4edbed31666aec706b1165844614b52edc21839614d412b137fd24aa710ba3a7; log a7498011ab32f48565467074fdaedfe33200bd9d119ddf01295f603b3c856f0e. Extracted original stdout SHA-256 bf2386c387991661b8e0bba4286039bec46b000be489d2df32391b5972a5d6ba matches manifest. Summary matches all fields, including 12 isolated cases, 5 integration cases, 5 reset handoffs, 60 isolated + 115 integration + 60 reused = 235 checks. Five diagnostic traces are present. No independent fixture reconstruction or execution. Do not add historical or reused counts to aggregate without group 01 reconciliation.

Source verification on group head 167be8bef38446cb1d1624b730b5730bc68e82ee: core and timer files matched both Git blob and SHA-256; their blobs also match main ebf01c1f986a3269be2d51f84d159a6ca78bf71b. The two standalone COP WAIT source files are absent from both branch trees; direct Git blob lookup returned 404. Required historical identities:

- `tools/verify_fcc_binary_isr.mjs`: blob `ab66b128d0b6ef3e836623676fa70b05c731e812`, SHA-256 `3d91e30e90256bd857557bf139efa4cc43a1286d1c8be4478a9201cd666ff2a8`; MATCH (both identities checked on prior group head).
- `tools/probe_fcc_audited_timing.mjs`: blob `a30cabead19ac4fc55d1756657acc53db28f42d8`, SHA-256 `3ad1cd74cad1245e1c53b813fe50894a848dcada4f63dd680e41ca6ac5566be1`; MATCH (both identities checked on prior group head).
- `tools/hc11e_cop_expiry_fixture.mjs`: blob `75e45ca59b119062c0bf2ed93056482fedddd140`, SHA-256 `54adbd09bbc660facd8637a87dfc06012154cb89d4235a3cd6da6846ab16b3c0`; MISSING.
- `tools/test_hc11e_cop_wait_reset_20261209.mjs`: blob `4130e3ec253fbc94415e1bc050f21dbc557373a6`, SHA-256 `1f8a8d0b03a3541b980cdb3efe426e5a458e8091234313257359b8bb5063d371`; MISSING.

Original report SHA-256 083d977599f771151dfd3019870bfe0ee6d97926abb4bf65eb3d8157b6f87994; original ZIP SHA-256 749febba4a9f2a00b3b535c90b4aba68322acecd2f67a5e34a46b4fa4e978853 (as recorded in historical handoff; not reverified). Recover these original files before claiming complete publication or reproducibility. Synthetic nominal scope only; no stock ROM or silicon qualification. CONFIG remains an external synthetic model input.
