# G6/G7 closure audit — 2026-12-12

Documentary PASS, not global qualification. Audited immutable revision eacd73c46bc38916ba2b863d90b8cc5d63f2862d; group and main were identical at preflight. Reviewed nine historical requirement profiles (HC11-100, 114, 117, 122, 124, 126, 128, CORE-QUALIFICATION-14, 127), current unified and reset epoch sources, and 14 published requalification manifests. No runtime execution or executable change.

## Evidence and accounting

165/165 declared source pin occurrences in 40 distinct paths match the full untruncated remote tree. No contradictory Git blob pins. All 14 paired stdout blobs identical; independently recomputed SHA-256 for one downloaded text per pair, 14/14 match declared digests (two known-answer controls). 28 stderr files zero length. All 14 manifest category sums and stdout totals agree. Exit zero is recorded in manifests, not newly observed. Source SHA-256 values not independently recomputed in this audit; no full source-content or historical native replay claim. See ledger.json for exact manifest and output pins.

| Package | Checks/run | Final checks |
|---|---:|---:|
| cop_wait_reset_requal | 269 | 538 |
| bprot_readonly_requal | 79945 | 159890 |
| eeprom_event_requal | 3874 | 7748 |
| fcc_link_byte_requal | 5834 | 11668 |
| fcc_link_frame_cleanup_requal | 29348 | 58696 |
| fcc_link_frame_requal | 15202 | 30404 |
| fcc_spi_route_requal | 9664 | 19328 |
| fcc_startup_profile_requal | 15424 | 30848 |
| reset_in_isr_requal | 16144 | 32288 |
| same_stack_reset_requal | 10816 | 21632 |
| spi_unknown_cleanup_requal | 18714 | 37428 |
| unified_epoch_requal | 105584 | 211168 |
| unified_irq_reset_requal | 8704 | 17408 |
| unified_profile_requal | 50712 | 101424 |
| Total | 370234 | 740468 |

Previously recorded new strict replay 15202; historical finals 637859; historical replays 111868. Recovery subtotal 1505397, no incremental runtime checks. Historical counts retained with prior limitations, not revalidated in full. The older 77-leaf/513371415 assertion baseline from HC11-122/126 is separate and not added without an overlap audit. Unique coverage not calculated. Original SPI routing and startup counts remain unavailable.

## Requirement disposition

| ID | Contract | Status | Evidence | Remaining |
|---|---|---|---|---|
| G6-01 | Host state snapshots, clear/retain policy, independent epochs | PASS_SCOPED | HC11-101/102/119/120; HC11-117 | Actual persistence distinct |
| G6-02 | CPU reset causes, WAIT, local and absolute clocks | PASS_SCOPED | CORE-QUALIFICATION-14; unified_irq_reset, same_stack_reset, reset_in_isr, unified_epoch | Host-selected reset; no automatic arbitration |
| G6-03 | Peripheral restart and isolation of pending events | PASS_SCOPED | unified_epoch_requal | Selected SPI/SCI and EEPROM events; not full device reset |
| G6-04 | CONFIG/OPTION/BPROT and EEPROM mapping/event lifecycle | PASS_SCOPED | option_config, bprot_readonly_requal, eeprom_event_requal, unified_epoch_requal | Synthetic storage and protection; programming and actual retention OPEN |
| G6-05 | COP service/expiry and reset delivery | PARTIAL | cop_service, cop_wait_reset_requal, unified_epoch_requal | Independent expiry fixture and explicit handoff exist; integrated automatic delivery OPEN |
| G6-06 | Exact BAUD reset convention and actual MCU reset/retention | REFERENCE_OPEN | HC11-126; two explicit alternatives exercised | Exact-device reference required; do not silently choose |
| G7-01 | Ordinary CPU/timer/ADC/SCI and directed prescaled rollover | PASS_SCOPED | HC11-117/122/124; HC11-127 independent nominal replay | No redundant nominal matrix |
| G7-02 | Ordinary CPU-addressed SPI and dual-peer routing | PASS_SCOPED | spi_cpu_address_shared, fcc_spi_route_requal, unified_epoch_requal | Fixed normal base, synthetic peers, no electrical timing |
| G7-03 | Link READY/strobe, header/checksum, timeout and retry | PASS_SCOPED | fcc_link_byte_requal, fcc_link_frame_requal, unified_epoch_requal | Host-delimited records, selected synthetic frames, no real LinkError |
| G7-04 | Authorized idle SPDR discard | PARTIAL_INTEGRATION | fcc_link_frame_cleanup_requal; spi_unknown_cleanup_requal; unified_epoch_requal | Standalone 256 values; unified adapter only 0/255; directed negative-path parity OPEN |
| G7-05 | Selected reconstructed FCC startup | PASS_SCOPED | fcc_startup_profile_requal; unified_epoch_requal | Not stock boot, exact delay loops or warm RAM validation |
| G7-06 | IRQ admission/RTI in current unified peripheral epoch | OPEN | unified_irq_reset_requal; reset_in_isr_requal; same_stack_reset_requal | Separate CPU/timer tests PASS; current integrated adapter has no tested IRQ admission API |
| G7-07 | Optional SCI modes, continuous ADC | DEFERRED_REQUIREMENT_DRIVEN | HC11-122/124/126 | Require concrete ordinary-use reference; no assertion of stock absence |
| G7-08 | Register relocation, capture, WCOL/MODF, full GPIO | UNQUALIFIED_REQUIREMENT_DRIVEN | HC11-122; unified_epoch_requal; reset_peripheral_epoch | Do not infer model behavior from backing bytes; prioritize actual requirement |
| G8 | Stock S01/F04 independent normal-operation comparison | OPEN_INPUT_PENDING | HC11-100/128/150 | Group 02 owns exact ROM variant/image SHA-256 and common baseline; not stock qualification |
| G9 | Physical reference/HIL | DEFERRED | HC11-100/117 | Separate physical worklist |

## Next missing-only action

G7-06: qualify IRQ admission and RTI within the unified epoch. Existing timer-only tests establish reference stack and reset behavior; no need to repeat them without a dependency change. The current unified adapter exposes read/write/afterCycles/restart, not a qualified timer IRQ boundary interface. First establish the minimum interface and directed test with ongoing peripheral clocks and fresh interrupt following reset. Next G6-05 automatic modeled COP delivery, then G7-04 unified discard parity. Optional modes remain requirement-driven. G8 remains open under stock owner F02/F03/F04, G9 deferred. Historical reference-intake JSON path returned 404 at audited revision; no claim of global absence. Local directory at this pass contains recovery archive and scanner, not previous native output directories. No fresh execution or new functional coverage. No central register, stock firmware, CI or existing file modified.
