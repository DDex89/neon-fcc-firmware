# HC11-CORE-QUALIFICATION-01 — generic processor core

2026-12-05. **OPEN: 307/307 normal-mode opcode encodings executable, further semantic and integration qualification required.** No ECU ROM, physical MCU or external I/O executed. RAM-OWNERSHIP-49 remains paused at 30/42; 37 potential ROM bytes remain unqualified.

## Identity and reference

Baseline `5999dce85a74501bb8c99e82fd85ebedbcf558df`; final `32e947a61734a7db2262e43d8632e50e9c6f7427` in `tools/verify_fcc_binary_isr.mjs`. Motorola [M68HC11 E Series Technical Data](https://docs.rs-online.com/e071/0900766b8002b4cd.pdf), table 3-2 (printed 3-8–3-14), sections 5.4–5.5; [Reference Manual Appendix A DAA](https://www.manualslib.com/manual/4640476/Motorola-M68hc11.html?page=48). Original matrix reviewed from page images. Four prefix pages, 1020 tested positions; TEST special-mode and three standalone prefix bytes excluded. Baseline: 247/307 executable, 60 missing, 305/307 cycle entries. Final: 307/307 executable and matching table cycles; 713/713 reserved combinations rejected by fail-fast fixture policy. This is not hardware illegal-opcode trap conformance.

## Changes

- regular: [1028b628](https://github.com/DDex89/ECU-Test-Bench/commit/1028b6280102ae18d9e37e80dcc2daff380d040e)
- regularTests: [4a59f054](https://github.com/DDex89/ECU-Test-Bench/commit/4a59f054ed04e3e8c233c5712b0845b5e85ef011)
- daaSwi: [166d0242](https://github.com/DDex89/ECU-Test-Bench/commit/166d0242dfda1e5ced52654c30bdae8f07749fa2)
- daaSwiTests: [c5ba442d](https://github.com/DDex89/ECU-Test-Bench/commit/c5ba442d55f8ef7909b695536cd65a79c37e9ed9)
- lowPower: [5a635930](https://github.com/DDex89/ECU-Test-Bench/commit/5a6359303c3348f69bc94d088e6705ce8b65d9ab)
- lowPowerTests: [d84e7fa5](https://github.com/DDex89/ECU-Test-Bench/commit/d84e7fa50396b898cf1a70dddf4ba96935c6f87c)
- inventory: [724f9c67](https://github.com/DDex89/ECU-Test-Bench/commit/724f9c6762c36bfac5234c82d3c3210b0213276a)

56 regular encodings added; DAA and SWI implemented; WAI/STOP and XIRQ admission modeled, RTI X latch corrected. DAA V is unspecified by architecture; model clears it, oracle ignores it. WAIT entry 12 E cycles, accepted interrupt vector 2 further E cycles; STOP entry 2 cycles, S mask honored, masked XIRQ wakes STOP without a service frame. Oscillator startup delay belongs to caller. CLV/SEV overlap independent HC11-CCR-65 candidate; do not merge duplicate patch blindly.

## Final-blob rerun

| Runner | Cases | Checks | Class |
|---|---:|---:|---|
| [probe_hc11_synthetic_indexed_memory.mjs](../tools/probe_hc11_synthetic_indexed_memory.mjs) | 61260 | 428820 | repeated |
| [probe_hc11_synthetic_indexed_context.mjs](../tools/probe_hc11_synthetic_indexed_context.mjs) | 125952 | 498688 | repeated |
| [probe_hc11_synthetic_nested_index.mjs](../tools/probe_hc11_synthetic_nested_index.mjs) | 534368 | 1126816 | repeated; 3 capability probes excluded from count |
| [probe_hc11_ccr_context_fixture.mjs](../tools/probe_hc11_ccr_context_fixture.mjs) | 10240 | 28672 | existing repeated; not included in original 721580 |
| [verify_hc11_core_regular.mjs](../tools/verify_hc11_core_regular.mjs) | 98360 | 491632 | new |
| [verify_hc11_daa_swi.mjs](../tools/verify_hc11_daa_swi.mjs) | 20768 | 84608 | new |
| [verify_hc11_low_power.mjs](../tools/verify_hc11_low_power.mjs) | 4612 | 48964 | new |
| [verify_hc11_opcode_inventory.mjs](../tools/verify_hc11_opcode_inventory.mjs) | 1020 | 3060 | new; includes 713 reserved combinations |
| Total | 856580 | 2711260 | zero reported mismatches |

New matrices 124760 cases/628264 checks (includes 713 negative opcode positions). Historical 721580 cases/2054324 checks repeated, no additional independent coverage claimed. Three previously unsupported Y probes now execute; excluded from total. Baseline negative control detected missing opcode. Exact current GitHub function bodies loaded in session JavaScript; standalone CLI not run.

## Open gates

- Published function bodies executed in session JavaScript; no standalone Node CLI or repository-wide test runner execution
- Opcode smoke coverage is not full semantic conformance. New regular instruction smoke tests do not exhaust word operations, all CCR, addresses and bus transactions
- TEST special mode, hardware illegal opcode trap, reset, deferred IRQ recognition following mask changes, priority arbitration and cycle-by-cycle bus behavior not qualified
- WAIT elapsed cycles modeled in aggregate; no repeated CCR dummy read bus cycles or peripheral-specific clock gating. STOP oscillator restart delay and reset are caller-owned, not simulated
- Legacy irq/runSlice paths bypass timed tick; fixture-specific dispatch metadata still required
- Historical pinned regression manifests retain original core pin; coordinated candidate pin and full native integration regression pending
- Parallel HC11-BRANCH-64 / HC11-CCR-65 results retained independently; CLV/SEV overlap not counted as extra

No new RAM/ROM allocation. No firmware, ASM, FLASH, calibration, XDF, CI or hardware change. The normal-mode opcode milestone does not close full core qualification. Resume ownership work only after remaining software gates are reconciled.

Machine-readable record: [HC11_CORE_QUALIFICATION_01.json](HC11_CORE_QUALIFICATION_01.json).
