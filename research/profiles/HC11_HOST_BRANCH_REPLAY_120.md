# HC11-120 — fixed-input host branch policy replay

2026-12-05. Preflight 7d6c20980e905c48395fb85a918476579b6a09ca. HC11-119 owner result is recorded as scoped PASS; local input identities and repeatability were not recorded. Reuse the corrected fixed-input HC11-118 replay implementation, changing only the pinned inputs and selected existing host fixture test. No production ROM, external device, physical persistence or new functional contract.

[Runner](../tools/run_hc11_host_branch_replay_120.mjs), commit e807b920654d21b742a5cc2a0e539121b3d981ad, blob 6a44f943bec4b0965673cec16913b8d21928ec90. Readback verified; complete preflight tree matches all eleven input pins (one test and ten dependencies). Verify raw and CRLF-only canonical Git blob identities before execution and after each round, child exit status, empty stderr, recorded counters and identical repeated stdout SHA-256.

Expected per round: 8 cases / 40 steps / 32 forks / 192 assertions; two rounds 384 replayed assertions and zero new functional assertions. Run: `node tools/run_hc11_host_branch_replay_120.mjs`.

PREPARED / EXECUTION_PENDING; native syntax and execution not performed in this session. No new coverage. Aggregate remains 77 leaf paths / 513371415 recorded assertions. G6/G7 PARTIAL. Full device reset and physical retention not established by this fixture. No change to existing models, core, firmware, calibration, CI or hardware.

## Owner Windows replay result — 2026-12-06

Owner console log after fast-forward to e3f7363d23ede68944696ab1720bb1cfacf99cd3: Node v24.22.1 / win32, status PASS. Both HC11-119 rounds returned 8 cases, 40 steps, 32 forks and 192 assertions; both exit 0, zero stderr bytes. Identical stdout SHA-256 6b7324e9e9ceec7ec3afcaeb85bb90de5fe908994e49399784ad5e0abede2605. All eleven canonical input hashes match following CRLF-only normalization; the runner verifies raw and canonical identities before execution and after each round. Complete remote tree at the pulled revision independently matches all eleven pins and the runner blob 6a44f943bec4b0965673cec16913b8d21928ec90. 384 replayed assertions, zero new functional assertions. PASS for owner-host repeatability, not independent second-host or physical validation. Aggregate unchanged 77 leaf paths / 513371415 recorded assertions. G6/G7 PARTIAL; no executable or hardware changes in this evidence update.
