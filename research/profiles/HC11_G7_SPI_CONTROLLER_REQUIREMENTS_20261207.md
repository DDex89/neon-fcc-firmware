# HC11-G7-SPI-CONTROLLER-REQUIREMENTS-20261207 — nominal controller acceptance boundary

2026-12-07. Primary reference: [M68HC11E Family Data Sheet Rev.5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), printed pages 120, 121, 123–125, original page images reviewed. Family reference only, not identification of FCC silicon.

The three standalone SPI references (byte, timing, frame lifecycle) remain separate from integrated emulator coverage. The frame fixture deliberately uses one ideal endpoint; it does not establish actual controller status timing or slave selection lifetime. Do not repeat exhaustive byte matrices.

| Requirement | Nominal acceptance boundary |
|---|---|
| R1 configuration | Explicit enabled state, role, phase, polarity and clock selection; reuse existing nominal reference conventions. |
| R2 data | Distinguish transmit shift state from completed receive buffer. |
| R3 completion | Distinguish ideal frame endpoint, controller completion indication, and external selection lifetime. |
| R4 successive frames | Ordinary serviced transfers preserve byte order and independent frame identity. |
| R5 reset | Separate documented initialized fields from retained or unspecified fields; no fabricated deterministic reset data. |
| R6 integration | One consistent time coordinate, explicit observable state, no implicit external device response or physical equivalence. |

The reference also describes separate interrupt-enable and peripheral-enable controls; the SPIE prose on p.123 appears to contain a SPE/SPIE editorial inconsistency, resolved for documentation purposes by the bit labels and p.124 description. Device-specific interrupt timing, error behavior, actual companion transport, electrical timing and full ECU qualification are outside this nominal acceptance pass. No implementation or external device access.

Independent reproduction in current Linux environment: Node v22.16.0 / Git 2.47.3. Reconstructed the published standalone frame test from connector text in a temporary directory. Git blob verified cc8f1734f3c0320ec19ddb1a5b9f7242b45af433; syntax check succeeded; one native run exited 0 with empty stderr. stdout {"cases":48,"frames":144,"checks":720}; SHA-256 b0a771dc6ea00577b66cc70e5a122c26b0a27f85c42209338406c083637312cb matches the registered report. 720 repeated checks, zero new functional assertions. Temporary files removed.

Disposition: nominal family requirements documented; controller implementation and integration OPEN. Main recorded HC11 aggregate remains 79 leaves / 513372177 assertions; separate SPI reference subtotal 526608. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No changes to existing code, firmware, calibration, XDF, CI or hardware.
