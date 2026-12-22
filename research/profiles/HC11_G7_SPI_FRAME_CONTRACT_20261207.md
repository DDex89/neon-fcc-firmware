# HC11-G7-SPI-FRAME-CONTRACT-20261207 — standalone nominal frame lifecycle

2026-12-07. Composes the abstract byte exchange and clock conventions from [byte reference](HC11_G7_SPI_BYTE_REFERENCE_20261207.md) and [clock reference](HC11_G7_SPI_TIMING_REFERENCE_20261207.md). Their exact current Git blobs are 41a6c39e9aad28497d3bda6556af895be4dd31d2 and 55412caaa8317ad7d211d6feca3adf9cde8f24ad. Principles reused, not imported modules; prior matrices not rerun.

Test: `tools/test_generic_spi_frame_contract_20261207.mjs`, Git blob cc8f1734f3c0320ec19ddb1a5b9f7242b45af433. Native Linux Node v22.16.0: syntax check exit 0, two invocations exit 0, cmp exit 0, stderr 0 bytes each.

```json
{"cases":48,"frames":144,"checks":720}
```
Both stdout SHA-256 b0a771dc6ea00577b66cc70e5a122c26b0a27f85c42209338406c083637312cb.

Four polarity/phase combinations, four divisors, three time partitions; three selected ordered byte pairs per case with explicit idle gaps of 0/3/7 abstract E cycles. Five grouped state comparisons per frame: idle before start, start, one cycle before ideal endpoint, completion, zero-time repeat. The model publishes the result at the end of the 16-edge ideal frame by explicit fixture convention; no assertion about actual SPIF timing. No active configuration changes, device I/O, ECU protocol, controller register mapping, interrupt behavior or physical timing tested. No production integration.

720 new reference-only checks, repeat excluded. Separate SPI reference subtotal 526608; main recorded HC11 aggregate remains 79 leaves / 513372177 assertions. G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED. No existing emulator, firmware, calibration, XDF, CI or hardware changes.
