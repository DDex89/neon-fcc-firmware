# HC11-G7-SPI-ADAPTER-CORE-COMPOSITION-20261207

2026-12-07. Directed ordinary offline composition, reusing [nominal core integration](HC11_G7_SPI_CORE_INTEGRATION_20261207.md), [automatic adapter](HC11_G7_SPI_NOMINAL_ADAPTER_20261207.md), and [G6/G7 acceptance](HC11_G6_G7_RECONCILIATION_117.md). The previous generic integration used the generic controller/bridge; it did not execute the new automatic family-reference adapter. This is the specific gap under test.

## Source and execution

New [test](../tools/test_hc11_nominal_cpu_spi_adapter_20261207.mjs) published at bc410154581224a4394beec024b13054ee6e8427; Git blob 4e2aa07e86c849b30e981eebf3f11b8b5cadc188 matches the locally executed file. The owner-supplied nominal archive at 9efa96cc831abdc801e3241995a40d253ae90bcb provided existing CPU/Timer/SCI and generic SPI files. Family reference and adapter reconstructed from connector text and exact hashes checked. No existing source edited.

| Dependency | Git blob |
|---|---|
| verify_fcc_binary_isr.mjs | ab66b128d0b6ef3e836623676fa70b05c731e812 |
| probe_fcc_audited_timing.mjs | a30cabead19ac4fc55d1756657acc53db28f42d8 |
| fcc_sci_composed_model.mjs | 9d215e1e6b6c121282e8c79755379eb9d880a97f |
| fcc_sci_control_bridge.mjs | 80af4f88336555e1179d964e2de3b5c0e5e20f6f |
| fcc_sci_timed_model.mjs | 2a86046bf607bb2b348b8bd9437e3a7e19cf861c |
| fcc_sci_tx_control.mjs | 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e |
| fcc_sci_rx_control.mjs | 956ea1b8f6529479dcd665aada957b04b35f6449 |
| generic_spi_controller.mjs | b040e9329e52f7a011d71ecfdec49902e57c0493 |
| generic_spi_clock_bridge.mjs | 68c50af2d75ce75e8102614b0fde180dd163bee1 |
| hc11e_spi_nominal_reference.mjs | a0d20a55a3a367331e0302257f0ba0bfb0fee98b |
| hc11e_spi_nominal_adapter.mjs | d8a19ea31e74f3cbf774c8760e7926b623e3c256 |

Native Linux Node v22.16.0, Git 2.47.3. Exact Git identities 12/12 before and after, syntax checks 12/12. Two successful invocations, no stderr, byte-identical stdout SHA-256 6f56fb0d199742cc8dc27c846ad7469c0d1de69401cebe00a8199a5237d3b8ce.

`{"cases":16,"instructions":12960,"conversions":16,"spiFrames":32,"idleRestarts":16,"checks":66512,"adapterChecks":27392}`

Four SPI modes and four divisors; timer divisor, SCI baud and ADC mode are paired deterministically rather than a full Cartesian product. The existing CPU host clock callback feeds the automatic adapter; ordinary transfers are initiated and serviced explicitly by the test harness, not by CPU SPI register accesses. Verifies clock agreement, ideal completion, normal family-reference service and idle SPI restart with retained selector and unknown receive descriptor, while preserving baseline nominal CPU/Timer/ADC/SCI assertions. ADC conversions count completed modeled sequences, not individual samples. No active interrupt service, stock firmware, hardware or external device involved.

Accounting: 66512 checks per run, 133024 executed over two runs. Of each run, 39120 non-SPI checks correspond to the existing baseline and 27392 are SPI-labelled assertions in the new composition. Record the latter once as fixture-specific composition evidence, not as wholly new unique behavior or as a blanket increase to the historical aggregate; the SPI subset includes previously qualified generic clock checks. Repeat excluded. Separate replay of existing standalone adapter also confirmed its original output (8896 checks per run, two runs, 5/5 exact blobs before/after, stdout SHA-256 61b86d90c9c154e43ae3ae4a5e204a10fb94b1254792bec08bfc93666d29aca5); no increment for that replay.

## Residual gates

Nominal adapter callback composition CLOSED scoped. G6/G7 PARTIAL: actual MCU register binding, exact FCC device applicability and timing, full-device reset transition and retention remain OPEN. Optional peripheral modes remain requirement-driven. G8/F02–F04 OPEN; stock qualification has separate evidence owners. G9 DEFERRED. No existing core, model, firmware, calibration, XDF, CI or hardware changes.
