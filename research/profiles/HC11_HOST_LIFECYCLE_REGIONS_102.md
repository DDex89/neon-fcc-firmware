# HC11-102 — host lifecycle with heterogeneous state regions

2026-12-05. Directed offline host fixture composition under G6. No ECU ROM, device I/O, physical reset or persistence exercised. Reused HC11-101, host snapshot fixture and existing bounded synthetic NOP lifecycle; the earlier integrated test used single-byte regions, whereas HC11-101 exercised the standalone state fixture. No previous suite replay.

## Exact native evidence

[Test](../tools/test_hc11_host_lifecycle_regions_102.mjs), commit 317e64a9b5a6754abf71c9a841649c1db7ed8cdd, Git blob 94aa4760f5497d96b46b5c41d7821a2910347f2c. Extracted only the following ten modules from the supplied ECU-Test-Bench-main.zip; recomputed Git SHA-1 from archive bytes, and compared all ten with GitHub at the test publication commit. All match. Published test Git blob also matches the locally executed file.

| Dependency | Git blob |
|---|---|
| synthetic_host_lifecycle.mjs | 408d49c1c95f52e907f8e7c8d46bbd573a7779b3 |
| host_snapshot_fixture.mjs | dfcf1a1de3306bde85a0338381dcfc67544f137e |
| fcc_synthetic_reset_fixture.mjs | ad198c253093fac82b15a79f4a77a4a819d17386 |
| verify_fcc_binary_isr.mjs | ab66b128d0b6ef3e836623676fa70b05c731e812 |
| probe_fcc_audited_timing.mjs | a30cabead19ac4fc55d1756657acc53db28f42d8 |
| fcc_sci_composed_model.mjs | 9d215e1e6b6c121282e8c79755379eb9d880a97f |
| fcc_sci_control_bridge.mjs | 80af4f88336555e1179d964e2de3b5c0e5e20f6f |
| fcc_sci_timed_model.mjs | 2a86046bf607bb2b348b8bd9437e3a7e19cf861c |
| fcc_sci_tx_control.mjs | 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e |
| fcc_sci_rx_control.mjs | 956ea1b8f6529479dcd665aada957b04b35f6449 |

Node v22.16.0. Two direct invocations of node test_hc11_host_lifecycle_regions_102.mjs in the isolated directory, both exit 0, stdout identical by cmp. Output:
```
{"cases":24,"steps":264,"forks":96,"checks":1296}
```
SHA-256 of stdout: 3177cd5d94e8bc26b43991591cdbb16843d8c6784dbabe459ae3db22af1ad994.

## Scope and disposition

Three deliberately unequal region-size tuples, including zero-length regions; both initial session policies, both modeled BAUD policies, both wordBus configuration values, fixed clearWins timer order. Three successive epochs with 1, 3 and 7 ordinary NOP steps, two child instances at each transition. Independent arithmetic checks for absolute/local time, explicit storage policy, detached copies, preserved host data during ordinary steps and ancestor/sibling isolation. The configuration dimensions do not imply additional SCI transfer or word MMIO qualification.

PASS for this narrow host lifecycle contract. G6 remains PARTIAL for complete device restart and physical retention; this is not MCU RAM or EEPROM persistence. No RAM-OWNERSHIP work or allocation changes. No changes to fixture, core, peripheral models, firmware, calibration, CI or hardware. Provisional recorded evidence total 66 distinct leaf paths / 507740273 assertions including HC11-101 and this module, not a new combined invocation or unique-state count. Further expansion of this nominal fixture requires a concrete new requirement; preserve physical and stock application gates.
