# HC11-CORE-QUALIFICATION-08 — full native synthetic regression

2026-12-05. **PASS** for the fixed synthetic suite. Overall architecture and integration remain OPEN. Predecessor [phase 07](HC11_CORE_QUALIFICATION_07.md).

## Execution and identity

Direct Git access failed due to DNS. Published sources were retrieved through the GitHub connector and reconstructed locally byte-for-byte, checking the exact Git blob hashes. The original native runner was executed without changes using Node.js v22.16.0. All 25 pinned files plus the contract matched their published identities. The runner checked source identities before and after execution and validated every child process and report.

- Core: `ab66b128d0b6ef3e836623676fa70b05c731e812`
- Contract: `29d6a4d4364fff75dedef1f248ae9cebba10c58f`
- Runner: `f9f14d6de7b0a7962752d785984ff21f76483a47`
- Elapsed 14.910 s; user 18.430 s; system 1.306 s; exit 0.
- Native contract self-test: 25/25 assertions PASS.

## Native suite results

| Suite | Cases | Checks | Failures |
|---|---:|---:|---:|
| probe_hc11_synthetic_indexed_memory | 61260 | 428820 | 0 |
| probe_hc11_synthetic_indexed_context | 125952 | 498688 | 0 |
| probe_hc11_synthetic_nested_index | 534368 | 1126816 | 0 |
| probe_hc11_ccr_context_fixture | 10240 | 28672 | 0 |
| verify_hc11_core_regular | 98360 | 491632 | 0 |
| verify_hc11_daa_swi | 20768 | 84608 | 0 |
| verify_hc11_low_power | 4612 | 48964 | 0 |
| verify_hc11_opcode_inventory | 1020 | 3060 | 0 |
| verify_hc11_byte_alu_matrix | 6635520 | 39813120 | 0 |
| verify_hc11_word_matrix | 6302376 | 31511880 | 0 |
| verify_hc11_unary_matrix | 4128768 | 20119552 | 0 |
| verify_hc11_inherent_matrix | 2359296 | 7077888 | 0 |
| verify_hc11_bit_branch_matrix | 7340032 | 25165824 | 0 |
| verify_hc11_cpu_only | 3 | 9 | 0 |
| verify_hc11_stack_control_matrix | 582912 | 1883648 | 0 |
| verify_hc11_irq_reset_boundary | 22144 | 145923 | 0 |
| verify_hc11_timed_helpers | 1793 | 6403 | 0 |
| verify_hc11_boundary_arbitration | 8388608 | 8388613 | 0 |
| verify_hc11_boundary_service | 26112 | 98688 | 0 |
| verify_hc11_logical_bus_order | 1876 | 9212 | 0 |
| verify_hc11_frame_order | 4355 | 20483 | 0 |
| verify_hc11_decode_contract | 1024 | 1040 | 0 |
| **Total (22 suites)** | **36651399** | **136953543** | **0** |

Raw [native runner output](HC11_CORE_QUALIFICATION_08_NATIVE_RUN.json) published byte-identically (5099 bytes, Git blob `2d7acd3c26744e2cdc85fa2e2fc823bccbc9b359`, SHA-256 `f8f7b70924ebd84b3cefa7af325b08822b1b91617960b28ae264855ca8181652`). These counts are a repeat of previously qualified synthetic cases, not additional independent coverage.

## Remaining gates

- Regression covers synthetic CPU and boundary arbitration only. No claim of native peripheral or ECU integration qualification.
- Illegal opcode trap timing, special TEST, late arbitration and physical per-cycle bus timing remain open.
- No new independent test cases; native results are replay of phase-06 suite on unchanged source.
- No changes to emulator code, firmware, ASM, FLASH, calibration, XDF, CI or hardware.

RAM-OWNERSHIP-49 remains paused at 30/42; 37 potential ROM bytes unqualified. [Machine-readable record](HC11_CORE_QUALIFICATION_08.json).
