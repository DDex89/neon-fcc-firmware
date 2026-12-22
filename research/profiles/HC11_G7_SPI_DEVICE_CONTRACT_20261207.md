# HC11-G7-SPI-DEVICE-CONTRACT — residual qualification boundary

2026-12-07. Missing-only reconciliation after [nominal core integration](HC11_G7_SPI_CORE_INTEGRATION_20261207.md). Preserve the existing manufacturer-family requirements reviewed in [controller requirements](HC11_G7_SPI_CONTROLLER_REQUIREMENTS_20261207.md), [SPI/reset inventory](HC11_SPI_RESET_SCOPE_123.md), [generic component](HC11_G7_SPI_NOMINAL_COMPONENT_20261207.md), and [clock bridge](HC11_G7_SPI_CLOCK_BRIDGE_20261207.md). No new manufacturer-source claim or exact FCC silicon identification.

| Requirement | Existing disposition | Residual |
|---|---|---|
| R1 configuration | Generic master enable, polarity/phase, divisor scoped PASS | Device register semantics and supported roles |
| R2 data | Generic shift/completed-receive distinction scoped PASS | Exact device buffer/register semantics |
| R3 completion | Ideal frame and explicit host acknowledgement scoped PASS | Device-specific completion indication and timing, physical selection |
| R4 successive frames | Ordinary generic frames and shared-clock integration scoped PASS | Application-specific transport qualification |
| R5 reset | Abstract idle reset scoped PASS | Identified-device reset/retention reference; no inferred values |
| R6 time and integration | Ordinary CPU/Timer/ADC/SCI/SPI shared-clock PASS | Separate generic interface continuity test and broader replay |

Family-level nominal contract remains distinct from actual FCC silicon conformance. Do not treat previous selected reset backing bytes as operational peripheral semantics or CPU16 QSPI as HC11 SPI. Optional functionality requires an identified ordinary-use requirement and independent reference; physical transport belongs to G9.

## Generic clock interface contract candidate

Published [test](../tools/test_generic_spi_clock_contract_20261207.mjs), commit 9343b43dde167eb1c2d8e4af3e36cff0935f8127, blob 12a2f77aab5c78e9b3aa4e3e73a9856d0c4beaa5, read back from publication. Uses the unchanged generic controller and clock adapter. Directed synthetic scalar interface validation: 2 origins, 4 SPI modes, 4 divisors, 6 rejected coordinate pairs per configuration; check unchanged observable model state, zero-duration identity and successful nominal frame completion after rejection. Predicted 32 cases, 192 rejections, 32 frames, 640 assertions per run. These are predictions, not executed counts.

Run `node --check tools/test_generic_spi_clock_contract_20261207.mjs` and `node tools/test_generic_spi_clock_contract_20261207.mjs` twice. Reuse existing generic component and bridge tests for regression. Existing pinned nominal replay runners HC11-115/118/120 remain available; independent reproduction is a separate provenance gate (HC11-127/151).

Status: clock-contract candidate PREPARED / EXECUTION_PENDING; device-specific contract OPEN, G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No native execution, no new executed assertions, no new researchDelta. Existing firmware, models, core, calibration, XDF, CI configuration and hardware unchanged.

## Owner WSL execution — 2026-12-07

Owner console transcript: Node v22.22.1, HEAD 9efa96cc831abdc801e3241995a40d253ae90bcb. Syntax check and all four chained commands succeeded (ALL_TESTS_PASS). Both new test runs printed `{"cases":32,"rejected":192,"frames":32,"checks":640}`. Existing component printed `{"cases":48,"frames":144,"checks":1296}` and existing clock bridge printed `{"cases":96,"frames":192,"callbacks":7744,"checks":8960}`. Total 11536 executed assertions; count 640 once as incremental generic clock-contract evidence, excluding repeat and historical regression. Five remote file identities at reported HEAD match published blobs; local working-tree hashes and separately captured stderr not supplied. No independent execution claimed.

Generic scalar clock interface contract CLOSED within tested scope. Existing generic SPI component and bridge regression PASS. Device-specific register semantics, completion timing and reset remain OPEN; broader pinned replay and physical qualification separate. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No existing core, model, firmware, calibration, XDF, CI or hardware changes.


