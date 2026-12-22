# FCC C4 shutdown delta and EEPROM queue replay — 2026-12-04

Research ID FCC-C4/5007033/SHUTDOWN-EEPROM-02. Reuse [reset delta](FCC_C4_RESET_DELTA.md), [Enhanced-255 shutdown](FCC_SHUTDOWN_VERIFICATION.md), and [canonical static audit](https://github.com/DDex89/neon-fcc-firmware/blob/3d53d3e889ab4b9b717325089a21e0226c98ffa0/docs/en/reset-retention-audit.md). No new boot-vector matrix or BARO helper suite. Source FCC revision f38ec50b48075d5ea4369949c4760e90ea156ad6.

## Exact images

Fetched C3 and reconstructed each stage in memory from pinned old-byte checked builder tuples, eight sentinel table entries and checksum adjustment at FF50. JS SHA-256 confirms C3, C4, DTC and sentinel published hashes; newly computed composite identity:

| Stage | SHA-256 | Different bytes vs preceding |
|---|---|---:|
| C3 | 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b | — |
| C4 | 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda |193|
| C4+DTC |538d6acc6be1dced001b4135959af50280288baedf2d5ec5ed24c4aaa64f4df8|44|
| +sentinel |7ad64a152073fbb62fd5013cf31b3364c9e2d48e202a53ab40e2ca53ea9a0578|17|
| +ISO-Y |81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13|13|

All 60928 bytes, ROM sum 33 hex. No published or modified working firmware. No AIS overlay mixed into composite.

## Shutdown replay

Existing CPU blob 3241b45cd916e8f2bf5071e557d1d1a8d2634ccc, original shutdown fixture blob e844234baedb883fab707eaedaebdf7c1e57c3ea. JS CPU/probe functions executed in session; no undefinedDivision callback. Existing ADC fixture, instruction-count TCNT, no IRQ, no physical power hold. [New standalone wrapper](../tools/probe_fcc_c4_shutdown_delta.mjs) commit 89c80220e8ffc1352be8d6f34b0d68da4a1b8ba1 records the same selected tests; wrapper CLI itself not independently run. Provide exact images as arguments.

| Fixture | C4+DTC | Composite |
|---|---|---|
| strict, fixed ADC |0/4 complete|0/4 complete|
| ADC step 81→65 at main pass 2 |0/4 complete|0/4 complete|
| ADC step + explicit MAP RAM constraint at pass >=2 |4/4 complete|4/4 complete|

All 16 unseeded/ADC-only attempts stop on fourth main entry pass at FDIV 6175 D=X=52224, countdown7 and marker AAA5, before final save. Source routine 6162 computes MAP/BARO using fractional division; no crank/periodic MAP producer injected. This is a strict simulator stop on architecturally indeterminate remainder, not a physical CPU crash. Do not silently substitute zero. The third fixture explicitly clamps RAM 8B to min(current MAP,BARO-1) at each main boundary starting pass2; it is an artificial input condition, not a real MAP trajectory. No override of arithmetic.

Both images: cancel reaches pass12 with count0 and no save; rekey/powercut/corrupt save on pass11, synthetic instruction index155442, sum4458 matches independent RAM sum, ROM sum51 equals expected51. Final I/O order 0402=A4,0400=83,0409=40,0403=05,102D=40. Rekey and copied retained RAM restart warm, 13 adaptive bytes 70..7C and knock word3300 retained; corrupt one byte restarts cold with zero adaptive bytes. SP04FF. No qualified heater-state stimulus. No actual timer/EEPROM/ASIC/power model or physical timing.

## EEPROM and DRB selected actual opcodes

C3 published image (writer and command body previously byte compared with C4; later composite patch spans do not touch these). In-memory ROM chunks exclude B600..B7FF so a synthetic EEPROM write callback can capture address/value and immediately update the byte. CPU PPROG writes logged, no pulse timing, wear, failure or actual erase. Actual $69AF called with even Counter_MainLoop, pending flag, countdown1, every 8-bit offset and five old/desired pairs. 1280 cases: direct programming FF→00 and 55→51, erase+program 00→FF and 51→55, no-write AA→AA. PPROG sequences 00,02,indexed store,03 or 00,16,indexed store,17, no-write 00,00. All target addresses B600+offset, B600..B6FF. With change pending count becomes3, next synthetic successful compare clears pending and PPROG, count becomes1. Equal-byte path also count1. **Correction to prior source report: SUBA #03 then INCA writes 1, not 2.** Initial mistaken oracle detected this and corrected; final selected suite no mismatch.

DRB command $1C suffix 52C3..52DB: 256 offsets × four busy flag combinations =1024, seeded DRB pointer2/3; idle queues all raw offset values, any busy bit leaves tuple unchanged. No serial protocol or concurrent accepted IRQ modeled. Total 9472 final checks across writer and DRB, zero failures. Complete EEPROM electrical sequencing and fault/partial-write paths, arbitrary indirect RAM aliases and qualified O2 rekey remain open.

## Remaining

Use existing timed IRQ/device infrastructure to produce actual MAP update and strict full Main/F execution, model FDIV remainder sensitivity separately (not arbitrary substitution), EEPROM programming and power interruption boundaries, qualified O2 state/rekey with ADC/Link/TOC2, actual COP/heartbeat and stack high-water. Do not treat the 8 conditional paths as end-to-end qualification. No new CI, hardware, calibration, working BIN or firmware edits.


## Reconciled complementary evidence (2026-12-04)

Independent same-session reconstruction of C3, C4, C4+DTC and composite with JS SHA-256 (abc known vector passed) matches the exact identities above. No new image identity is introduced. Compare these results by assumption, **not by adding coverage counts**.

- Existing strict and ADC-step results remain canonical (16 attempts, stop at FDIV6175). An independent fixed-ADC run of the eight strict scenarios reproduced the identical stop; do not count these as new scenarios.
- Existing scopedRAM test completes 8/8 without overriding division, but requires artificial MAP RAM constraint. Complementary FDIV sensitivity executes 24 cases (2 images x 4 modes x 3 remainders 0000/FFFF/A55A), exactly one exceptional division each at the already scoped 6175 nonzero divisor overflow, 24 complete and zero checked outcome mismatches. All reproduce the same selected save/restart outcomes as scopedRAM: 4458 retained sum, 51 ROM sum, warm/cold decision, adaptive/knock retention and final IO order. No claim that these three arbitrary D values exhaust all hardware results or that the strict stop is a CPU crash. [Sensitivity runner](../tools/probe_fcc_c4_shutdown_fdiv_sensitivity.mjs) commit 8f3bbf9052d234683d78a58d5c25f590f2c99536; [shared probe](../tools/verify_fcc_shutdown.mjs) commit 90e6fd8fa76b992de1de68a2bf3d53612015a1e8 preserves default Enhanced-255 behavior and adds explicit strict/remainder options with import-safe CLI. Executed equivalent JS core from fetched helper with remainder parameter; saved Node CLI not independently launched.
- [Expanded EEPROM writer](../tools/probe_fcc_c4_eeprom_queue.mjs) commit d1694ebe79399bee0c5171e41b635c5b1fc1bb9e executes actual 69AF on **composite** SHA 81166be7... (not only C3 byte equivalence). 40,960 selected offset/old/new/continuation/countdown combinations (256 x 4 x 4 x 2 x 5), plus 65,536 exhaustive byte pairs at offset12 with continuation clear/countdown2: 106,496 cases total, 607,488 checks, zero errors. 10,496 equal, 19,105 program-only, 76,895 erase+program; 96,000 synthetic commits. Cases overlap with earlier small matrix; the 1,024 DRB producer cases above are retained as separate evidence. All offsets resolve B600..B6FF, latch sequence 00,02/store,03 or 00,16/store,17. Odd main count leaves pending untouched; next even compare clears pending. Countdown 1/2 ->3 while pending, 3->1 on completion without continuation; continuation preserves3; zero unchanged. Synthetic bus commits at enable, not an EEPROM electrical model; no failure, retry, torn-write or power-interruption qualification.
- Common cross-project contract: identify exact ROM/architecture, input fixture, producer/consumer, publication boundary, interruption/failure semantics, and evidence grade. The CPU16 SBEC3/ReCore work on exact-ROM counters, mode gates and computed stores can reuse this contract and fixture design, **not** HC11 addresses, bytes, flags, timing or raw check counts. Firmware source owners retain their own implementation-specific records; bench owns execution results.

Remaining priority: qualified O2 heater rekey and ADC/Link/TOC2 progression, EEPROM failure/power-cut handling, real MAP producer and strict integrated IRQ/COP replay. Full current composite SHA is now independently matched; builder/Node CLI, hardware, CI, actual engine operation still not performed. No firmware or calibration modification.
