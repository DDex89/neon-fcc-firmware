# HC11-G7-SPI-BYTE-REFERENCE-20261207 — isolated generic SPI reference

2026-12-07. HC11-123 and HC11-124 identify SPI as a documented ordinary application transport, while no standalone generic qualification was established. HC11-125/126 leave continuous ADC optional pending a specific requirement. This pass elects only a generic nominal byte-exchange oracle; it does not authorize an unconditional controller implementation or claim exact HC11 conformance.

References: [Microchip SPI mode overview](https://onlinedocs.microchip.com/oxy/GUID-632C0460-65B2-4F1E-8D1A-B760EB793F79-en-US-4/GUID-CB47F8C8-2873-4863-A147-A65E8A5A7297.html) and [NXP SPI interface overview](https://www.nxp.com/products/interfaces/ic-spi-i3c-interface-devices/spi-interface-devices%3ASPI). Ideal synchronous full-duplex MSB-first byte exchange, no ECU firmware, register map, external interface or companion-specific protocol.

Test: `tools/test_generic_spi_byte_exchange_20261207.mjs`, Git blob 41a6c39e9aad28497d3bda6556af895be4dd31d2. Linux Node v22.16.0 / Git 2.47.3, syntax check PASS, two runs exit 0, cmp exit 0, stderr 0 bytes each.

```json
{"pairs":65536,"clocks":524288,"checks":524288}
```

Each clock is one grouped assertion comparing two transmitted bits and two intermediate register values against a string-prefix/suffix oracle independent of the arithmetic shift implementation. All 65,536 ordered byte pairs; final exchange checked as the eighth state. Both stdout SHA-256 cb05919d8575ff6200bf77da2c779548c340da338e70202edcf00daf720b95a0.

Standalone reference PASS; 524288 grouped assertions recorded once, repeated run not counted. Separate from the existing emulator aggregate (79 recorded leaves / 513372177 assertions); no existing emulator model executed or modified. Actual controller configuration, clock phase/polarity timing, completion semantics, integration and physical transport remain unqualified. No stock firmware, model, calibration, XDF, CI or hardware changes. G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED.
