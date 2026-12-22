# HC11 isolated indexed memory regression — 2026-12-05
Supporting evidence for FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-49, not an ECU ROM owner qualification.
Core tools/verify_fcc_binary_isr.mjs blob 5999dce85a74501bb8c99e82fd85ebedbcf558df. The unchanged instruction model function bodies were loaded into the session JavaScript runtime and executed on synthetic chunks. A standalone equivalent runner is preserved in [76600cc](https://github.com/DDex89/ECU-Test-Bench/commit/76600cc49a4e6ca9e6bb09e251ba019634157c0b); standalone CLI not run. No actual ECU ROM, IRQ, external I/O, real actuator behavior or physical processor was tested.
## Matrix and results
Four instruction kinds (LDAA/STAA/LDD/STD), X/Y, all 256 unsigned offsets, six synthetic base values (including page and address wrap boundaries), five data patterns. 61,440 candidate combinations; 180 excluded due to overlap with synthetic protected ranges or neighbor canaries; 61,260 completed. Seven assertions per completed case: data-access trace and width, unchanged unrelated registers and expected PC/SP, CCR with one incoming pattern, neighbor canaries, data memory, accumulators, modeled instruction cycles. 428,820 assertions, zero mismatches.
| Instruction | X | Y |
|---|---:|---:|
| LDAA | 7660 | 7660 |
| STAA | 7660 | 7660 |
| LDD | 7655 | 7655 |
| STD | 7655 | 7655 |
Memory access trace uses passive synthetic callbacks, not external bus observation. Cycle expectations are model-level; no physical timing proof. CCR coverage is not exhaustive. Not all HC11 instructions, all addresses, memory maps or IRQ tested.
## Status
No new ownership-row qualification: 30/42 remains; original residual row identities not recovered from prior reports. No new ECU defect or allocation. No working firmware, ASM, FLASH, calibration, XDF, emulator, EEPROM or CI configuration changes. Prior Stock-first status unchanged.
