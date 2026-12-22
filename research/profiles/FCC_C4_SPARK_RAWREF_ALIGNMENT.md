# FCC C4 raw-reference operand alignment — 2026-12-05
ID FCC-C4/5007033/O2-SPARK-RAWREF-25. Extends RAWREF-24 (b7a15fbd0c351db14438db5b27563e0f8ae21da1). Preflight live MD 722340d8391b5399c48f70db9d239ceb7bdf9083; FCC head 294eb648ff809318bcbb66bb47d3352a15051899; Bench e926ce0699a0451c8fd778f391421dcae1af09d0; SBEC3 b12c2f011b1e59bdaaedb831ab3feca944de5eaa; ReCore main 1975dd0ef88b43f1c7d457f83590c8f5127e2a5c; DinoFuel ce54f4806472c6677e3f2e8a4868436e4fbe3031; Wiki f0bd33444b6e159f0e78d4b7d3893692dcfbb5cd. No new overlap in live register. Active ReCore branch not separately re-read in this pass. Stock-first separate.

## Reproducible structural alignment
Reconstructed C3 blob f17b24f3143d2059c68738b288a9c0f76b04d8e5 with checked 22 C4,3 DTC,8 sentinel words,2 ISO-Y overlay signatures and checksum adjustment; applied existing no-cave/neutral overlays through ownership runner blob ab438608bd3097aa49a27b762c5605f54826ec6c. Reused prior RAWREF-24 independently established hashes, not freshly SHA256 hashed. Manifest 44fbbcde14956a9993d7adee3c3883b80893d5c1, pointer_words f7eed7b56c1665a91ae5e0c5ad2262216dbc9ad8, code_seeds acab8e09cff3284c35af2c090f281b7163282de7. Executed existing JS decoder/survey core in session, instrumenting return to include successful decoded instructions and intersecting each two-byte source range with [pc,next). Reproduced 20879 visited nodes,20873 successful decoder positions,33 open, raw 1/3/63. Same decoder, independent alignment of raw sites, not independent CPU implementation or standalone CLI. No new native execution.

51/51 provisional sites aligned. 46 cross adjacent instruction boundaries; five lie wholly within bit-operation operands. No competing overlapping decoded instruction at any of these 51 sites in selected graph. The following is the full source-site to instruction-start map (hex; slash separates adjacent instructions; single is operand-contained):
```
14ad 14ac/14ae; 2570 256e/2571; 2576 2574/2577; 26a9 26a7/26aa; 26b1 26af/26b2
28df 28dd/28e0; 2ab0 2aae/2ab1; 2df0 2dee/2df1; 330b 3308/330c; 3b61 3b60/3b62
3bd6 3bd5/3bd7; 3d1c 3d1b/3d1d; 5290 528f/5291; 57a4 57a3/57a5; 57c9 57c7
62c3 62c2/62c4; 62fb 62fa/62fc; 631e 631d/631f; 6d71 6d6f/6d72; 7035 7033/7036
738a 7389/738b; 7396 7395/7397; 7432 7431/7433; 774e 774c/774f; 7e4b 7e4a/7e4c
7ed6 7ed5/7ed7; 810d 810c/810e; 8aa5 8aa2/8aa6; 8edb 8ed9/8edc; 8ee7 8ee4/8ee8
9a13 9a12; 9a78 9a77; 9aa4 9aa3; 9b62 9b61; a0f3 a0f2/a0f4
b03b b03a/b03c; b207 b206/b208; b540 b53d/b541; b563 b562/b564; b57e b57b/b57f
b593 b590/b594; b5b3 b5b2/b5b4; db0b db08/db0c; dc97 dc94/dc98; e82e e82d/e82f
f638 f637/f639; f676 f675/f677; fe50 fe4d/fe51; fe71 fe70/fe72; fe91 fe8e/fe92; fece fecd/fecf
```
57C7 1E 00 FF 1F = indexed BRSET mask/displacement; 9A12 14 FF 20 = direct BSET address/mask; 9A77 and 9AA3 13 FF 20 12 = direct BRCLR address/mask/displacement; 9B61 15 FF 20 = direct BCLR address/mask. None of these aligned fields is a 16-bit absolute target.

