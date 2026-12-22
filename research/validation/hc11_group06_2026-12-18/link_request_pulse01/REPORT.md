# Group06 — First Link request pulse candidate, retained flush composition

2026-12-18. Parent 9fd627a793e3ebe7fd9037edd352e501e2255cab. Separate experimental branch; G00 D03 stable adoption is unrelated. Only one changed model module (Unified); two new test/probe scripts. No hardware or full stock qualification.

## Model scope

Explicit `linkRequestPulsePolicy='latch-only'` (default `reject` unchanged) admits one first, isolated pre-frame output-latch pulse. Requires no active/previous record, no selected peer, outstanding owner/completion, busy transfer or pending status; consecutive successful writes: 0x0403 bit0 falling with other bits unchanged, 0x0400 bit3 high without other changed bits, 0x0402 bit3 rise/fall with no other changed bits and positive modeled intervals. Incomplete non-high sequences cancel on unrelated ordinary writes; high stage blocks unrelated writes, record start/restart while pulse pending. No transfer, no new reply, no READY assertion, no bypass of active Link byte phase guards. Strict default snapshot unchanged; opt-in records the four boundaries. Model latches only, no claim what real chip interprets. First pulse only, later requests deliberately not admitted. Actual observer shows 8 E between writes; generic opt-in qualifies ordering, not silicon phase/timing.

## Verification

49 exact source syntax checks; 46 previous SCI sources + sensitivity probe + two new entries, one modified Unified file. 16 prior suites (15 COP/default/ADC/SPI + SCI exhaustive) run once and match exact references; 8,203,674 declared checks per pass, overlapping. New pulse suite 16 cases and 169 checks per run, twice identical; includes strict denial, order/incomplete/high interval guards, selected-peer and pending-status denials, first-only limit, no peer consumption, normal active Link framed exchange unchanged across policies. 

Four original ROM endpoints (initial synthetic driver byte 0x00 or 0xFF, also no-peer controls), two request policies x two SPI read policies x three reply inputs x four ROMs = 48 distinct combinations, 96 CPU runs including repeats, eight fresh Node processes, A/B exact. Strict paths exact prior sensitivity witness. Both no-peer policies retain E20301 guard. With pulse only, the latch sequence succeeds and reaches LinkError cleanup after 10 READY-high polls; owned SPI rejects SPDR read. With additionally explicit existing `spiReadPolicy='retained'`, same known retained driver response read at cleanup, no driver/Link response consumed beyond initial single transfer. No Link record, no selected peer, no READY reply fabricated, no discard authorization bypass. The two endpoint supplied values give same CPU path, memory and normalized I/O at new boundary in each tested configuration. This is two endpoints after the previous exhaustive first-response sweep, not exhaustive sensitivity beyond the former boundary.

| ROM | strict pulse stop E | latch + owned SPI E | latch + retained SPI E |
|---|---:|---:|---:|
| 4874154 | 54691 | 55144 | 56024 |
| 5007033 | 54665 | 55118 | 55963 |
| 5269646 | 54678 | 55131 | 56023 |
| 5269709 | 54665 | 55118 | 56026 |

Pulse-only adds 453 E each; retained flush adds 845–908 E. New intentional refusal: write PPROG (0x103B) 0x00, PC 0x6A1E or 0x69ED for 5269646. Read-only EEPROM fixture remains unchanged, no EEPROM mutation and no COP event; one TOC1 IRQ accepted in advanced cases. [Pinned reconstructed LinkError](https://github.com/DDex89/neon-fcc-firmware/blob/0b7958ef4356380294ff70af3cd4e54b306e02f4/src/code/04_ccd_bus_battery.asm) shows SPSR/SPDR cleanup when READY times out, not a successful Link frame. 

[Full evidence ZIP](06_HC11_LINK_REQUEST_PULSE_EVIDENCE_20261218.zip) 617682 bytes, 91 members, SHA-256 08f6d87e184caf653bb7ab829dd86c2fee63b870dfc51ea228426ec7cd47eb92; [summary](summary.json), [source identities](source_identities.json), [audit](stock_audit.json). Original ROM payloads not duplicated. Next: analyze zero-write PPROG idle control semantics separately from programming, retain programming/mutation refusal; target physical CONFIG/Link READY timing/status/driver replies remain unqualified, S01 OPEN. Group02 owns all-ROM/application applicability. No stable or main change in this branch.
