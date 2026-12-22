# HC11-G7-SPI-CPU-ADDRESS-NATIVE-20261209 — native ESM replay PASS

Group 06, 2026-12-09. One scoped closure: native confirmation of the preceding CPU-controlled SPI byte-address fixture, not new functional coverage.

## Provenance and execution

- Upstream `DDex89/ECU-Test-Bench/main`: `246a0a8aa927f2cdce9d70451a3419b50165c09f`, verified unchanged via GitHub connector. Remote group branch not found.
- Separate local clone of reconstructed branch `ecu/06-hc11-emulator`, HEAD `17d7c349bacbd2fc16857a6fb18875b42eb3065f` (previous local test commit, not an upstream commit). Restored exact upstream core file in this isolated clone, untracked; no new commit and no remote mutation. Not a full upstream checkout.
- [Pinned original core](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/tools/verify_fcc_binary_isr.mjs), recovered losslessly from connector content, 26537 bytes. Git blob `ab66b128d0b6ef3e836623676fa70b05c731e812`; SHA-256 `3d91e30e90256bd857557bf139efa4cc43a1286d1c8be4478a9201cd666ff2a8`. No ESM wrapper removal, no source substitution.
- Prior `HC11_G7_SPI_CPU_ADDRESS_20261209.zip` CRC PASS, previous log SHA-256 `ad3466c62d44c8b63020ebe2a650970eb64dec987d67fc3e484f01ef02f7ee30`.
- Linux x86_64, Node v22.16.0, Git 2.47.3. Nine exact source identities before/after, nine syntax checks. Existing unmodified runner `node tools/run_hc11e_spi_cpu_address_20261209.mjs` executed once; exit 0, stderr empty. Full structural JSON equality with previous V8 result, including synthetic byte arrays and all diagnostics. Native stdout SHA-256 `8479e22ff64159633e089d343f60598586aea29d6e182187b146fe9440c2c959`.

## Result

`{"cases":4,"checks":328,"instructions":288,"frames":4,"cycles":696}`

| Divider | Instructions | Model E cycles | Completion | RX | Synthetic stream SHA-256 |
|---:|---:|---:|---:|---:|---|
| 2 | 26 | 82 | 32 | 202 | `72f59e21ae944dea6bb7812664297b63612c9e8a56f8f10e0a6414e837d5ef0d` |
| 4 | 34 | 98 | 48 | 201 | `f790e70b27da285e8b75cff191e17761a6ec860181d52668b44e951ed81bb89d` |
| 16 | 82 | 194 | 144 | 200 | `b6ae6ee3ef983d359edb8226a8aa9cde67bd2b4995d1878938786d376ddf5330` |
| 32 | 146 | 322 | 272 | 199 | `873fd83955e4904052e6e0c5c8604194c7dc82e8d2af2c721bffe5e842dc9002` |

Prior fixed-base HC11E ordinary byte register fixture now NATIVE PASS. Covers direct CPU byte loads/stores to SPCR/SPSR/SPDR, host-provided peer byte and selection, modeled clock agreement, ordinary completion service, untouched backing bytes at claimed addresses and unclaimed memory fallback in this fixture. Not exact silicon timing, INIT remapping, full device register semantics, electrical or stock ROM qualification. No ADC/SCI/Timer concurrent address composition in this delta.

## Accounting and handoff

New functional assertions: 0. Replayed 328 once, explicitly justified by changed execution environment from stripped V8 to native ESM. No repeat of earlier historical suites. No core or test code changes. No shared register, TODO, S01, CI or hardware changes. No GitHub publishing. No physical ROM used. Full log `HC11_G7_SPI_CPU_ADDRESS_NATIVE_20261209.log`, SHA-256 `6ad8cb786fcf3e4c23040eeac4149f6897cc7d9b92885b8791014528c8cab43d`. Archive contains exact nine runnable sources, raw stdout/stderr, log and this report.

Next: scoped CPU-controlled SPI with existing nominal Timer/ADC/SCI composition on shared E-clock, with isolated tests reused rather than repeated. Exact FCC applicability and stock launch require group 02 agreed ROM variant/hash and shared scenario; no stock lifecycle replay by group 06. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Native address fixture gate CLOSED within scope, no historical aggregate increase.