## Family reference residual reconciliation — 2026-12-07

Manufacturer primary reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), printed pp.123–125, figures 8-3 through 8-5 and sections 8.7.1–8.7.3; original page images inspected again for the residual register/reset scope. [FCC architecture documentation](https://github.com/DDex89/neon-fcc-firmware/blob/main/docs/en/architecture.md), blob aefeb73011c6c0f05ed7d06c2e31227b33c46c14, supports A/E-family register layout, not an exact part marking. Targeted part-identification search did not establish a specific device; this is not proof of absence from all sources.

| Family reference observation | Existing model disposition |
|---|---|
| Separate control, status and data roles | Generic configuration and completion state; not a register implementation |
| Ordinary transfer completion indication | Ideal software completion already verified; device timing not established |
| Receive and transmit buffering differ | Generic completed receive separation; exact device buffering unqualified |
| SPCR reset: defined upper six bits and retained divider selection | Already covered as backing-byte convention by RESET-CONTRACT-55; no new count |
| SPSR reset: all bits zero | Family reference documented; operational reset not implemented |
| SPDR reset: undefined value | Do not assume a fixed byte or conflate unknown data with empty host state |

RESET-CONTRACT-55 blob 0793432598709e7e5155d5fc46ce60f3695fd122 and RESET-INTEGRATION-56/57 report blob c2e9bcb3d3f8956393945f7dbdfe3bc8901f13e5 corroborate the prior limited initialization fixture, not operational SPI. Reuse all prior nominal SPI and reset evidence. Family-level reference inventory for the ordinary scope is documented; exact part applicability, operational register/reset qualification and physical timing remain OPEN. No new tests executed or counters incremented, no duplicate researchDelta. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Existing core, model, firmware, calibration, XDF, CI and hardware unchanged.


## Independent Linux standalone SPI replay — 2026-12-07

Reconstructed five standalone generic SPI files from GitHub connector text at 9efa96cc831abdc801e3241995a40d253ae90bcb in an isolated temporary Linux directory. Native Node v22.16.0, Git 2.47.3, Linux x86_64. Git hash-object identities 5/5 before and after execution, syntax checks 5/5. All six native invocations exit 0, zero stderr bytes, two stdout files per test byte-identical. Temporary directory removed.

| File | Exact Git blob |
|---|---|
| generic_spi_controller.mjs | b040e9329e52f7a011d71ecfdec49902e57c0493 |
| generic_spi_clock_bridge.mjs | 68c50af2d75ce75e8102614b0fde180dd163bee1 |
| test_generic_spi_controller.mjs | d13ffd53acbe77d5ee69939f6aad741a3260bb8a |
| test_generic_spi_clock_bridge.mjs | a1868c7dd732d231766fb37c5bab9615994fc540 |
| test_generic_spi_clock_contract_20261207.mjs | 12a2f77aab5c78e9b3aa4e3e73a9856d0c4beaa5 |

| Test | Checks per round | stdout SHA-256 (both rounds) |
|---|---:|---|
| Controller | 1296 | 73190ce0236ac46e4afcf69cfa1078daa1705bb78f727ff83d3c0919cf2ee496 |
| Clock bridge | 8960 | ab5a83d2cac01968da5368be931554fe93db34ea84f636a727668474726092c2 |
| Clock contract | 640 | 4b9350380956b9e149d28416aab0ef0332bd02d2fccf5d268f47c03f80b42ade |

All three output counter objects match the owner WSL results. Controller and bridge digests also match their originally registered Linux reports. Independent standalone SPI reproduction PASS, 10896 checks per round / 21792 repeated checks total, zero new functional assertions. This does not reproduce CPU/Timer/ADC/SCI/SPI integration or HC11-115/118/120. Direct GitHub DNS resolution remains unavailable in this execution environment; no full checkout found in mounted data. Device-specific behavior and broader independent replay remain OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No new researchDelta, no existing model, firmware, calibration, XDF, CI or hardware changes.
