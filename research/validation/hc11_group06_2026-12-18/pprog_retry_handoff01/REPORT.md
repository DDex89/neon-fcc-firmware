# Group06 — PPROG idle-zero and Link retry-state handoff; D03 cross-group closure

2026-12-18. Documentation only; stable model unchanged. S01 OPEN.

## D03 closure

G02 now independently reports source-only adoption 80f38d86f4c865a749a636f855407151a79d51af at HEAD 151098e0a5bf60a682ccdd7bf6e0e3e9a06e18dc. G06 verified 21/21 exact approved closure blobs against current G06 and G02 live trees and D03 receipt expected_post. D03 shared source integration CLOSED/PASS, with earlier native qualification reused, no additional test credit. No G02 branch mutation by G06. See [G02 report](https://github.com/DDex89/ECU-Test-Bench/blob/151098e0a5bf60a682ccdd7bf6e0e3e9a06e18dc/profiles/FCC_STOCK_F04_ALL_ROM_LINK_PPROG_20261218.md).

G02 independent 17-ROM evidence: 204 endpoint policy combinations + 4352 exhaustive reply cases, 9112 repeated CPU executions (overlapping). All 17 ROMs all 256 first hypothetical driver values reach PPROG zero guard, and same-state/full-memory equivalence within each ROM. G02 confirmed original alternate programming branch enters same PPROG instruction with nonzero value: address whitelist insufficient. G06 idle-zero contract rejects every nonzero byte, independent of PC, no EEPROM/CONFIG CPU mutation. G02 test credit remains G02.

## New G06 candidate (not adopted)

- [PPROG candidate](https://github.com/DDex89/ECU-Test-Bench/blob/b56bdbb615124eebba91f7f302a4b867bc0021a8/validation/hc11_group06_2026-12-18/pprog_idle_zero01/REPORT.md) exact source commit b56bdbb615124eebba91f7f302a4b867bc0021a8. Two modified models (EEPROM event, Unified), 2 test/probe entries. 51/51 source IDs verified, 17 prior suites exact, 12 new scenarios/6627 checks twice, 96 distinct policy/ROM/reply cases / 192 A/B runs. 48 strict exact old, 40 unreached opt-in exact old, 8 advanced. Original EEPROM bytes preserved; no COP expiry; two TOC1 IRQs; PPROG zero at E55963–56026, second pre-frame Link strobe E58457–58480. BPROT normal startup behavior unchanged, stock mask 0. [Full evidence](https://github.com/DDex89/ECU-Test-Bench/blob/b56bdbb615124eebba91f7f302a4b867bc0021a8/validation/hc11_group06_2026-12-18/pprog_idle_zero01/06_HC11_PPROG_IDLE_ZERO_EVIDENCE_20261218.zip).
- [Retry-state witness](https://github.com/DDex89/ECU-Test-Bench/blob/d3f640f103647ee2914a4ffa3347c861b3a0c514/validation/hc11_group06_2026-12-18/link_retry_state01/REPORT.md), HEAD d3f640f103647ee2914a4ffa3347c861b3a0c514. No model delta relative to PPROG. 52/52 source Git IDs verified (51 past + 1 diagnostic probe); 8 distinct /16 A/B prefixes identical prior results with new trace removed. First timeout, SPSR + retained SPDR, release bit, SPCR rewrite to 0x54 clears stale Unified status timestamp before second pulse; no selected/owner/pending. No need to globally change SPI bookkeeping on this path. [Full evidence](https://github.com/DDex89/ECU-Test-Bench/blob/d3f640f103647ee2914a4ffa3347c861b3a0c514/validation/hc11_group06_2026-12-18/link_retry_state01/06_HC11_LINK_RETRY_STATE_EVIDENCE_20261218.zip).

## Next

G02: exact candidate independent all-ROM PPROG admission and full byte-domain independence extension. G06: narrowly bounded second pulse after demonstrated timeout/cleanup/release/SPCR reset, independently test with existing first-only/default semantics unchanged. Third pulse and active transactions remain denied; physical peer protocol, CONFIG and SCI timing unqualified. G00 controls any promotion. Main untouched.
