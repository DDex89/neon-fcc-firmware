# HC11-INTEGRATION-COMPATIBILITY-52 — complete historical synthetic module set on current core

2026-12-05. Native Node v22.16.0. Owner archive ECU-Test-Bench-main.zip, isolated local source directory. 36/36 exact Git blobs checked before/after and against current repository tree. Current core `ab66b128d0b6ef3e836623676fa70b05c731e812`.

## Historical runner invocations

All three were executed unchanged on current core; each exited 1 at its historical input-pin check, before any new test result. Historical core pin 5999dce85a74501bb8c99e82fd85ebedbcf558df retained. Exact stderr and exit codes in [JSON evidence](HC11_INTEGRATION_COMPATIBILITY_52.json).

## Current core direct replay and separate pinned runner

| Module | Checks |
|---|---:|
| test_fcc_sci_timed_model | 641 |
| test_fcc_sci_configured_model | 12416 |
| test_fcc_sci_tx_control | 992 |
| test_fcc_sci_rx_control | 1440 |
| test_fcc_sci_control_model | 416 |
| test_fcc_sci_composed_model | 1344 |
| test_fcc_sci_reset_lifecycle | 33280 |
| test_fcc_sci_conformance | 1120 |
| test_fcc_sci_clock_bridge | 19224 |
| test_fcc_sci_control_bridge | 19260 |
| test_fcc_sci_composed_cpu | 19716 |
| test_fcc_sci_host_restart | 53184 |
| test_fcc_sci_long_clock | 8832 |
| test_fcc_sci_ideal_frames | 139392 |
| test_fcc_sci_word_registers | 221408 |
| test_fcc_sci_scope | 1194 |
| test_fcc_synthetic_reset_contract | 57348 |
| test_fcc_synthetic_reset_fixture | 67176 |
| test_host_snapshot_fixture | 552 |
| test_synthetic_host_lifecycle | 432 |
| Total | 659367 |

All 20 direct module invocations exit 0, empty stderr, exact historical check counts. New [current-core runner](../tools/run_hc11_current_nominal_integration.mjs) independently executed all 20 in 1.406 seconds, exit 0, empty stderr, 36 input pins verified. Published runner blob `a36ec561b3b102851a41c9919c3a428fca957473` matches native source. All 20 module stdout SHA256 values matched direct invocation. The 659367 checks are one suite total, not summed across repeated executions.

Reproduce: `node tools/run_hc11_current_nominal_integration.mjs`.

- Historical runners correctly retain the historical core pin and fail on current core; they were not changed. New runner fixes a distinct current-core input set, not a bypass of source identity checks.
- Repeated invocations are not additive coverage. No production ROM execution or physical integration claim.
- RAM-OWNERSHIP-49 remains 30/42; primary row-level evidence unavailable. No allocation admitted.
- Core, firmware, calibration, XDF, CI and hardware unchanged.
