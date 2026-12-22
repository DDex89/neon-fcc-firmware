# HC11-72 / HC11-73 — generic arithmetic qualification and repeat regression

2026-12-05. Synthetic CPU-only fixtures. Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), table 4-2, printed pp. 72–74, 77–78 (page images reviewed).

## Executed evidence and identities

Initial execution on core blob 9e21b2fd10375ae17fbbba3f67b58abb8e169d5b passed. The published test was fetched and rerun against the exact repository snapshot a3aa13ad1f1343258af3d1943df46dc0eafa363b, core blob acad736957aba8e1786c3b4f233a9c62a62699ea, test blob 81a88097e3cc3e670d841a5162480314bc7544d0. Parallel changes to main mean these identities, not a moving branch, define evidence.

Actual execution in V8 isolate of fetched core function bodies and published test body, with export/import declarations removed and final console output replaced by return. No direct Node CLI module import executed. Reproduction: node tools/test_hc11_add_sub_cmp_72.mjs.

| Family | Encodings | Cases | Assertions |
|---|---:|---:|---:|
| ADDA/B, SUBA/B, CMPA/B | 30 | 769536 | 7695360 |
| ADDD, SUBD, CPD, CPX, CPY | 25 | 3795200 | 37952000 |
| ABA, SBA, CBA | 3 | 234240 | 2342400 |
| Total | 58 | 4798976 | 47989760 |

All passed. For byte immediate and inherent arithmetic, all operand pairs are enumerated with a deterministic CCR pattern; all 256 CCR values are exercised for boundary operand pairs in every applicable mode. Word immediate: full 16-bit range against five representative values in both operand positions; boundary cross-product with all CCR values in each mode. Not an exhaustive 2^32 word operand-pair sweep. Check A/B/X/Y/SP, full CCR, PC, step count, E-cycles and source preservation. Independent signed-range arithmetic oracle; H only updated for byte addition. Synthetic addressing at fixed offsets, not exhaustive address-space qualification.

## Repeat regression on pinned snapshot

Published HC11-69 test blob a2a95b82a9ede38c4a63d6c13252565f3d92a53d, reference blob d2f7df44b7a3dc4662ef0105fda2c380391751b4; exact fetched bodies with import substitutions as in previous report. Timing 1024, smoke 614, illegal encoding 2856, ADC/SBC 5426176 assertions. Total repeat 5430670, all passed. Combined final snapshot executions 53420430 assertions, not global unique coverage. No full pinned regression or native module invocation claimed.

Next: logical/unary/shift families, addressing boundaries, stack/interrupt and full regression. No changes to core, production firmware, calibration, CI or hardware made in this pass. Physical qualification remains deferred.
