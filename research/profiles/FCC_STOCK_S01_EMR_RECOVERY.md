# FCC Stock S01 — EMR damaged-ring recovery and follow-up write

2026-12-04 · FCC-stock/S01/EMR-RECOVERY-05. FCC source pin 9eac8b44141f528e88360369d1b7cf990afba2b0; preflight central b3fb7e0f096369f83e7dea54e5fb5578db793809. Exact B4CC stock 5007033 and 5269718 reconstructed using existing restoreStock from the same published Enhanced-255 inputs previously independently SHA-256 verified (SHUTDOWN-01); no fresh full hash computed here. Existing HC11 CPU, separate mutable EEPROM. EMR dormant in B4CC Main: selected direct calls, not native scheduled-family replay. No firmware/calibration/CI/hardware changes.

## Single-bit damage in ring

Per ROM: 11 latest values (7,255,256,257,1C9B,2756,3937,7FFF,8000,FFFE,FFFF) x 8 rotations x 8 word positions x 16 bits =11264. Seed consecutive words latest-7..latest; flip exactly one bit. 71.7 set, 73.1 set, pending/continuation clear, no fault list. Execute 68BE to return. Independent oracle: scan eight circular pairs, accept (next-current) mod65536=1, select greatest unsigned next value, ties choose later scan pair. If greatest candidate nonzero, target word immediately after selected next word, expected queued high byte of min(candidate+1,FFFF). Check target, high byte, queue flags, request bit and SP/I. No candidate: verify no pending/continuation, request stays for DTC maturation, slot30 present, SP/I. No claim actual distance units or hardware fault probability.

| Classification vs uncorrupted latest | Per ROM | Both |
|---|---:|---:|
| correct |8416|16832|
| older |2816|5632|
| higher |32|64|
| no candidate |0|0|

Example latest7, ring [0,1,2,3,4,5,7,7] picks5 (next6); [8,1,2,3,4,5,6,7] picks8 (next9). Single-bit fault may create a false sequential pair. Correct selection in 74.7159%, older25%, higher0.2841% of this deliberately chosen matrix, not field probabilities. Add five directed fixtures per ROM: all zero/all FF/alternating FFFF and zero -> no nonzero candidate; [100,101,7,8,100,101,9,10] -> later tied pair, offset12; [FFFE,FFFF,0,1,2,3,4,5] -> FFFF selected and saturating update at offset4 rather than treating zero as rollover. 22538 total scan fixtures,112690 grouped checks, zero oracle mismatches. This is source contract agreement, not proof corruption recovery is correct. No multi-bit exhaustive claim.

## Two sequential write attempts

416 fixtures per ROM: 13 latest values (7,8,FE,FF,100,101,1C9B,2756,3937,7FFF,8000,FFFE,FFFF) x8 rotations x failure none/high/low/both at target word. First attempt uses selected producer68BE and writer69AF, externally advances B2, synthetic erase to FF and program AND; failed address ignores both erase and program. No F8DD or other producers/DTC aging. Check exact torn word and cleared queue/request. Remove failure; seed a new ring request, clear shared59.2 and DTC maturing slots54..57 for isolated recovery, **not a natural RESET/aging sequence**; persisted bitmap not cleared. Second call sequence uses actual rescan, checks target word against independent oracle and flags. Compare second written count to ideal min(original latest+2,FFFF). A failed address whose byte already equals desired value requires no operation and can succeed. Saturation can mask lost increments. All 832 fixtures complete,3328 grouped assertions zero mismatch; second selected update never exceeds ideal in this selected matrix.

| First attempt | exact second value (both ROMs) | behind | first DTC63 set |
|---|---:|---:|---:|
|none|208|0|0|
|high|128|80|80|
|low|32|176|208|
|both|32|176|208|

Total 400 exact,432 behind. For latest255 and high failure, oldest word remains0, next scan picks255, second write256 instead of257. New ring request does not compensate lost increment. The deliberately cleared shared flag isolates the restored bus; natural producer/diagnostic chronology not proved. No actual power cut or voltage/time/wear model.

## Native scheduled-family evidence boundary

Read actual base manifests annotations/bases/{B559,B4F3,B4C2}/base.json; 11+3+1=15 hash-pinned 60928-byte native images buildable per existing tools/build.py. ROMs not checked in (roms/README.md); no matching checked-in image retrieved for active families, no native build or artifact obtained in this session. Build workflow search for upload-artifact returned no hits, not exhaustive artifact inventory. Existing documented byte-identical builds not newly executed. Representative exact pins:
- B559 4874154 8dfb0f1f657c988a196d759ba21fe57384488498e60975c8a3534f99768bcdab.
- B4F3 5269709 d4e9992a6d9a7e9bff33f8cf7bb882ea22d677deee0ebe80cb993d76838e9d98.
- B4C2 5269646 c532ea723317afe6402a45cd7a392f1d760461361c26de6714fe5bfc15ee0caa.

Actual routine addresses from source headers, not labels reused from B4CC:
| base | EMR producer | increment helper | writer | TIC2 entry |
|---|---|---|---|---|
|B4CC|68BE|699B|69AF|AFFA|
|B559|68BE|699B|69AF|B06B|
|B4F3|68BE|699B|69AF|B021|
|B4C2|688D|696A|697E|AFF0|

B4C2 retains symbolic names L699B etc despite relocation; earlier normalized source equality does NOT establish byte/address identity. Native exact ROM hashes required before executing each family's main. B588 not in buildable 17-image set, edited checksum-failing variants excluded. No source changes needed.

## Remaining

23370 selected fixtures,116018 grouped assertions total zero oracle mismatches. Tests executed in-session; separate CLI not saved. S01 OPEN: exact native scheduled EMR replay blocked on obtaining/building images, qualified stock O2 heater shutdown next independent slice, full accepted IRQ/peripheral timing/physical persistence. Do not count B4CC direct EMR tests as native B559/B4F3/B4C2. Preserve parallel SBEC3 and C4 evidence, keep Enhanced deferred.
