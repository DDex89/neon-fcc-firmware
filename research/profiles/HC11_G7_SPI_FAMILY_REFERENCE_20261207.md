# HC11-G7-SPI-FAMILY-REFERENCE-20261207 — ordinary HC11E reset and serviced-byte reference

2026-12-07. Primary reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), printed pp.83–85, 113, 123–125; original page images inspected in this pass. Family-level reference only, not identification of FCC silicon. Reuse [device contract](HC11_G7_SPI_DEVICE_CONTRACT_20261207.md), [RESET-CONTRACT-55](FCC_STOCK_S01_RESET_CONTRACT.md), [G6/G7 reconciliation](HC11_G6_G7_RECONCILIATION_117.md) and [independent replay](HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md).

## New isolated reference

[Module](../tools/hc11e_spi_nominal_reference.mjs), publication 04fc1f6ca47f909de399f104bda293f74e8a9bd1, blob a0d20a55a3a367331e0302257f0ba0bfb0fee98b; [test](../tools/test_hc11e_spi_nominal_reference.mjs), publication 1d2f8c865f24642a075315981fc0e2c254660ef4, blob 6cd30134dfb5ccc18d41d4f94240ae94752abd3e. Both published blobs match locally executed source before/after. Reset reference represents fixed, retained and unknown fields separately; no guessed SPDR byte. Ordinary explicitly supplied completed-byte event, status observation, normal data read and completed receive retention. Fresh reference constructor is not a device restart; the resetState method returns a declarative initial-state descriptor, not a transition. No device address mapping, clock-driven SPIF timing, interrupts, external I/O, error or fault behavior. Generic SPI model unchanged.

Linux x86_64 Node v22.16.0, Git 2.47.3. Two source syntax checks PASS. Two native runs exit 0, stderr zero bytes, identical stdout SHA-256 7eaa78b65ddbca2327fab8095340b4d9ee6beb7a2260e18559bbed0341da21f6.

`{"cases":5,"frames":20,"checks":105}`

Five initial reference configurations (four explicitly known divider selections and one unknown), four successive normally serviced reference bytes each. Count 105 grouped reference assertions once, 210 executed across both runs. Separate family-reference scope, not new integrated functional coverage; prior SPCR backing-byte evidence not recounted as a new MCU reset test.

## G6/G7 remaining acceptance

| Requirement | Disposition |
|---|---|
| SPI family reset field and ordinary completion reference | NATIVE PASS, isolated |
| Generic SPI composition and selected nominal integrated regression | CLOSED scoped; reuse independent replay |
| Actual device reset transition and physical retention | OPEN |
| BAUD reset discrepancy | Two documented alternatives retained; pp.84 and 113 differ |
| Operational SPI register integration and device-specific completion timing | OPEN |
| Exact FCC part applicability | OPEN |
| G8 stock functions | OPEN, existing owners retained |
| G9 physical qualification | DEFERRED |

Current supplied archive HC11_G7_NOMINAL_9efa96c.zip independently rechecked: CRC PASS, embedded commit 9efa96cc831abdc801e3241995a40d253ae90bcb, 21 source files/97214 bytes, 21/21 syntax and exact source identities before/after; twelve underlying native nominal test invocations PASS, zero stderr, all six output digests match prior HC11-151 report. 13367824 repeated assertions, zero incremental integrated coverage. G6/G7 PARTIAL. Existing core, peripheral models, firmware, calibration, XDF, CI and hardware unchanged.
