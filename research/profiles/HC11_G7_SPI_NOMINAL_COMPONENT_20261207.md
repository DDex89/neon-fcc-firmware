# HC11-G7-SPI-NOMINAL-COMPONENT-20261207

2026-12-07. Implements a standalone generic offline master-mode SPI component, following [nominal controller requirements](HC11_G7_SPI_CONTROLLER_REQUIREMENTS_20261207.md). Reuses previously documented byte, timing and frame conventions; no exhaustive replay. Explicit supplied peer byte, ideal 16-edge endpoint, separate completed receive value, host acknowledgement and idle selection. Reset is an abstract policy (configuration/selection/receive/completion cleared, time and frame sequence retained); not identified silicon semantics. No ECU register mapping, IRQ, device access, actual companion protocol or hardware interaction.

Native execution in isolated Linux directory, Node v22.16.0, Git 2.47.3. Syntax checks of both modules PASS, two invocations exit 0, cmp exit 0, stderr 0 bytes each.

```json
{"cases":48,"frames":144,"checks":1296}
```

Component Git blob b040e9329e52f7a011d71ecfdec49902e57c0493; test blob d13ffd53acbe77d5ee69939f6aad741a3260bb8a; both stdout SHA-256 73190ce0236ac46e4afcf69cfa1078daa1705bb78f727ff83d3c0919cf2ee496. Run: node tools/test_generic_spi_controller.mjs.

Four modes, four divisors, three partitions, three successive frames per case. Tests compare complete observable state at idle, start, pre-endpoint, endpoint, acknowledgement and deselection; verify previous receive retention and detached state snapshots, then idle abstract reset. No mid-frame reset, disabled-state behavior, invalid-input matrix, extreme clock coordinates or controller-specific status timing qualified. Frame completion is the chosen ideal software endpoint, not an SPIF claim.

1296 grouped standalone component checks recorded once; repeat excluded. Prior reference subtotal 526608, standalone SPI subtotal 527904 (component and reference checks are separate scopes). Main HC11 aggregate unchanged at 79 leaves / 513372177 recorded assertions. No existing emulator integration or changes to existing code, firmware, calibration, XDF, CI configuration or hardware. G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED.
