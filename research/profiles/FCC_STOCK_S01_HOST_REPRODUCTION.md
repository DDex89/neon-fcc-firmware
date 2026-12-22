# FCC Stock S01 — HOST-REPRODUCTION-61

2026-12-05. Preflight bench revision 2b0f11b3ee8d98d0a5e2c0caf981c7a6ba682816. Read HOST-LIFECYCLE-60, canonical JSON reconciliation, and both existing SCI regression runners. Local source copies from previous sessions were available; direct git ls-remote failed DNS. Independently retrieved all 35 input identities from the repository at the preflight pin and compared them to local Git blob SHA-1 values: 35/35 match. The parallel HC11 arithmetic and nominal CCD research is not included.

## Unified offline reproduction

[Runner](../tools/run_synthetic_host_regression.mjs), commit 44e90c9e1f6d19cfad48128e73e701688115d43d, Git blob 36f9d502249f2ef56c015cd01f669583a35e5526. Published readback matches locally executed source. Fixed manifest of 35 inputs, including both earlier runners. Verify every listed file before launching any child process; fixed list of seven top-level invocations covering 20 existing leaf test modules; require exit zero, expected assertion counts, and complete extended baseline. The report records child stdout SHA256. No network or dependency installation is needed once the verified checkout is available. The manifest is not automatically refreshed. Git blob checks are identity checks, not a sandbox or a claim of authenticity against a malicious manifest.

From a checkout containing this runner and the pinned inputs:
```
node tools/run_synthetic_host_regression.mjs
```

Native Node v22.16.0, two executions, both exit 0, identical JSON stdout byte for byte. SHA256 of both complete reports: cf37725956535c29b37f844bc04aff8670ee616f1a4035deca0fe946a9aa7582.

| Top-level invocation | Assertions | Stdout SHA256 |
|---|---:|---|
| Extended SCI | 311257 | 073888789380fb960167d15307418aa8701a01f192a0193833f194e87c6e3617 |
| Word Registers | 221408 | 0175dfcc35163c417f32d5e77047caf012dc2fc41bbd9114ca42375fa912c667 |
| Scope | 1194 | 681e57176f457ebf6da6e8b6386affe1685b38061992c61dac8069e3d5ae34be |
| Reset Contract | 57348 | ca3bfabe8d91e0fefc76426e2c2b0ea38aad9f45a1c61b83251e138e8c12eb42 |
| Reset Fixture | 67176 | 35e42b5a5c601bef2dee00c0404f0dfaec47397b35834498dce523dca2d4df35 |
| Host Snapshot | 552 | 95a0e962369ad4702732183f550e5cc6d1d760dcc21c79bb795ad9736e5f8c49 |
| Host Lifecycle | 432 | d33f655720e5cee4a75fc4697790fa0c1de932f9139c51f3749324ccb05e6dbf |
| Total | 659367 | |

Three separate runner controls in a disposable local copy:
- Unknown argument: exit 1, usage error, zero stdout bytes.
- Missing final standalone test: exit 1, ENOENT at manifest preflight, zero stdout bytes.
- Modified final standalone test: exit 1, Git blob mismatch, zero stdout bytes.

No changes to existing tests or models. These three launcher controls are not additional ECU coverage. All 659367 assertions are prior coverage reproduced; do not double-count either complete invocation. The selected reset snapshot audit (84 comparisons including documented nonmatches) is intentionally separate from the PASS-only regression set.

## Remaining gates
Reproducibility of this generic synthetic suite is closed at the pinned identities. Actual independent ECU/system integration, full MCU reset, physical storage durability and electrical qualification remain open. RAM/EEPROM stays PARTIAL. No new stock ROM execution or hardware tests. Further substantive firmware and bench evidence is separate; avoid repeating generic nominal matrices without a changed input or a specific reproducibility question. S01/F04 OPEN. Original ASM, firmware, FLASH/BIN, calibration, XDF, CI and hardware unchanged.
