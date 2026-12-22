# FCC stock F01 — current manifest and archival metadata reconciliation
Date 2026-12-06. Preflight ECU-Test-Bench ba5899cb8036d8045467ac353fa101a0f0cf522e..4eb3275f4dfb818007e2c7d4f4aa1aa76138741e: 21 commits, 13 changed paths. Registry blob 242edc561cc8819bd3c87c311658e05a7dd0a7e2. HC11-128 confirms F01 rebuild PASS and binary archival pending; CPU16 CCR consolidation and FCC ADC joint warmup/thermal results are separate parallel work, not repeated. Targeted indexed search across eight automotive repositories for F01 archival and B4CC manifest hashes; not exhaustive.

## Current documentary evidence
Read current FCC metadata and compared reported identifiers, sizes and digest strings. No binaries fetched, rebuilt, executed or hashed in this pass.

| Family | Current manifest path | Git blob | Variants |
|---|---|---|---:|
| B559 | annotations/bases/B559/base.json | 10a99b75d1c7a28c0950fb6d02b756b1bbf634ea | 11 |
| B4F3 | annotations/bases/B4F3/base.json | c1f8025013cd590c76d66703e18e1c3a190d2331 | 3 |
| B4C2 | annotations/bases/B4C2/base.json | 6cdafb92c1ea63ff2352cacaa4c29b33aa722159 | 1 |
| B4CC | annotations/variants.json | f4580e2fe0274285264bb957f93bceff4f478bd0 | 2 |

B4CC does not use the attempted annotations/bases/B4CC/base.json path (404); its two entries are in annotations/variants.json. All 17 declared sizes equal 60928 bytes, all 17 digest strings match lowercase SHA-256 syntax, IDs and digests each unique across the four manifests. Aggregate declared size 1035776 bytes matches historical rebuild report. This is not recomputation of the actual binary digests.

| Family | Canonical IDs | Historical direct original comparison in F01 rebuild report |
|---|---|---|
| B559 | 4874154, 4874155, 4874156, 4874157, 4874158, 4874159, 4874160, 4874161, 4874162, 4874165, 5013113 | 4874154 |
| B4F3 | 5269709, 5269712, 5269738 | 5269709 |
| B4C2 | 5269646 | 5269646 (owner member named 5289646/5289646.bin) |
| B4CC | 5007033, 5269718 | Not among the three direct F01 comparisons |

The three representative digest strings match both current intake and rebuild reports (6/6 string comparisons); the three corresponding manifest blobs also match the intake report pins. Two B4CC digest strings match current roms/README.md (blob a3b6283f0b544814c30785e4a7d3d63bb28710b0). Historical intake report blob b388412ae460b96446fbbfc69ae74ba84321b668, rebuild report blob 9c185703080308000b5f55b836118b717392fa27. Historical independent rebuild of 17 variants and 3 direct comparisons (182784 bytes) preserved with original scope; no new binary or functional test count.

## Archival disposition
Maintain separate records for canonical variant ID, actual supplied filename, expected manifest digest, actual observed file digest (only when bytes available), source archive identity, and direct comparison evidence. Distinguish original artifact, reconstructed artifact and documentary reference. Do not relabel the supplied B4C2 filename as independently verified physical part number. Source archive hash does not establish current remote source commit equivalence. The 14 other variants were manifest-only in the specific F01 rebuild report; this does not deny other historical original evidence. Current binary availability, durable archival location and readback of archive bytes are not established here.

DOCUMENTARY_CURRENT_MANIFEST_RECONCILED / BINARY_ARCHIVAL_PENDING. No stage advance. F01 historical PASS retained; F02–F04 functional qualification OPEN, physical deferred, S01 OPEN. No changes to firmware, calibration, emulator, XDF, CI or hardware.
