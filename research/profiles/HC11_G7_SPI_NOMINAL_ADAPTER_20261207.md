# HC11-G7-SPI-NOMINAL-ADAPTER-20261207 — automatic nominal reference composition

2026-12-07. Reuse [family reference](HC11_G7_SPI_FAMILY_REFERENCE_20261207.md) and [manual composition fixture](HC11_G7_SPI_FAMILY_COMPOSITION_20261207.md). New opt-in offline adapter owns both existing model instances and forwards an ordinary completion event after the generic host clock callback. The fixture retains the latest configured divider selector at a serviced idle restart. Generic time and sequence continue. No MCU register address mapping, external I/O, physical completion timing, full-device reset or new silicon claims. The explicit nominal service contract is not hardware behavior outside the selected scope.

## Exact sources and native results

| File | Git blob |
|---|---|
| generic_spi_controller.mjs | b040e9329e52f7a011d71ecfdec49902e57c0493 |
| generic_spi_clock_bridge.mjs | 68c50af2d75ce75e8102614b0fde180dd163bee1 |
| hc11e_spi_nominal_reference.mjs | a0d20a55a3a367331e0302257f0ba0bfb0fee98b |
| [hc11e_spi_nominal_adapter.mjs](../tools/hc11e_spi_nominal_adapter.mjs) | d8a19ea31e74f3cbf774c8760e7926b623e3c256 |
| [test_hc11e_spi_nominal_adapter.mjs](../tools/test_hc11e_spi_nominal_adapter.mjs) | ce81b1971e8b733d7a534ccceca80a26f149134e |

Controller and bridge recovered from owner archive; family reference reconstructed from connector source, all three hashes matched. Adapter and test published at 536e0c606589f0c772d778696ef6f00a2c550d0b and 11968717ff257ed2efb4d9f6d7f084257dec9bc0; readback matches executed blobs. Native Linux Node v22.16.0 / Git 2.47.3, syntax 5/5, exact source hashes before/after 5/5; both runs exit zero, empty stderr, byte-identical stdout SHA-256 61b86d90c9c154e43ae3ae4a5e204a10fb94b1254792bec08bfc93666d29aca5.

`{"cases":96,"frames":384,"idleRestarts":192,"checks":8896}`

Four modes, four initial divider selectors, two origins and three callback partitions, two epochs with two normally serviced frames each. Second epoch changes divider selection; the restart descriptor follows the latest successful configuration. Verify automatic event forwarding, normal service, completed byte retention, zero-cycle callback identity, nominal time and sequence continuation, idle restart and unknown initial receive. The adapter is an abstract fixture, not an integrated MCU register implementation; no independent hardware timing or active reset behavior established. Scope limited to tested ordinary flows. No existing dependencies edited.

8896 grouped adapter checks counted once in separate adapter scope; 17792 executed across both runs. No increase to previous integrated CPU coverage. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No existing core, model, firmware, calibration, XDF, CI or hardware changes.
