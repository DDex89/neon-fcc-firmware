# Coordinator erratum — unified epoch source digest, 2026-12-12

Independent recheck of audited revision `eacd73c46bc38916ba2b863d90b8cc5d63f2862d`. Original unified_epoch_requal manifest blob `0d1b8b40d780bfa419d3ab316074e210017573e8`; startup manifest blob `e7bae4f2245ff58084aaf32ef9e32c918eff77c5`.

Source: `tools/fcc_sci_timed_model.mjs`, Git blob `2a86046bf607bb2b348b8bd9437e3a7e19cf861c` (same in both manifests and fetched source).

- Malformed declared SHA-256 (61 characters): `a56c2eebe41005b56f07e6bf4056dd9f59cd216a980191779cb1dc9f30b5f`
- Independently recomputed SHA-256 (64 characters): `a56c2eebe41005b56f07e6bf4056dd9f59cd63d216a980191779cb1dc9f30b5f`
- Recomputed digest matches the startup manifest exactly. SHA-256 implementation passed abc and empty known-answer controls.

Disposition: source identity discrepancy explained and correct digest documented. Prior 21/22 verified declared source SHA-256 pairs remain the historical result; do not change it retrospectively to 22/22 original declarations. With this erratum the missing source identity is reconciled; original manifest is unmodified and owner correction remains pending. No fresh runtime, functional qualification or additive coverage.
