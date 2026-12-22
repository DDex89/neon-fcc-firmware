# HC11-BRANCH-64 / HC11-CCR-65 — generic instruction conformance

2026-12-05. Owner decision: physical qualification deferred in TODO.md (commit b07cd3d8a9a4aec0d6790a9220050c1487d804d1), return to software gaps. Existing canonical core tools/verify_fcc_binary_isr.mjs blob 5999dce85a74501bb8c99e82fd85ebedbcf558df retrieved from GitHub; local copy independently matched. Parallel generic indexed/nested context evidence remains separate. No ECU ROM, external device or real firmware execution in this pass.

Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), Table 4-2, printed pp.72–73,77 (page images reviewed).

## HC11-BRANCH-64

[Test](../tools/test_hc11_relative_conditions.mjs), commit 19c943135a75f6863072fdb50fc5fcd5880462b5, blob f25404c2f8c42c55b2f351639e447e2b5eb2a7ee, exact published/local match. Independent truth masks for 16 relative branch opcodes, 256 complete CCR states and 5 signed displacements (-128,-1,0,1,127), bounded synthetic single-instruction fixtures. Native Node v22.16.0: 20480 cases, 81920/81920 checks (target, CCR, other registers, instruction count/cycles), exit 0. JSON stdout SHA256 cd1225cc062ee52ff5fa51898a59c9fcd61877621eab426f992c4c79ddb27318. Selected fixed program address; no full address-space or all-offset coverage claim.

## HC11-CCR-65

Two concrete implementation gaps independently reproduced on the pinned baseline: CLV (0A) and SEV (0B) both have documented two-cycle entries but throw unsupported opcode during generic instruction execution.

[Staged minimal patch](../tools/patches/hc11_clv_sev.patch), commit cd98783235150c721dc0a6dc19f2de448ae85b4b, blob 07a97888811b38fc6b66b4224510c2cfe2d31ac5; [test](../tools/test_hc11_overflow_flag.mjs), commit 14010100ad9c070f392eed22ebf0bc1cb9ad358c, blob 576cc2ac022426b3923fb33bef69fa5d6af2b281. Exact published/local hashes match. Candidate core blob 7cb5d81a0845355a41954442887b3bd02a7fcd14 built from the unchanged pinned core by one-line patch in a disposable local directory. Candidate native Node v22.16.0: 512 cases, 1536/1536 checks; V cleared/set as required, other CCR/register bits unchanged, PC +1, two E-cycles. JSON stdout SHA256 8d9feebe89b7bed9e0c65ae67810aea3861062c450d5e3cefd946e1fa82e0a4b. Relative-condition test also rerun on candidate, identical stdout.

Four previously qualified generic integration tests rerun directly against the candidate, with 13 input identities checked (including candidate core; all other relevant inputs match existing pins):
- test_fcc_sci_clock_bridge: 19224 checks PASS.
- test_fcc_sci_control_bridge: 19260 checks PASS.
- test_fcc_sci_composed_cpu: 19716 checks PASS.
- test_fcc_sci_host_restart: 53184 checks PASS.

Total 111384 repeated integration checks. Do not count as new coverage. Baseline branch test 81920 and candidate CLV/SEV test 1536 = 83456 new generic assertions. Full pinned suite was not run against the modified core; its manifest correctly requires the old core identity. Patch staged but NOT applied to the shared core; the standalone overflow-flag test is a candidate test and is expected to fail on unmodified baseline. Integration requires coordinated version/manifest update and full regression; preserve prior evidence and parallel work. No stock execution or firmware qualification claimed. F01/F02/F03/F04 remain open. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
