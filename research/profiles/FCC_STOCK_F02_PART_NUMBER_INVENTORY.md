# FCC stock F02 — part-number inventory and baseline scope

2026-12-05. Actual read-only local inspection of owner-supplied neon-fcc-firmware-main.zip (SHA-256 462489bcad75f4810dfbead0fbe02d1a7384bce03c5c2facbbcc46afb88eadbc).

## New identity evidence
All 17 calibration ASM files inspected: each has exactly one simple byte declaration for each of the four PARTNO fields. All 68 declarations decoded as packed decimal; 17/17 identifiers match the numeric filename and are unique. The three original ZIPs also pass CRC and freshly recomputed SHA-256 checks against the F01 manifest values; the corresponding four-byte identifier sequence occurs 2, 2 and 3 times in B559 4874154, B4F3 5269709 and B4C2 5269646 respectively. Sequence presence alone is not an independent field-location or physical-label proof. The existing docs/en/code_bases.md explicitly records “file was named 5289646” in the 5269646 row; this is historical provenance, not an independently observed physical ECU.

## Baseline boundary
The All images table in docs/en/code_bases.md contains 22 records, 20 unique catalog numbers, and covers all 17 buildable identifiers. The 3 absent catalog numbers are:
- 5293121 (B588): documented earlier generation, no buildable source in this archive.
- 4874164 (B559): documented edited/checksum-failing image, no buildable source.
- 5007034 (B4CC): two documented edited/checksum-failing copies, no buildable source.

Repeated catalog numbers are 5007033 and 5007034 (two records each). The 5269718 row describes an edited copy and explicitly notes that the repository uses a clean one. The 17-image reproducible baseline therefore must not be represented as every historically documented image. It includes the Mopar Performance 5007033 baseline, not exclusively regular production calibrations. Do not add excluded images to the denominator without a distinct verified source and provenance. No new request for missing images: they are outside the agreed F01 scope.

F01 remains closed for the 17-image source baseline. F02 remains open; this is new identity/coverage evidence, not a runtime or calibration-equivalence test. Deferred B4C2 physical-label/calibration comparison unchanged. No production files, calibration, emulator, CI or hardware changes.
