# FCC stock F01 — independent rebuild verification

Date: 2026-12-05. Scope: unmodified stock source assembly and file identity only.

## Inputs
- Owner-supplied neon-fcc-firmware-main.zip SHA-256 462489bcad75f4810dfbead0fbe02d1a7384bce03c5c2facbbcc46afb88eadbc (580 entries, ZIP CRC PASS).
- Owner-supplied vasm-mirror-a13e7e728a3dd5a9ba468bf479119e0bc23e70fd.zip SHA-256 09c599eee75c3dd78314399a45b1b7a90acad50ad376730f45b26a930599468e (252 entries, ZIP CRC PASS). Archive name identifies intended revision; remote source identity was not independently revalidated.
- Reference intake: 8f80581cd5a9615937a7889e131fc8a0526358cb.

## Actual local execution
VASM built from supplied source via make CPU=6800 SYNTAX=mot -j2, exit 0. Unmodified repository tools/build.py invoked with hash verification enabled. Separate full baseline pass used Python -S to avoid unrelated spreadsheet startup warning; all four processes exit 0 and clean stderr. No CI or network access needed.

| Family | Variants built | Manifest size and SHA-256 |
|---|---:|---|
| B559 | 11 | 11/11 PASS |
| B4F3 | 3 | 3/3 PASS |
| B4C2 | 1 | 1/1 PASS |
| B4CC | 2 | 2/2 PASS |
| Total | 17 | 17/17 PASS |

Independent recomputation: 1,035,776 output bytes; all 17 sizes and SHA-256 values match local manifests. Unique variants counted once.

## Independent comparison with supplied original images
| Family | Manifest number | Original ZIP member | Size | SHA-256 | Byte equality |
|---|---|---|---:|---|---|
| B559 | 4874154 | 4874154.BIN | 60928 | 8dfb0f1f657c988a196d759ba21fe57384488498e60975c8a3534f99768bcdab | PASS |
| B4F3 | 5269709 | 5269709.bin | 60928 | d4e9992a6d9a7e9bff33f8cf7bb882ea22d677deee0ebe80cb993d76838e9d98 | PASS |
| B4C2 | 5269646 | 5289646/5289646.bin | 60928 | c532ea723317afe6402a45cd7a392f1d760461361c26de6714fe5bfc15ee0caa | PASS |

3/3 direct byte comparisons, 182,784 bytes, zero differences. Other 14 variants compared to manifest hashes only. B4C2 physical label and potential distinct calibration variant remain deferred, non-blocking TODO.

## Disposition
F01 acquisition and independent rebuild PASS for the supplied source snapshot. F02–F04 functional and physical qualifications remain OPEN; no new runtime tests or defect counts. Source snapshot ZIP hash is recorded, not claimed as a verified current Git commit. Binary archival pending. Stock ASM, FLASH, calibrations, XDF, emulator and CI unchanged.
