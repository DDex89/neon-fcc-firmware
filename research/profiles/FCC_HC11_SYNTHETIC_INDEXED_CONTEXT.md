# HC11 isolated indexed arithmetic, memory and interrupt context — 2026-12-05
Supporting evidence for FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-49; not actual ECU ROM ownership qualification.
Unchanged model core tools/verify_fcc_binary_isr.mjs blob 5999dce85a74501bb8c99e82fd85ebedbcf558df. Runner tools/probe_hc11_synthetic_indexed_context.mjs blob 8ead94f53dae56113963ea95ec0c2d898034a67b, [commit 2b0f11b](https://github.com/DDex89/ECU-Test-Bench/commit/2b0f11b3ee8d98d0a5e2c0caf981c7a6ba682816). Retrieved the exact published function bodies and executed them in the session JS runtime. Standalone CLI not run. No actual ECU image or physical MCU/actuator tested.
## Results
| Group | Cases | Assertions | Failed |
|---|---:|---:|---:|
| ABX | 16384 | 32768 | 0 |
| ABY | 16384 | 32768 | 0 |
| IRQ X | 8192 | 24576 | 0 |
| IRQ Y | 8192 | 24576 | 0 |
| BSET X | 18432 | 92160 | 0 |
| BCLR X | 18432 | 92160 | 0 |
| BSET Y | 18432 | 92160 | 0 |
| BCLR Y | 18432 | 92160 | 0 |
| INC X | 1536 | 7680 | 0 |
| CLR X | 1536 | 7680 | 0 |
| Total | 125952 | 498688 | 0 |
ABX/ABY: all 256 B values, eight index bases, eight CCR patterns. IRQ: before/after ABX/ABY, I clear/set, 8192 accepted and 8192 masked; synthetic handler clobbers A/B/X/Y then executes RTI. Selected indexed memory tests cover all 256 initial bytes, two bases, three offsets, twelve masks for bit operations, deterministic CCR patterns and adjacent canaries. Callback trace/cycle expectations are model-level. INC/CLR Y not tested, nested IRQ and actual ECU arbitration not tested.
## Negative controls
Four independent, temporary mutations of the core in session memory, each tested against the same matrix; no saved core changes. Signed ABX: 12288 failed assertions. ABY wrong destination: 24480. BCLR replaced by set: 43368. RTI swaps X/Y: 16384. All four detected. These are intentionally injected model defects, not observed ECU defects or baseline failures; their cases are not added to positive coverage.
## Accumulated isolated model evidence
Previous matrix 61260 cases and 428820 checks plus this distinct matrix 125952 cases and 498688 checks = 187212 completed cases and 927508 checks, zero baseline mismatches. No full architecture coverage, no fresh ROM/hash or new ownership-row qualification. 30/42 stays unchanged. Residual row identities and 37-byte potential ROM resource remain open. No new allocation, firmware/ASM/FLASH/calibration/XDF/emulator/EEPROM/CI/hardware changes. Stock-first unchanged.
