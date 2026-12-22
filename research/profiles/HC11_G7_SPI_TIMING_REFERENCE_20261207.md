# HC11-G7-SPI-TIMING-REFERENCE-20261207 — isolated ideal clock reference

2026-12-07. Follows HC11-G7-SPI-BYTE-REFERENCE-20261207; the byte matrix is not repeated. Primary reference: [M68HC11E Family Data Sheet Rev.5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), printed pp.120–121 and 124 (section 8.4, figure 8-2, table 8-1), page images inspected. Four polarity/phase combinations and four master clock divisors are documented. This standalone test models ideal uniform clock edges relative to an explicit abstract start, not write-to-clock latency, actual flag timing, device-specific setup/hold or ECU MMIO.

Test: `tools/test_generic_spi_timing_20261207.mjs`. Linux Node v22.16.0, Git 2.47.3. Syntax check passed, two native runs exit zero, stdout cmp exit zero. Both outputs:
```json
{"configurations":64,"histories":320,"checks":1600}
```
Git test blob 55412caaa8317ad7d211d6feca3adf9cde8f24ad; stdout SHA-256 fae90d0eca13dc31d519ddae2996e8e28de7ec6078fda0e2dc69ffac988c2d47.

Four modes, four divisors, four absolute origins, five time partitions (single interval, single-cycle steps, uneven split, zero-duration step and overshoot). Each history compares all 16 timestamp/level/sample-role tuples with the closed-form oracle, eight sample edges, total edge count, final idle level and ideal frame endpoint. 1600 grouped assertions recorded once; repeat excluded. Absolute origin 65535 is not a hardware timer rollover test.

Standalone clock-reference PASS only. Existing emulator/controller not exercised; no new integrated coverage. Prior aggregate 79 leaf paths / 513372177 assertions unchanged; prior separate byte reference 524288 grouped checks unchanged. Actual controller timing and integration requirement remain OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No firmware, existing models, calibration, XDF, CI or hardware changes.
