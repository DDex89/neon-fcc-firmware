# FCC Stock S01: ordinary key-off, RESET and retention — 2026-12-04

Research ID FCC-stock/S01/SHUTDOWN-01. Implements owner-directed Stock-first order in common register d245a0c05fc11dde048d87fa53a5544a6d2ab3f8. Source FCC f923c294632a5497c9341484514831780a6ff4a4. Independent FCC scope; SBEC3 Family C S01 belongs to separate agent. Enhanced O2 no-cave and P0 results retained but deferred to Enhanced phase; stock O2 feedback S06. No new work on Enhanced.

## Exact stock identity

Fetched two published Enhanced-255 blobs, reversed existing overlay via restoreStock from tools/compare_fcc_stock_enhanced.mjs. Independently computed SHA256 of each input and result in session. Both input hashes and both exact stock hashes matched FCC annotations/variants.json and enhanced/test-binaries/SHA256SUMS. Each length 60928, CPU 1200..FFFF. Importantly the existing restoration function also exactly restores 5269718, not only 5007033.

| Part | Stock SHA256 | ROM sum |
|---|---|---|
|5007033 SOHC|12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6|33 hex|
|5269718 DOHC|db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7|18 hex|

Existing FCC_SHUTDOWN_VERIFICATION.md used Enhanced-255 with scoped FDIV policy; these are distinct stock executions, not a restatement. Reuse shutdownProbe and existing CPU; no duplicate emulator.

## Selected ordinary shutdown and reboot trajectory

24 fixtures: 2 exact stock ROMs x three EEPROM initializations (dump bytes, all FF, all 00) x four modes (cancel/rekey/retained-power-cycle/corrupt). ROM chunks explicitly exclude B600..B7FF; independent EEPROM seed initialized in CPU memory, persists across new CPU only because there are no writes in these paths. Trap on any unmodeled EEPROM write; PPROG values observed only 00, no latch or programming operation. Dump contents are not claims about real unit EEPROM.

Cold reset initial RAM checksum FFFF, actual FFFE entry and ordinary main passes. Seed 13 adaptive cells 0D..19 =70..7C at second Main entry; set key-off at third pass. Cancellation removes key-off on sixth, stops twelfth; no FB30, countdown zero, no save. Other paths reach FB30 on eleventh main boundary, actual ROM check56E7, save checksum FB8B/5FEF and final FBB6 loop; no injected saved checksum. Rekey changes external input after 30 polling iterations and follows reset jump; power cycle builds new CPU from retained RAM; corrupt flips one adaptive bit before restart. Physical power hold and EEPROM durability not emulated. ADC model uses fixed values, instruction-count progress and synthetic TCNT; no accepted IRQ. Strict FDIV enabled, no undefined remainder override. Initial full-ROM mapping control on 5007033 also completed four strict modes, not counted in matrix. Nonstrict repetition not counted.

| Part | EEPROM seed | Saved RAM checksum decimal (all three completed modes) | ROM self test |
|---|---|---:|---|
|5007033|dump|4494|51/51|
|5007033|FF|4496|51/51|
|5007033|00|4496|51/51|
|5269718|dump|4369|24/24|
|5269718|FF|4369|24/24|
|5269718|00|4369|24/24|

24/24 completed, 192 grouped assertions, zero mismatches. 6 cancellation paths no save; 12 valid-retention reboots choose warm and preserve all 13 seeded cells and knock word3300; 6 single-bit-corrupt cases choose cold and clear those cells. All 18 restarted cases return SP04FF; actual saved RAM sum matches independent sum. Final writes 0402=A4,0400=83,0409=40,0403=05,102D=40 in that order. No EEPROM byte write across 24 fixtures. The B4CC shutdown branch tested is ordinary/nonqualified O2 heater path; no claim full qualified heater, real timer events, running-engine shutdown, scheduled EMR or all reset types. Stock 5007033 strict completes where prior C3 composite synthetic fixture stopped at FDIV; different ROMs/ADC histories, not a proof of global FDIV domain.

## Reproduction and S01 remaining

[Saved runner](../tools/probe_fcc_stock_s01_shutdown.mjs) e00da82ff5b4d98e6b3d880b8f3e50fefde0da87 accepts two exact enhanced inputs, restores and hash-checks both stock images, never exports ROM. JS core executed in session; saved Node CLI not independently launched. No original or Enhanced firmware/calibration/CI/hardware changes.

S01 stays OPEN. Next stock EEPROM queue with actual mutable EEPROM device contract and failure/rekey/cut boundaries, qualified stock heater lifecycle separately from S06 closed-loop feedback, scheduled EMR B559/B4F3/B4C2 variant proof, reset/trap actual cause/timed IRQ and hardware gates. Do not promote earlier Enhanced-only evidence to stock. FCC source reset-retention-audit.md is primary static authority; cross-family source equality not executable equivalence.
