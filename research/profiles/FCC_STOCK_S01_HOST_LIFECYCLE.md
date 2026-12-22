# FCC Stock S01 — HOST-LIFECYCLE-60

2026-12-05. Preflight bench pin 09d1712b0f4829495574d6b32c27425c9f6b7a19. Reviewed HOST-SNAPSHOT-59, RESET-INTEGRATION-56, the storage evidence report and F04 worklist. Parallel MAIN-42 and recovered RAM ownership records remain separate. Local copies of ten existing files were verified against repository Git blob identities at the pin before native execution.

## Host-only integration
[Module](../tools/synthetic_host_lifecycle.mjs), commit 308b4a9b06c4ec266b29d09740d7ccd68e8a1076, blob 408d49c1c95f52e907f8e7c8d46bbd573a7779b3. [Test](../tools/test_synthetic_host_lifecycle.mjs), commit 8acaa899af0a781b11b333e0ad00c49db949b1f7, blob 9a9033d00140b998925947a4bf0af03712a8012f. Both published blobs match locally executed files.

Composition of the existing bounded NOP fixture and separate host snapshot fixture. Restart creates an independent child epoch; parent and siblings remain independently usable. Absolute time is branch-local, computed from the previous host offset and local clock, not a global clock across branches. The selected BAUD convention, CCR seed, and previous synthetic SPI divider are passed explicitly. Host scratch/session/durable byte arrays remain separate from CPU memory; the durable label does not imply disk or EEPROM persistence. No existing CPU, peripheral, host snapshot, or reset fixture code changed.

Native Node v22.16.0: 16 cases (four timer configurations x two session policies x two BAUD policies), 432/432 new assertions, exit0. Covers three successive epochs, independent equal sibling snapshots, local and absolute clocks, explicit state-copy policies, rejection of invalid restart arguments without mutation, bounded step exhaustion, continued independent parent execution. SHA256 of JSON stdout d33f655720e5cee4a75fc4697790fa0c1de932f9139c51f3749324ccb05e6dbf. Previous host snapshot standalone test reproduced 552/552 assertions (50 cases), exit0; no new coverage counted for that repeat. Total this pass 984 assertions (432 new,552 repeated). Prior 658935 selected native assertions are historical, not all rerun. Cumulative count 659367, not a measure of hardware or firmware coverage.

Commands from checkout:
```
node tools/test_host_snapshot_fixture.mjs
node tools/test_synthetic_host_lifecycle.mjs
```

## Verified existing inputs
- fcc_synthetic_reset_fixture.mjs ad198c253093fac82b15a79f4a77a4a819d17386
- verify_fcc_binary_isr.mjs 5999dce85a74501bb8c99e82fd85ebedbcf558df
- probe_fcc_audited_timing.mjs a30cabead19ac4fc55d1756657acc53db28f42d8
- fcc_sci_control_bridge.mjs 80af4f88336555e1179d964e2de3b5c0e5e20f6f
- fcc_sci_composed_model.mjs 9d215e1e6b6c121282e8c79755379eb9d880a97f
- fcc_sci_timed_model.mjs 2a86046bf607bb2b348b8bd9437e3a7e19cf861c
- fcc_sci_tx_control.mjs 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e
- fcc_sci_rx_control.mjs 956ea1b8f6529479dcd665aada957b04b35f6449
- host_snapshot_fixture.mjs dfcf1a1de3306bde85a0338381dcfc67544f137e
- test_host_snapshot_fixture.mjs f28e1896d3b8ca3d1e80e14b71cd2e925084441d

## Remaining
Host fixture integration complete within the selected synthetic subset. No actual stock ROM execution, CPU memory mapping, persistent storage durability, physical RESET or electrical testing. RAM/EEPROM evidence remains PARTIAL; S01/F04 OPEN. Further useful evidence requires independent system/bench qualification, rather than more redundant nominal host matrices. No original ASM/firmware/FLASH/BIN/calibration/XDF/CI/hardware changes.
