# HC11-123 — cross-repository SPI and RESET evidence reconciliation

2026-12-06. Documentary review; bench preflight 57a28693dcf0164b2e8f8cdd453b4ec42233fefd. No new native execution, ECU communication or model changes.

## Existing evidence and scope

- [RESET-CONFORMANCE-54](FCC_STOCK_S01_RESET_CONFORMANCE.md): 84 initialization comparisons, 72 matching, 12 nonmatching in three categories; selected backing-register observations, not device reset. The earlier SCI scope test has native reproduction here.
- [RESET-CONTRACT-55](FCC_STOCK_S01_RESET_CONTRACT.md): 57348 assertions, selected fresh fixture initialization conventions. [RESET-INTEGRATION-56/57](FCC_STOCK_S01_RESET_INTEGRATION.md): 67176 assertions and explicit separation of full device reset from fixture initialization. Existing discrepancies addressed only in opt-in fixture; INIT/SPCR backing bytes do not establish operational SPI or relocation.
- [STORAGE-EVIDENCE-58](FCC_STOCK_S01_STORAGE_EVIDENCE.md), HOST-LIFECYCLE-60, HC11-101/102/119/120: host-region and restart evidence is already recorded; do not repeat or add these historical counts. Physical retention and cause-specific reset remain open.
- [FCC reset-retention audit](https://github.com/DDex89/neon-fcc-firmware/blob/aec1d40c662ff128043b8644f35c449b344e1ad3/docs/en/reset-retention-audit.md) indexes existing RESET/SCI evidence.
- [FCC wiki companion link description](https://github.com/DDex89/turbonator-wiki/blob/f0bd33444b6e159f0e78d4b7d3893692dcfbb5cd/wiki/data/pages/fcc_sci.txt) documents ordinary SPI use for the output driver and I/O companion. Companion identity and physical validation are not established by the wiki. Existing FCC Link reports (LINK-RETRY, LINK-SUPPLY, QUEUE-LINK-CADENCE) describe selected application-level observations, not a standalone universal SPI conformance suite.
- [SBEC3 128 KiB reset context](https://github.com/DDex89/neon-sbec3-firmware/blob/1bd739f091485130ae9adef127a13e4c0a265e17/docs/en/reset-128k-context.md), [Family C reset/shutdown](https://github.com/DDex89/neon-sbec3-firmware/blob/1bd739f091485130ae9adef127a13e4c0a265e17/docs/en/s01-family-c-reset-shutdown.md), [256 KiB shutdown](https://github.com/DDex89/neon-sbec3-firmware/blob/1bd739f091485130ae9adef127a13e4c0a265e17/docs/en/shutdown-256k-audit.md), and [ReCore active branch reset context](https://github.com/DDex89/recore-sbec3/blob/56492d765247b306e092fae8bd5ab956142a09ab/docs/en/reset-128k-context.md) are separate CPU16 evidence. Selected QSPI/EEPROM fixture evidence is not HC11 SPI qualification and must not be counted as such.

## Decision

SCI ordinary baseline and isolated 9-bit reference already qualified; additional integration requirement-driven. RESET selected initialization and bounded host lifecycle already qualified; BAUD reference discrepancy, actual device reset and physical retention remain open. SPI has documented ordinary FCC application relevance, but no standalone generic SPI qualification report was identified in the selected trees/register entries/reports. Absence from this targeted inventory is not proof of absence from all history.

Next: define a generic offline ordinary SPI reference contract using the appropriate published controller data sheet; separate nominal transfers, documented configuration and clock behavior from external companion-specific and physical behavior. Do not duplicate existing application evidence or infer hardware properties from CPU16 QSPI. No new model semantics accepted in this documentary pass.

G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED. Aggregate unchanged: 77 leaf paths / 513371415 recorded assertions. No core/model/firmware/calibration/CI/hardware changes.

## Search boundary

Nine project branch snapshots reviewed via complete tree metadata (including two slash-named branches recovered using previously resolved commit IDs after branch endpoint URL rejection). Selected documents and registry entries read; not exhaustive historical content search. Separate prior HC11 SCI cross-repository search reviewed all 17 available default trees.
