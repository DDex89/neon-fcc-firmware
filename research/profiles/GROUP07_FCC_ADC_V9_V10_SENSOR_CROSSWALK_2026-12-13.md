# Group07 — FCC ADC V9/V10 sensor-path crosswalk (2026-12-13)

**DOCUMENTARY CROSSWALK PASS; FCC V9 primary reanalysis BLOCKED on original archive.** New retrospective SBEC3 consumer-entry visibility analysis only; no new native cases. Bench base a4c99e614dd7d69fbaa5a2050acb9d56919884c7; separate group07 branch created from this exact base. Stock group07 reference HEAD 0f7b447e5ff1ed0cc8b383e043965917ff38e8f2. No central register or S01 status edits.

## FCC evidence retained

Read canonical validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md blob 52c2f9cf46493bb59d4b9c8eb248e560dc42dbe3, V9 and V10 sections. V9 owner archive fcc_s01_native_v9_20261207_113215.zip SHA-256 85bfa9672d7435d1be1307926cf2fbe201a043d3498f5fb39704f0af14b4cedd, owner source revision 677cfc6fd3cdcd6f2d5881db71835e096e718ab1, Node v24.22.1; individual ROM bytes/digests not independently available in this pass. Prior report documents 312 Main snapshots per variant 5007033 and 5269718, 624 total; V9 projection equals V5. V10 documents two distinct MAP coordinates, 212->223 and 81->99, 622/624 same-snapshot comparisons and two lagged snapshots matching previous reference. This is existing evidence, not independently repeated here. BARO sequence 240,222,223; ECT255 and IAT177 constant, unfiltered equals working; no dynamic temperature or functional consumer qualification. No TPS or VBAT histories established by these seven fields. Original archive absent in current mounted files, title searches returned no results, and canonical suite tree contains reports rather than that original ZIP. No global absence claim. Required input: exact V9 ZIP (or verified original complete result and observer export with manifest/source identities). Do not rerun V5/V9 or fabricate missing records.

## SBEC3 primary evidence reuse

Direct read-only Python ZIP/CSV analysis of five existing owner archives, CRC PASS and 46/46 manifest SHA-256 comparisons PASS. No code executed from archives. All use 05269854, owner-reported ROM SHA-256 aef58a611d4fe4981ef8846fc9ee0b1cb2e42e81b0bdde9223c9cf73cc42ae38, source c1c27611af370f5a1e6a0342215c2caac6e066d6, fixture blob 095e72114092887429cb8c0abbbee068cd15514f, WSL2 Python 3.14.4 per intake reports. Underlying ROM/dependencies not supplied for independent rehash.

| Existing archive | Independently recalculated SHA-256 | Scope |
|---|---|---|
|07_TCC38_20261213_031706_295192.zip|d419e1e8af996c68dcbc1f374b61cfb7ce583c887a1433f844137544ea223a36|627 control entry/exit pairs|
|07_TCC41_20261213_035033_334092.zip|81f758b5e3991466a17913118be0dcff7a2b3c069027b8e61fa26d9ee6bd495c|502 control entry/exit pairs|
|07_IAC_REGULATION04_20261213_082615_890746.zip|19381ae0dbaa7e7b0f806307b641cc34c4367c9cb1e96e1161900ba91c8dd9b2|511 manager entries|
|07_TEMP_HISTORY02_20261213_084044_643906.zip|bfb6529230b643335e3d11cd2db77155c2871b2da9c4dab0a907e58d85746de0|302 manager/301 TCC entries|
|07_TEMP_HISTORY04_20261213_090349_946013.zip|c250f8098add1f75ff1b85f31b47722a4b3e6c6749a9a379c49ceea67f748417|720 manager/719 TCC entries|

New scoped inventory: all 2258 control entry and exit snapshots from TCC38/41 have VBAT224, live MAP95 with requested input77. TPS raw and working agree in every sampled control entry/exit; relative codes agree with the previously qualified baseline3 subtraction. Reuse established TPS checks, not additional independent coverage. The corrected battery byte is available at these snapshots, not an observed voltage acquisition or proof of a battery read within each call. Temperature traces show both working ECT and IAT at all 1022 manager and 1020 TCC entry snapshots: rising profile spans codes153..180 and153..168 respectively; falling profile spans153..219 and153..198, with every integer code in each span visible at both entry types. No causal output claim; consumer entry is not proof of actual first use. MAP manager profile uses raw stimulus77/55/95/77 and steady working95/74/112/95; earlier transfer result reused. No stitched single-session history across these runs.

## Representation and open paths

Re-read profiles/FCC_SBEC3_NOMINAL_SENSOR_UNIT_CROSSWALK_2026-12-06.md blob 56db6c48aa8d539cb6aef1282a559f33d9db1862, FCC_STOCK_F02_SENSOR_REPRESENTATION_2026-12-06.md blob 4c4dc01fc5041548c115887b501597be7bd4aa3a, FCC_SBEC3_SENSOR_UNIT_ASSIGNMENT_2026-12-06.md blob 0ca84200fafcecf1aca0994f8c366e8d39db1862; stock docs/en/05269854-calibration-units.md blob 856afeeef9680563e2d197b2449b15347fcc007e. Preserve FCC pressure count nominal 105/256 kPa/count and reference x/2.428 kPa; both representations may occur within one architecture, and neither proves live MAP producer-to-display identity. SBEC3 corrected VBAT byte and raw acquisition byte distinct; do not treat code224 as verified physical volts. TPS codes not physical angle. SBEC3 temperature encoding x-128 C conditional nominal representation, not physical calibration; do not infer exact FCC transfer from constant V9 snapshots.

| Channel | FCC V9/V10 documentary | SBEC3 existing model | Remaining gate |
|---|---|---|---|
|MAP|Two coordinates and sampled one-record lag|Variable input to working code and manager entry|FCC primary data reanalysis; actual consumer/lineage|
|TPS|Not in seven observed fields|Raw, working, relative at selected TCC entries|FCC ordinary working/relative history; SBEC3 learning/retention|
|VBAT|Not in seven observed fields|Corrected224 at selected control entries/returns|Raw to corrected dynamic history and actual consumer evidence|
|ECT/IAT|Constant unfiltered/working values|Dynamic range/raw/working and entry visibility in separate sessions|FCC dynamic observation; conversion age, actual first read|

Do not add historical snapshots, prior mathematical sweeps or reanalysed rows to independent coverage totals. Handoff to group01 and group11: use report references and exact scope; no XDF edits. Next independent Group07 gate if V9 remains unavailable is SBEC3 battery acquisition/working-value observation; original FCC archive still required before new V9 analysis. Physical DEFERRED. No firmware, calibration, emulator, diagnostic, CI, other group or shared register changes.
