# FCC C3 calibration documentation history and alternate reference audit — 2026-12-05
Supporting RAM-OWNERSHIP-49; no emulator or ECU execution.
## XDF history
Read-only comparison of published DDex89/neon-fcc-firmware XDF definitions. Extracted top-level constant/table blocks, matching by unique ID for C-series and by unique kind/title for earlier versions. Compared literal definition body, including description; no physical-unit interpretation or calibration edits.
| Revision | Blob | Definitions | Matched C3 definitions | Identical definition bodies | Earlier descriptions available for current blanks |
|---|---|---:|---:|---:|---:|
| Alpha | 8b5610d88de5e380b1211af80dbbdda69a1cdbc1 |122|122|122|0|
| Rev B |92f576b6b0e6f4a6aa29366c9d9c62a306da49a0|145|145|145|0|
| Rev C |fd19df697f81fbb7b718373551a59c5174181534|145|145|145|0|
| Rev C1 |d6588f32c153081760910c2eac27d6e654d1f80a|145|145|145|0|
| Rev C2 |9c57c96b89356951ddb07b886d8dbe1fd896a136|145|145|145|0|
| Rev C3 |0742dd264e10907b371c9dca5b72480e475c6426|145|145|145|0|
All 34 C3 blank descriptions already occur in the original Alpha's 122 matching definitions. All 145 Rev B through C3 definition bodies are unchanged; the additional 23 definitions relative to Alpha have descriptions. Equality of metadata blocks is not firmware identity, physical unit validation, or evidence of compatibility across ROM versions. No older description recovered for the current blanks.
## Alternative documentation search
For the 59 remaining review candidates, checked exact manifest-name tokens (case-insensitive, identifier boundaries) in seven additional documents:
- docs/en/calibration_variants.md 5f6e7c49d9c114c301f389c7d225befad1ea01b4
- docs/ru/calibration_variants.md 2d646ee6f5441d215f94f252ec130dd1f49e8b94
- enhanced/engine-test/rev-c/README.md c19d04a094fe5afc2e6ae64c628df01b95776a82
- enhanced/engine-test/rev-c1/README.md 090a5dc0927bc28d14a124ab93779eef586b0fec
- enhanced/engine-test/rev-c2/README.md ba133c37548f20f7f5dbfd792bc0772424e5f055
- enhanced/engine-test/rev-c3/README.md 64be7cbade6146804d68953498276e4be73db246
- enhanced/engine-test/rev-c3/followup-audit.md a242d84d375e17cb535615c3d087c4bce679502f
413 candidate-document comparisons, zero exact-name matches. This is a bounded lexical negative result, not a claim that no alternative name or other source exists. Retain 20 exact bilingual references with both descriptions, two incomplete exact references, 59 with no exact reference in the inspected documents. No promotion to semantic or physical qualification. 
## Disposition
Avoid repeating this same history search. Documentation completeness remains open; no new owner rows qualified (30/42), no new application defect. No emulator, ROM, hardware or standalone CLI execution; no new calibration, XDF, firmware, ASM, FLASH, EEPROM or CI changes. Stock-first unchanged.
