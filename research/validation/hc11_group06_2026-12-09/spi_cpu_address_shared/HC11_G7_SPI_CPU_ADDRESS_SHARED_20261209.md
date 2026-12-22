# HC11-G7-SPI-CPU-ADDRESS-SHARED-20261209 — NATIVE PASS

Group 06, 2026-12-09. Scoped synthetic CPU-controlled SPI byte-address composition with existing nominal Timer/ADC/SCI models. No stock ROM, physical device, diagnostic protocol or firmware modification.

## Provenance

- Upstream `DDex89/ECU-Test-Bench/main` confirmed by connector: `246a0a8aa927f2cdce9d70451a3419b50165c09f`. Remote `ecu/06-hc11-emulator` not found.
- Reuse [nominal callback composition](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_G7_SPI_ADAPTER_CORE_COMPOSITION_20261207.md), [named register fixture](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_G7_SPI_REGISTER_FIXTURE_20261207.md), and prior local `HC11_G7_SPI_CPU_ADDRESS_NATIVE_20261209.zip` (CRC PASS; SHA-256 `bc87513c85deb7d0d69cdfd6d438061cb34797f8cd5d31d8303810a25897c698`). Previous archive source equality 7/7.
- Separate clone of reconstructed local branch `ecu/06-hc11-emulator`: previous HEAD `17d7c349bacbd2fc16857a6fb18875b42eb3065f`, exact seven-source restoration commit `a5dd1464d02e45ea318c1b59bf2f9ef2e9d622d7`, test commit `825ea9042c035226c4d42c8c33a9479c0c1e7796`. Not a full upstream checkout. Restoration is not an upstream source change. Local tree clean, no push.
- 12/12 upstream source Git blob identities match connector pins; complete original CPU and Timer/ADC module restored, not stripped or substituted. 14/14 runnable source syntax checks PASS, all source identities checked after execution; manifest includes SHA-256 and Git blob identities.
- New test `tools/test_hc11_cpu_address_shared_peripherals_20261209.mjs`, SHA-256 `5b764d18dce137b9ee5bc17d430531918cfe194806bb285ff5b9231ae5abc780`, Git blob `1e8e7b916bfd6eb5105ffe4680be7971061dbea8`. No other executable delta; adapter reused unchanged.

## Execution

Linux x86_64 / Node v22.16.0 / Git 2.47.3. One native ESM invocation (`node tools/test_hc11_cpu_address_shared_peripherals_20261209.mjs`), exit 0, stderr empty. No historical runner repeated. Raw stdout SHA-256 `c37342855fb555df49650ce79863140f0c520675a74d24a7f0d79b3558f6e051`. Full log SHA-256 `8695a6877df7a67cf2222687bde1f171c28a49ce395498428b82d096ce337078`.

`{"cases":4,"instructions":1088,"cycles":2536,"spiFrames":4,"adcSequences":4,"sciTxDataFrames":4,"sciRxFrames":4,"checks":{"composition":1420,"reusedContract":3324},"totalChecks":4744}`

| SPI divider | Timer divider | SCI BAUD | ADCTL | Instructions | E-cycles | SPI start / complete / observed | ADC start / complete | SCI TX complete | Synthetic instruction bytes SHA-256 |
|---:|---:|---:|---:|---:|---:|---|---|---:|---|
| 2 | 1 | 0 | 1 | 192 | 474 | 54 / 70 / 70 | 39 / 167 | 334 | `c4ccbec419ca15ba5c0f2fb3d5a73422586f2f3ddb4f47541582b6e5cf194b56` |
| 4 | 4 | 1 | 16 | 352 | 794 | 54 / 86 / 86 | 39 / 167 | 654 | `010e06d449d6c12962f0947a78e5107741f0fd5350617a851419879e97e8fd61` |
| 16 | 8 | 0 | 1 | 192 | 474 | 54 / 182 / 182 | 39 / 167 | 334 | `e814762c0f73b3d7325fa6546f2d2f3451601d6a4d64e1622ab024ccb595d409` |
| 32 | 16 | 1 | 16 | 352 | 794 | 54 / 310 / 310 | 39 / 167 | 654 | `45af0dae81d550086b0d55de0a352cdcdd915d9c9e9b167fa81b8e665910a3f7` |

Four paired configurations, not a full Cartesian matrix. CPU writes SPI control and data registers directly; external selection and peer data remain explicit host inputs. ADC and SCI TX/RX are active at SPI data write in all four cases. The model starts SPI at the pre-instruction clock, Timer/ADC uses its existing instruction-boundary convention, and SCI uses its existing character-level model. Check per-instruction cumulative E-clock agreement, no early SPI completion, exact ideal completion timestamp, CPU-observed status and received data, ordinary status/data service, SPI backing-byte retention, adjacent BAUD and PACNT dispatch, CPU timer byte reads at two distinct modeled boundaries, ADC four-result sequence, SCI receive and transmit history. 4 SPI frames, 4 ADC sequences (not 16 separate sequences), 4 SCI TX data frames plus 4 preambles and 4 RX frames.

## Accounting and limits

4744 total assertions, 1420 composition-labelled (includes previously qualified SPI behavior exercised in this new context), 3324 reused-contract assertions. These are new directed composition scenarios; do not treat all 1420 as novel unique behavioral coverage or increment historical aggregate automatically. No standalone historical suites repeated. No existing core, model, firmware, calibration, XDF, CI, S01, shared registry or hardware change. No physical measurement. Fixed HC11E nominal base, SPI master byte accesses, ordinary SCI 8N1, Timer clearWins hypothesis with wordBus disabled, no external timer edges, ADC modes 1/16. Actual bus phase, silicon timing, INIT relocation, IRQ/COP, full reset and actual retention, exact FCC part applicability and stock lifecycle remain open. No real ROM; synthetic hashes above identify generated instruction streams.

## Handoff to 01

Scoped CPU-controlled nominal SPI/ADC/SCI/Timer composition NATIVE PASS. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Next: inspect existing IRQ/COP reports, select one documented unqualified ordinary device event/reset interface and avoid already passed CPU-only reset or IRQ matrices. Exact FCC stock launch depends on group 02 agreeing ROM variant/hash and shared scenario; group 06 does not duplicate their full lifecycle. No remote publication. Archive contains 14 runnable source files, manifest, stdout/stderr, report and log.
