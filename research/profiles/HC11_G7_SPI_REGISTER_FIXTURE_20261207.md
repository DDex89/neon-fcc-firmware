# HC11-G7-SPI-REGISTER-FIXTURE-20261207 — ordinary named register interface

2026-12-07. Primary reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), printed pp.123–125, figures 8-3 to 8-5, table 8-1 and sections 8.7.1–8.7.3; page images reviewed. Reuse [automatic nominal adapter](HC11_G7_SPI_NOMINAL_ADAPTER_20261207.md) and [core callback composition](HC11_G7_SPI_ADAPTER_CORE_COMPOSITION_20261207.md).

New isolated named-register fixture for ordinary master-mode operation. Control read reports known-bit mask and value; control write maps the ordinary enable, master, phase, polarity and divider fields. A named data write takes explicit synthetic peer input, not device I/O. Normal completion may be serviced by a status observation followed by a data read or by starting the next ordinary transfer through a data write. The fixture implements the latter by acknowledging the observed event through the existing adapter before beginning the next frame. No new claim about physical completion timing. Idle restart retains the selected divider and returns an unknown receive descriptor. Unknown initial control bits are represented by a mask, not a fabricated actual byte.

## Sources and execution

| File | Exact Git blob |
|---|---|
| generic_spi_controller.mjs | b040e9329e52f7a011d71ecfdec49902e57c0493 |
| generic_spi_clock_bridge.mjs | 68c50af2d75ce75e8102614b0fde180dd163bee1 |
| hc11e_spi_nominal_reference.mjs | a0d20a55a3a367331e0302257f0ba0bfb0fee98b |
| hc11e_spi_nominal_adapter.mjs | d8a19ea31e74f3cbf774c8760e7926b623e3c256 |
| [hc11e_spi_register_fixture.mjs](../tools/hc11e_spi_register_fixture.mjs) | 218fd96582c2cfd52b3e5b1887c0e48edc5bf4c3 |
| [test_hc11e_spi_register_fixture.mjs](../tools/test_hc11e_spi_register_fixture.mjs) | a8c6262440287cef2b514f175b84484d15a6d63b |

Owner archive ZIP integrity passed; controller and clock bridge extracted, family reference and adapter reconstructed from connector text and exact Git hashes matched. New fixture and test published at ef2e5bad949be3d141ca4496830d31b1818d3c11 and 6071edb6d396f505b85f3ba1ac8fd5e11da3408c; published blobs match locally executed sources. Linux Node v22.16.0, Git 2.47.3. Syntax checks 6/6, exact Git hashes before/after 6/6, two native exits zero, empty stderr, identical stdout SHA-256 f32e3481c2833bee0f19abe524fd8e7f0c754bb74f6e9a9277b62a352bb20001.

`{"cases":32,"frames":64,"idleRestarts":32,"checks":864}`

Four modes, four divider selections, two ordinary completion service choices; two frames per scenario. Checks cover the initial descriptor, control roundtrip, pre-completion observation, normal completion and service, receive retention, and serviced idle restart. 864 grouped assertions recorded once in separate fixture scope; 1728 executed across both runs. No additive historical aggregate claim.

## Remaining acceptance

Named register roles PASS within ordinary master fixture scope. No actual CPU address binding or instruction-driven SPI register accesses, no full MCU reset transition, no slave/electrical/interrupt or error behavior qualification. Exact FCC part applicability and timing remain open. Disabled configuration is accepted by the fixture but not separately qualified by this test. G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED. Existing core, peripheral models, firmware, calibration, XDF, CI and hardware unchanged.
