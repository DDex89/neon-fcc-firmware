# FCC Stock S01 — SCI-NATIVE-48 and SCI-LONG-CLOCK-49

2026-12-05. Follow-up to [SCI-CONFORMANCE-46 / SCI-NATIVE-47](FCC_STOCK_S01_SCI_CONFORMANCE_NATIVE.md) and [SCI-LIFECYCLE-45](FCC_STOCK_S01_SCI_LIFECYCLE.md). Preflight bench commit b3e013c188eeef5bad6aee6a39ffb84093590c6b; Markdown/JSON register, F04 worklist and FCC references reconciled before work. No new firmware execution, no production changes.

## SCI-NATIVE-48 — full existing synthetic suite in native Node
Direct git access still fails DNS. Local copy of previous 14 hash-pinned peripheral inputs and original runner was available. The eight missing files were reconstructed from exact connector text at the preflight pin, then independently verified by git hash-object:
- verify_fcc_binary_isr.mjs 5999dce85a74501bb8c99e82fd85ebedbcf558df, 19890 bytes
- probe_fcc_audited_timing.mjs a30cabead19ac4fc55d1756657acc53db28f42d8, 21377 bytes
- fcc_sci_clock_bridge.mjs 79a673fd7045793453dfca70a6cf5a8f0bc709af
- fcc_sci_control_bridge.mjs 80af4f88336555e1179d964e2de3b5c0e5e20f6f
- test_fcc_sci_clock_bridge.mjs 047229c0f9410ebbdad49693180c62050b2afb23
- test_fcc_sci_control_bridge.mjs f58f85e621e29c3652834d572c4530ed46e0b875
- test_fcc_sci_composed_cpu.mjs 8a773952a5ac4f3c4b7a6e1bbd37cb6e7a3f903c
- test_fcc_sci_host_restart.mjs 4cb52f8e33e51dcde8303f97664defabc1e30e1e

Original [runner](../tools/run_fcc_sci_regression.mjs) Git blob 4b105c744a1cce644bf398ba8380ec2c761b9506, commit 829c4016d16a25b304ac28606f12295bee601ce9 unchanged. Native command node run_fcc_sci_regression.mjs in reconstructed local directory. Node v22.16.0, mode full-synthetic, 22/22 inputs hash-verified before execution; 12/12 child processes pass. Result repeated once; SHA256 of saved JSON stdout 24aa13bed4639d95a8c11700fef9aee08b69d46f289b0c056ef6797508dd06f6.

| Test | Assertions |
|---|---:|
|timed|641|
|configured|12416|
|TX|992|
|RX|1440|
|control|416|
|composed|1344|
|reset lifecycle|33280|
|conformance|1120|
|clock bridge|19224|
|control bridge|19260|
|composed CPU|19716|
|host restart|53184|
|total|163033|

Previously 51649 native and 111384 equivalent JS assertions now all confirmed native on identical pinned inputs. No new coverage from rerun. Full synthetic suite blocker is closed; repository DNS remains unavailable. No actual ROM/diagnostic protocol or hardware execution in this suite; full ECU reset, remaining peripheral modes and physical gates are separate.

## SCI-LONG-CLOCK-49 — new generic host-clock test
[Test](../tools/test_fcc_sci_long_clock.mjs), commit cdfe3576d608f9b88f438f1edc1f3ada80ebbf1d, blob 01af2a0e5c0bf9b85ad571309266ddec7685eed3 (local native-tested file hash matches published Git blob). All 32 classic BAUD values x 3 absolute E-cycle boundaries 2^31, 2^32, 2^40 = 96 cases, 8832/8832 grouped assertions, 1632 TX and 1632 RX clean data bytes. Model initialized just before each boundary and advances through ordinary clean synthetic transfers; compare complete ordered event logs, exact absolute clock, status/data, IDLE, local reset and subsequent clean transmission. No data loss or duplicate history in tested domain. This is boundary-value testing, not elapsed endurance execution for days, nor a test of CPU/timer rollover or physical bus timing. Existing composed and dependency blobs unchanged.

Standalone native Node test command: node tools/test_fcc_sci_long_clock.mjs. It is intentionally separate from the unchanged hash-pinned 12-module runner; total selected native assertions across the two tests = 171865, of which 8832 new. No stock ROM, firmware diagnostic session, serial IRQ or hardware behavior claims.

## Remaining
S01/F04 OPEN. Full native regression gate for the 12-module synthetic suite closed. Next prioritize hardware-documented remaining generic peripheral semantics and full ECU RESET evidence scope; real hardware remains a separate phase. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware modifications.
