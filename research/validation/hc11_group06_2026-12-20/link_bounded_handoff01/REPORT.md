# Group 06 HC11 | 20 December 2026

Documentation only. S01 OPEN. Batch 12 integration HOLD. No stable runtime changes.

[Candidate source](https://github.com/DDex89/ECU-Test-Bench/commit/abc2edd924a800c411435742d9e042ce3f0d6a52) · [Report](https://github.com/DDex89/ECU-Test-Bench/blob/1cac2d547c80598de520a829e7975f2757ff4c51/validation/hc11_group06_2026-12-20/link_bounded_e9_01/REPORT.md) · [Audit](https://github.com/DDex89/ECU-Test-Bench/blob/1cac2d547c80598de520a829e7975f2757ff4c51/validation/hc11_group06_2026-12-20/link_bounded_e9_01/audit.json) · [Replay archive](https://github.com/DDex89/ECU-Test-Bench/blob/1cac2d547c80598de520a829e7975f2757ff4c51/validation/hc11_group06_2026-12-20/link_bounded_e9_01/06_HC11_LINK_BOUNDED_E9_20261220.zip)

Archive SHA-256 `c5215c6471f29553f30c3702cc7805081600e195667529a381de77f2a086d14a`

The bounded fixture with no Link reply reaches the second SPI driver request E9. With no driver reply available it stops before accepting that transfer.

| Stock ROM | Timeouts | E cycles | $0167 |
|---|---:|---:|---|
|4874154|7|78757|F9|
|5007033|5|71616|FB|
|5269646|7|79324|F9|
|5269709|7|78725|F9|

The observed startup sequence begins at 00 and decrements through FF. Five timeouts in 5007033 do not imply a seed of 05. [Group 02's alternate initializer](https://github.com/DDex89/ECU-Test-Bench/blob/76d5d3ddee19d47cd4c2ba505c444d50752e76dc/profiles/FCC_STOCK_F04_SEED05_20261220.md) was tested separately. Keep startup unchanged.

19 regression suites matched. The 30 new cases passed 3137 assertions twice. Across the matrices there were 2664 reset executions including repeats. Another 2048 CPU-only runs varied the second driver reply over all 256 bytes from captured states. The ROM stores the byte at $01D1 and bit 0 selects the observed branch under these conditions.

Group 02 can check applicability across the 17 stock images. Group 06 needs a trace of driver select, SCK, MOSI and MISO covering E9 to qualify the actual reply. Keep synthetic replies explicit. No hardware qualification or promotion.
