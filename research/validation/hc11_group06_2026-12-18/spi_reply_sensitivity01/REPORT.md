# Group06 — First driver SPI reply sensitivity and next Link boundary

2026-12-18. **SCOPED DIAGNOSTIC PASS**, not a physical SPI peer model. Based on immutable SCI candidate 7b307823e6a92be6ed25ac84893d10c0836bbb90; all 46 pinned model/source files rehashed and unchanged. New probe only. Four hash-verified original ROMs. Explicit synthetic CONFIG 0x0B, SCI equal-rate-preamble diagnostic, default owned SPI and strict enabled COP. No physical I/O.

At E20301 the first SPI write is 0xEB to SPDR 0x102A (driver CS selected by 0x0403 bit 2, not Link). Snapshot before transfer: SPCR=0x54, enabled master, CPOL=0, CPHA=1, divisor=2, selected & idle, receive unknown, no outstanding transfer. No-peer controls repeat exact prior results and stop on peer reply exhausted. New experiment provisions exactly ONE symbolic finite byte value (each 0..255 independently), no other driver replies and no Link replies. This is an exhaustive sensitivity test; no value represents inferred hardware response.

| ROM | First response read E | New stop E | Advance from E20301 |
|---|---:|---:|---:|
| 4874154 | 27254 | 54691 | 34390 |
| 5007033 | 27254 | 54665 | 34364 |
| 5269646 | 27267 | 54678 | 34377 |
| 5269709 | 27254 | 54665 | 34364 |

1024 distinct synthetic reply cases, 2048 repeated CPU prefixes + 8 no-peer controls, 8 Node processes, A/B raw outputs byte-identical, exit 0, stderr empty. Per ROM: every actual first SPDR read equals its supplied value, all 256 produce one PC/clock path digest, exactly one final CPU register state and one byte-exact full copied memory state, zero memory differences vs reply 0; normalized complete MMIO (replace only first SPDR read value by marker) identical. Every run accepts exactly one IRQ vector 0xFFE8, no COP expiry, EEPROM preserved. This establishes independence *through the new boundary under these specific synthetic assumptions*, not actual device data, not later response use.

New guard occurs at PC 0x12BD upon 0x0402 write 0x83 -> 0x8B, no active Link record, no selected peer or owned SPI completion. Original ROM bytes at 0x12AE..0x12C4 match all four: 23 bytes `ce100013eaf010181d0301181c0008181c0208181d0208`. Prior observed writes 0x0403=0x0E at E-16, 0x0400=0x0B at E-8. Code then attempts set/clear 0x0402 bit3. The first edge is intentionally rejected by current byte-frame guard. [Pinned reconstructed ISR source](https://github.com/DDex89/neon-fcc-firmware/blob/0b7958ef4356380294ff70af3cd4e54b306e02f4/src/code/01_isr_toc1.asm) shows separate pre-frame control pulse; [startup routine](https://github.com/DDex89/neon-fcc-firmware/blob/0b7958ef4356380294ff70af3cd4e54b306e02f4/src/code/22_reset_init.asm) shows initial SPDR read followed by ResetCOPTimer and ADC read (do not assume later driver replies irrelevant). [I/O map](https://github.com/DDex89/neon-fcc-firmware/blob/0b7958ef4356380294ff70af3cd4e54b306e02f4/docs/en/io_map.md) distinguishes driver CS from Link strobe; chip semantics still unknown.

Next model-owner task: characterize a separate opt-in output-latch request pulse that cannot count as clocking a Link byte, consume replies, assert READY, or bypass active-record guards. Do not infer hardware meaning/pulse response. Group02 owns application-wide ROM applicability and actual peer evidence. D03 stable ADC/SPI adoption is independent. No model/source changes except added probe; no stable/main/other group changes; S01 OPEN.

[Evidence ZIP](06_HC11_SPI_REPLY_SENSITIVITY_20261218.zip), 158420 bytes, SHA-256 ce3b6f42c57fa163537a4d1b50f7fa72fba4c896580a42e58a3383d24a985e3c, 34 members; [summary](summary.json), [inputs and source pins](identities.json). Archive contains raw A/B, prior four-ROM references, audit, probe, not ROMs. Audit command after extraction: `python audit_spi_sensitivity.py . prior`.
