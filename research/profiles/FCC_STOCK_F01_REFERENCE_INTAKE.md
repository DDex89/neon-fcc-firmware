# FCC stock F01 representative reference intake — 2026-12-05

Three owner-supplied reference images are available and their measured sizes and SHA-256 values match the existing FCC reference manifests. B559 previously qualified in [intake report](FCC_B559_4874154_REFERENCE_INTAKE.md), commit af7e4405d54a8aec9aa03689bd33f73f8b010a5d.

| Family | Canonical part | Supplied member | Bytes | SHA-256 |
|---|---|---|---:|---|
| B559 | 4874154 | 4874154.BIN | 60928 | 8dfb0f1f657c988a196d759ba21fe57384488498e60975c8a3534f99768bcdab |
| B4F3 | 5269709 | 5269709.bin | 60928 | d4e9992a6d9a7e9bff33f8cf7bb882ea22d677deee0ebe80cb993d76838e9d98 |
| B4C2 | 5269646 | 5289646/5289646.bin | 60928 | c532ea723317afe6402a45cd7a392f1d760461361c26de6714fe5bfc15ee0caa |

Repository manifest evidence (DDex89/neon-fcc-firmware): annotations/bases/B559/base.json blob 10a99b75d1c7a28c0950fb6d02b756b1bbf634ea; B4F3 blob c1f8025013cd590c76d66703e18e1c3a190d2331; B4C2 blob 6cdafb92c1ea63ff2352cacaa4c29b33aa722159.
The B4C2 archive/member name differs from canonical part number; content identity is exact according to the pinned manifest. Preserve original filename as provenance, canonical ID for research. No byte changes.

## New archive provenance
- 5269709.zip, 84373 bytes, SHA-256 738a8571da19332ec374da1f8ff307c519284fb4fd2be5f060e53d75c4d7cb55; ZIP CRC test passed. Companion 5269709.mpt, 302905 bytes, SHA-256 cc88098b8aecbff1a8bcf33c054312008e91d42074db63eca9bf02d16fce8435; unqualified legacy source.
- 5289646.zip, 40227 bytes, SHA-256 2cfe4596dc77ebd4c6feba085369a957f3a19d4cf5f068aa2ac0a9c7aaaf2677; ZIP CRC test passed; single BIN member.

## Disposition
F01 acquisition and reference identity: PASS for all three representatives. Independent exact source rebuild and functional/runtime/physical qualification remain open. No additional variant equivalence inferred. Actual binaries not committed in this pass; owner authorized stock binary archival but binary transfer path remains unresolved. The older MPT/XDF companions are not authoritative and cannot supersede qualified repository evidence. No firmware, calibration, XDF, ASM, emulator, CI or hardware changes; no execution of ECU code. Documentation completeness remains deferred.
