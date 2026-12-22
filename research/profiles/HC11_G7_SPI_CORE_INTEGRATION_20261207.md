# HC11-G7-SPI-CORE-INTEGRATION — nominal shared-clock candidate

2026-12-07. PREPARED / EXECUTION_PENDING. Candidate [test](../tools/test_hc11_nominal_cpu_adc_sci_spi_20261207.mjs), publication 3e260513c83f3a36eb4b9a7591c75dfca8fffb5a, blob c3b996e4ef319c878ebdf5b945914f806d81eb0c, read back from publication.

Reuses HC11-113 (blob f1ee0de9bbee4c4ebafb19df10d194fc9736c6c3), generic SPI controller (b040e9329e52f7a011d71ecfdec49902e57c0493) and clock bridge (68c50af2d75ce75e8102614b0fde180dd163bee1). Existing components unchanged. Candidate composes the ordinary host clock callbacks with two abstract SPI frames and preserves previous CPU/timer/ADC/SCI assertions. No device register mapping or exact HC11 silicon semantics.

Predicted per run: 256 cases, 207360 instructions, 256 ADC conversions, 512 SPI frames. These are derived from the existing 16-case baseline and the additional 16 SPI configurations, not measured execution results. Run from repository root:
`node --check tools/test_hc11_nominal_cpu_adc_sci_spi_20261207.mjs`
`node tools/test_hc11_nominal_cpu_adc_sci_spi_20261207.mjs`

Collect native exit status, stdout and stderr, Node version, revision, source identities and repeatability before acceptance. Run existing baseline separately. No native execution or syntax check in this session. No new executed assertions or researchDelta; historical counters unchanged. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No core, firmware, existing peripheral model, calibration, XDF, CI or hardware changes.

## Owner WSL execution — 2026-12-07

Owner console transcript: Node v22.22.1, HEAD 677cfc6fd3cdcd6f2d5881db71835e096e718ab1. Syntax check succeeded (subsequent commands reached). Two integration runs exit 0; both printed exactly `{"cases":256,"instructions":207360,"conversions":256,"spiFrames":512,"checks":1060608}`. Existing HC11-113 baseline exit 0, `{"cases":16,"instructions":12960,"conversions":16,"checks":39120}`. Four remote file identities at the reported revision match the candidate, baseline, controller and bridge blobs listed above. Local working-tree hashes and stderr captured separately were not supplied; no independent execution claimed.

Owner native nominal shared-clock integration PASS. Count 1060608 recorded assertions once in the integrated test; repeat and baseline excluded from incremental accounting. The counts are assertion executions, not unique states. Generic host-clock integration and ordinary concurrent CPU/Timer/ADC/SCI/SPI fixture CLOSED within this scope. Exact HC11-specific SPI register behavior, full regression qualification, discontinuity rejection as a separately qualified contract and physical behavior remain outside this result. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No existing core, model, firmware, calibration, XDF, CI or hardware changes.