## Calibration source mapping and consumer scope
Parsed all org/dc.b/dc.w/dcb directives of src/cal/5007033.asm blob 5350e098bdc446bac4be744a656431bd654d4e51, ending exactly E229, zero unhandled directives. Address mapping identifies all 12 raw matches; quoted stock bytes at these sites equal prior exact candidate raw words. Source-site data role does not eliminate untraced computed readers or establish free space.
| Site | Source role and consumer |
|---|---|
| BC22 FF20 | TPSRT1 tail filler / MAPLM2 scalar; spark source 26_spark_advance.asm confirms Lookup4ByteTable and separate MAP comparison |
| BEB6 FF1E | BATOFF last x=255,y=30; 19_fuel_modifiers.asm PTELookupLatency and reset 22_reset_init.asm |
| C33A FF27 | byte after DECHYS scalar / LOTRPM scalar; 17_transient_start_fuel.asm confirms LOTRPM RPM comparison; filler ownership remains bounded |
| C4EE FF29 | MAPLIM/MAPDEC adjacent scalar values; 12_o2_closed_loop.asm MAPDEC comparison |
| C543 FF1F | DFRPMX last x=255,y=31; 18_fuel_cutoff_limiters.asm lookup indexed by Var_046F |
| C62F FF25 | TABLEc628 slope16 -219 at x=127; 10_idle_speed.asm L3E80 lookup with CoolantTemp |
| C6BB FF26 | ACCTBL signed slope16 -218 at x=120; 10_idle_speed.asm speed lookup |
| C838 FF1E | BARFLR tail filler / DCLMIN scalar; 10_idle_speed.asm baro lookup and independent floor comparison |
| CC85 FF20 | TABLEcc79 tail filler / LCC86 scalar; 33_map_diag_utils.asm RPM lookup and 20_crank_cam_fuel.asm separate comparison |
| CCB5 FF1F | separate LCCB5 byte and beginning LCCB6; 12_o2_closed_loop.asm L49C8 predecessor selects LCCB6 as table base; LCCB5 consumer unresolved |
| CE69 FF20 | RevLimitFrom0183 last x=255,y=32; 36_variable_rev_limit.asm Var_0183 lookup |
| CE72 FF24 | RevLimitFrom0183 tail filler / LCE73 scalar; same source separate A/C additive offset |
Five filler boundaries are not inferred to be usable space. CCB5 remains an explicit consumer gap; both byte labels established but no full indexed ownership. MAPLIM/DECHYS scalar consumer details may be reused from prior O2/transient audits, not newly proved in this pass.

## Remaining graph entries
021e:outside; 1ac4:ijmp; 1f46:ijmp; 1f60:ijmp; 25c2:icall; 2768:ijmp; 2840:ijmp; 2b91:icall; 2c78:icall; 2d2e:icall; 2db3:icall; 2e85:decode; 2fae:icall; 3e21:decode; 4215:icall; 4260:icall; 45f9:icall; 5144:ijmp; 554d:ijmp; 5943:ijmp; 597c:ijmp; 59b5:ijmp; 5a84:ijmp; 6cbd:icall; b47a:icall; b490:icall; b4a1:icall; e932:decode; e933:decode; e96a:decode; ea36:icall; ea84:icall; f0ae:ijmp.
Next classify decode/outside and indirect target provenance, CCB5 and filler readers; retain previous DRB/RAM046A and Spark validity/publication gates. 67/67 raw sites structurally categorized, not exhaustive allocation proof. No working firmware, calibrations, XDF, EEPROM, CI or hardware changes. No ROM output.
