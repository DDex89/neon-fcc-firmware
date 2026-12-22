# FCC stock F02 — calibration source and reference comparison

2026-12-05. Read-only calibration and identification audit, no ECU execution.

## Method
Independent local Python parser of the supplied neon-fcc-firmware-main.zip calibration ASM data declarations, resolving named data references. Group association taken from source annotations; compare only identical labels with identical nonempty group and length. Reconstructed data was compared directly with the three owner-supplied reference ZIP members. No firmware changes.

## Three reference images
Each parsed calibration source contributes 11,305 bytes including non-calibration data, all exactly equal to corresponding original image bytes. 33,915 bytes, zero discrepancies. Original full-image SHA-256 values freshly recomputed and match prior F01 intake. Each source contains 458 group-annotated fields.

| Pair | Comparable annotated fields | Equal | Changed | Changed bytes |
|---|---:|---:|---:|---:|
| B559 / B4C2 | 453 | 428 | 25 | 158 |
| B559 / B4F3 | 453 | 428 | 25 | 158 |
| B4C2 / B4F3 | 458 | 449 | 9 | 9 |

The nine B4C2/B4F3 differences belong to identification, checksum, and diagnostic mask fields; one diagnostic field is grouped under Idle in the source annotations, not evidence of changed idle-control behavior. Counts are scoped to comparable annotated fields, not entire image differences or proof of functional equivalence.

## B4C2 provenance
Original archive/member named 5289646. The embedded factory part-number field in this image agrees with the existing 5269646 manifest. This supports, but does not prove, an archive naming error. Physical identification and comparison with any separately obtained 5289646 remain deferred in both TODOs. No independently identified second image available.

## Remaining stock variant inventory
All 17 calibration sources parsed successfully. Each contains 458 group-annotated fields. 59 within-family pair comparisons, each with 458 eligible fields (27,022 field-pair comparisons). Source-only for variants other than the three independently matched references.

| Family | Variants | Within-family pairs | Changed-field range | Changed-byte range |
|---|---:|---:|---:|---:|
| B559 | 11 | 55 | 4–250 | 4–2175 |
| B4F3 | 3 | 3 | 27–136 | 69–1285 |
| B4C2 | 1 | 0 | n/a | n/a |
| B4CC | 2 | 1 | 138 | 1676 |

Every within-family pair differs in one or more annotated fields; this includes metadata, so it does not by itself establish distinct control behavior. Do not reuse representative calibration assumptions across all variants without variant-specific validation. The comparison does not qualify runtime behavior or resolve RAM-OWNERSHIP-49.

## Disposition
F01 status unchanged; F02 OPEN. New independent static evidence only; no new runtime tests, no defect claim. Production ASM, FLASH, calibration, XDF, emulator, CI and hardware unchanged. Prior evidence: F01 intake 8f80581cd5a9615937a7889e131fc8a0526358cb; F01 rebuild report a9bc62856965da0583ee6c1b15ce5cd561d420df.
