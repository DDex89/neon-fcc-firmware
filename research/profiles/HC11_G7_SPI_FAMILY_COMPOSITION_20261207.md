# HC11-G7-SPI-FAMILY-COMPOSITION-20261207 — nominal reference composition

2026-12-07. Reuse [family reference](HC11_G7_SPI_FAMILY_REFERENCE_20261207.md), [nominal core integration](HC11_G7_SPI_CORE_INTEGRATION_20261207.md) and [G6/G7 scope](HC11_G6_G7_RECONCILIATION_117.md). No new silicon reference claims. Existing generic controller, clock bridge and family reference unchanged.

Native test [fixture](../tools/test_hc11e_spi_nominal_composition_20261207.mjs), publication 91455d0566ef9831f05b5751d4a35b072b58ab60, exact executed Git blob 513332a1ba1aff95470b0a4ac72a53c9b15853a2 verified by publication readback. Recovered controller and bridge from owner-supplied HC11_G7_NOMINAL_9efa96c.zip; reconstructed family reference from connector source; all three dependency blobs match pinned identities:
- generic_spi_controller.mjs b040e9329e52f7a011d71ecfdec49902e57c0493
- generic_spi_clock_bridge.mjs 68c50af2d75ce75e8102614b0fde180dd163bee1
- hc11e_spi_nominal_reference.mjs a0d20a55a3a367331e0302257f0ba0bfb0fee98b

Linux Node v22.16.0, Git 2.47.3. Syntax 4/4 PASS, two native runs exit zero, stderr empty, source hashes unchanged 4/4, stdout byte-identical, SHA-256 c4850b0b11bfa7043fd24cf7cd0e2e321237d21aa91cafce211ac1a56c25786c.

`{"cases":64,"frames":256,"idleResets":128,"checks":4864}`

Four generic modes, four divider selectors, two initial clock origins, two positive interval partitions; two nominal epochs of two normally serviced transfers each. Test harness explicitly forwards the generic completion event into the family reference at the chosen ideal endpoint, checks pre-endpoint state, normal status/data observation and retained completed byte, then explicitly resets the idle generic component and reconstructs the family reference with a supplied divider selector. The latter is a fixture restart, not a modeled device reset transition or proof of hardware retention. Time and sequence continuation checked against ordinary generic host policy. No automatic register binding, physical SPIF timing, device I/O or MCU reset claim.

4864 grouped composition checks counted once in this new isolated fixture scope, 9728 executed across both runs; no addition to previous integrated CPU/Timer/ADC/SCI/SPI coverage. G6/G7 PARTIAL; generic family-reference composition NATIVE PASS scoped. Actual MCU reset, operational register integration, exact FCC part applicability, full-device and physical qualification remain open. G8 OPEN, G9 DEFERRED. No changes to existing core, peripheral models, firmware, calibration, XDF, CI or hardware.
