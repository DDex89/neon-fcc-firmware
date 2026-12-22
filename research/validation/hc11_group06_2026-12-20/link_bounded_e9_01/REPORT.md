# G06 HC11 repeated Link timeouts and SPI driver command E9

2026-12-20. Isolated source [abc2edd](https://github.com/DDex89/ECU-Test-Bench/commit/abc2edd924a800c411435742d9e042ce3f0d6a52) based on d6c6cb82d63c828afddf96cdcc58bd89fd520a14. S01 OPEN. Stable source and main unchanged.

## Result

Under the synthetic CONFIG 0B, equal-rate SCI, idle-zero PPROG, retained SPI and scripted ADC assumptions, the original ROM requests a second driver transfer after five or seven unavailable Link notifications. Link receives zero replies throughout. The model stops before accepting E9 when no second driver byte exists. There is no selected Link record. The driver is selected, SPI has no busy transfer, owner or pending completion. EEPROM bytes are unchanged and the watchdog has no expiry.

| ROM | fourth Link guard E | E9 guard E | pulse count | $0167 | transmit PC | first split PC | even / odd successor |
|---|---:|---:|---:|---|---|---|---|
|4874154|66156|78757|7|F9|5A37|5A88|5AB9 / 5A8A|
|5007033|66133|71616|5|FB|5A37|5A88|5AB9 / 5A8A|
|5269646|66142|79324|7|F9|5A06|5A57|5A88 / 5A59|
|5269709|66133|78725|7|F9|5A37|5A88|5AB9 / 5A8A|

The startup write initializes $0167 to zero. Timeout writes then descend FF, FE and so on through the listed value. This independently follows the counter from reset for the tested prefix. The reload from 01 in the [G02 isolated counter study](https://github.com/DDex89/ECU-Test-Bench/blob/1999859348e3bdd75b5587e5176d867dfdb663bd/profiles/FCC_STOCK_F04_ALL_ROM_LINK_TWO_NOTIFICATION_20261219.md) is outside this prefix.

## Recovery and verification

The previous scratch session ended before publication. The branch still pointed at the two-pulse parent. Restored its 56 pinned files and original stock archive SHA256 cf40e290b74d4948ae3d6fda0ba21e6d18af3f85d95aac9929185666b8909f55. Reconstructed the third mode and reran all four ROMs. The four complete third-mode matrix stdout digests match the earlier records. This establishes output equivalence for this matrix. Source identity of the lost unpublished implementation cannot be asserted.

The only changed existing module is Unified. Explicit latch-three-timeout requires the second timeout's bit-2 rise/fall, rearm, ten READY-high samples, zero status, later successful retained SPDR read and request release. The matched data read consumes the model statusAt timestamp. Startup still requires the SPCR rewrite. Explicit bounded-timeout requires an integer notificationBudget of 3 to 64. Later cycles allow direct polling or the observed bit-2 pair followed by rearm. An incomplete sequence, extra poll or route change prevents additional admission. Limits are diagnostic choices. An exhausted budget cannot certify startup. There is no peer emulation or hardware timing claim.

- 62 sources checked for syntax and Git identity. 19 parent suites matched byte-for-byte. 30 directed scenarios with 3137 assertions per run, A/B identical.
- Three-mode extension of the original matrix (four policies including reject), 192 conditions, 384 executions. 144 prior records match after removing the added field. The first response sweep in latch-three-timeout mode covers 256 values per ROM, 2048 A/B executions. All four SPDR reads return the same supplied first byte. Entire CPU memory compared bytewise, normalized full result and path equal per ROM through fourth guard.
- Bounded mode with budgets 3, 4, 5, 6, 7, 8, 32 and 64, first byte 00 or FF, 128 A/B executions. The three largest budgets agree through E9. No claim of exhaustive first-byte independence beyond the fourth guard.
- E9 response experiment with budget 8 and first reply 00, absent second byte or 00, FF and eight one-hot values, 88 A/B executions. All supplied values are read and produce distinct memory hashes per ROM. A new driver selection invalidates the preceding timeout recovery. Further Link admission following the second exchange remains outside the model.
- Two instrumented resets per ROM per pass (16 total). An isolated CPU replay starts at the second SPDR read using the FF case's captured state. Across 2048 isolated A/B replays all 256 inputs per ROM are stored at $01D1. At the first split after 32 instructions, the two PC traces separate by bit 0 under these initial conditions. This includes the existing RAM operand of EORA $3B. The rest of the byte remains observable in memory. No inference of its physical meaning or later irrelevance.

Total 2664 bounded reset executions including repetitions and overlapping controls. CPU slices counted separately. [Machine-readable audit](audit.json) and [replay bundle](06_HC11_LINK_BOUNDED_E9_20261220.zip) with 73 payload files, raw outputs and hashes. ZIP SHA256 c5215c6471f29553f30c3702cc7805081600e195667529a381de77f2a086d14a. No ROM images included.

Next G02 applicability check should track the old $3B operand, driver status at $01D1 and $0167 through E9 across all 17 ROMs. Keep the missing-driver guard by default. A physical capture of E9 and its returned byte would resolve the actual path. G06 should separately qualify recovery after a second owned transfer before admitting any subsequent pulse.
