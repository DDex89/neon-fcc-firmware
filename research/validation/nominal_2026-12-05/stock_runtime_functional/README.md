# FCC nominal runtime functional extension — 2026-12-05

Actual offline HC11 instruction execution, Node.js v22.16.0. Source pin ECU-Test-Bench 3e4190653d4bdf350d47e4a56f1cb57405c47e3e. The five archived source/profile Git blob IDs matched the live tree. Both ROMs passed existing input and reconstructed stock SHA-256 validation. Reuses the passive observer from FCC-stock/S01/RUNTIME-29; does not rerun the isolated counter matrix or modify firmware. Initial register contained 277 records. Prior register documents continuous 850 rpm 24-cycle runs; this is an extension relative to that observer, not a repository-wide uniqueness claim.

## Completed scope

Two stock variants (5007033, 5269718), 1000 and 1200 rpm, two existing profile starting phases, 32 modeled cycles each. Eight complete trajectories, 2552 Main entries, 4084 phase events, 2539 observer routine visits, eight loop wraps, 16 counter checks, zero observed mismatches and zero emulator errors. 10.86 s, exit 0. The 24-cycle exploratory run completed all eight, but only two wraps; the 48-cycle exploratory run reached the existing emulator instruction budget in all eight, with eight observed wraps and no observer mismatch, exit 1. Neither preliminary run is counted again. No execution budget changed. Fixed existing modeled battery input (not a voltage sweep). No claim of physical timing, sensor compensation, IAC or absolute ignition phase qualification.

## Artifacts

- Final runner: [nominal_runtime_observe_20261205.mjs](../../../tools/nominal_runtime_observe_20261205.mjs), exact executed bytes SHA-256 e7a343bf9d97c62be965625995025c8f4d3c075e5d199df5212fe0e51ff77ed2.
- [32-cycle results](results.json), SHA-256 5a8eacf115bbf51b8f61563cf228ba571aa33a91470b048f7a594e1264282a4c.
- [24-cycle exploratory results](exploratory.json), SHA-256 13af886fadd4e2eb5314622f69dbbb86eb3a9c56a2ea03eab8ae1324007ab443.
- [48-cycle bounded prefixes](extended_prefix.json), SHA-256 73311e25f05ad3f56d7830714f7730cd4eddf53d149c2950af80b4bd6e22585a.

All four archived artifact Git blob identities independently verified against local originals. Preliminary runners differed from final only in observation length. Stock ROM, core, calibration, CI and hardware unchanged. S01 and historical RAM-OWNERSHIP evidence status unchanged.
