# FCC research intake — 2026-12-17
This supplement preserves the public Stock repository's independent source, build and ROM provenance. It does not modify firmware or supersede historical reports.

## Existing local authorities
- [ROM identities](../../roms/README.md): original images are deliberately excluded; the catalogue lists 5269718 and 5007033, 60,928-byte dumps. Do not infer that these two entries exhaust the original FCC families.
- [Build instructions](building.md), [architecture](architecture.md), [cross-project research references](../../RESEARCH_REFERENCES.md).
- [F04 follow-up reconciliation, exact owner revision](https://github.com/DDex89/neon-fcc-firmware/blob/3ca45b9bb5b78ae5e46e72b4e94433ac1b73333d/docs/FCC_STOCK_F04_FOLLOWUP_EVIDENCE_RECONCILIATION_20261215.md): report-level historical reconciliation; natural runtime/heater/shutdown and physical qualification remain OPEN. It does not introduce new native executions.

## Independent-use requirements
For each image record exact part number, length, SHA-256, source/annotation revision, stock versus enhanced status, model revision, test scope and known open gates. A source rebuild, synthetic peripheral replay, exact-image execution and hardware observation are separate acceptance levels. Do not transfer CPU16 register addresses or timing to HC11. Preserve existing image-distribution policy; private source archives and evidence require authorized access. The existing cross-project references remain the navigation point for Bench evidence. A fuller per-ROM inventory and applicable dependency/test pack should be admitted after its publication scope and provenance are verified.

No new test execution, firmware, calibration or hardware claim. This is an additive documentary guide.
