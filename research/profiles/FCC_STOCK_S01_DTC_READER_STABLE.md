# FCC Stock S01 F04 — DTC-READER-35 stable ISO response baseline

2026-12-05. Predecessor [DTC-IRQ-34](FCC_STOCK_S01_DTC_IRQ.md). This stage is a partial qualification of the reader, not a concurrent-session reproduction.

## Evidence
Stock 5007033 and 5269718 restored from the same verified connector blob IDs as DTC-IRQ-34 (992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac). Length 60928 each; prior restore procedure retained; no fresh SHA256 in the executed session.

The existing HC11 emulator initially stopped in all 131 selected stable fixtures on unsupported ANDA Y-indexed opcode 18 A4. Added this opcode to the bench CPU model only, using existing operand and NZV helpers; its existing timing table already specifies 5 E. 50 selected instruction microtests passed (5 accumulator values × 5 operand values × 2 CCR values), checking result, preserved B/X/Y, CCR, PC and elapsed E. A preliminary standalone instruction fixture was rejected by the emulator constructor because its dispatch table was absent; rerun with the normal ROM plus isolated synthetic instruction fixture passed. No original ROM or ASM edited.

Stable coherent synthetic DTC states only, direct native instruction execution of the response builder, no IRQ or serial traffic, no mutation of count/bitmap between pages. Expected code sequence derived independently from the ROM eligibility masks and descriptors. All eligible single-code cases plus selected low/high-end sets of 2,3,4,5,6,7,10,16,32 and all codes; the all-code set is included twice per ROM. For each page, check frame bounds, service response byte and checksum, and verify complete concatenated code order against the fixture. These are selected fixture counts, not distinct fault combinations demonstrated in a vehicle.

| ROM | Eligible codes | Fixtures passed | Response pages |
|---|---:|---:|---:|
|5007033|46|66/66|142|
|5269718|45|65/65|139|
|Total|—|131/131|281|

Core patch [4e04504](https://github.com/DDex89/ECU-Test-Bench/commit/4e0450431df03951d1b708030d5c97bcb5a407f8); [saved standalone regression](../tools/probe_fcc_stock_s01_dtc_reader_stable.mjs), commit 364a4be3ba6814ec37eb677fb8569cbf2da6c7ac. Equivalent logic executed in JS session, standalone Node CLI and broader emulator regression not independently run. The saved CLI checks SHA256 input and restored stock image identity; those SHA gates were not executed in session.

## Remaining qualification
Source audit: the ISO state machine uses SCI status/data registers for reception and transmission, a receive-end pointer, step/timer state, request validation and response continuation. The existing timed peripheral model explicitly excludes serial interrupt sources. A realistic serial peripheral model and ordinary end-to-end diagnostic session are still needed. The stable direct-entry response baseline does not establish session reachability, concurrent reading, timing, a functional defect or physical ECU behavior. No production firmware, calibration, XDF, CI or hardware changes. S01 OPEN.
