# HC11-82 — consolidated recent instruction campaign regression

2026-12-05. All eight published synthetic CPU test scripts replayed against the same immutable repository snapshot 473e1f537acab242a52efd81db696499301d1e68, core blob ab66b128d0b6ef3e836623676fa70b05c731e812.

| Campaign | Encodings | Assertions | Test blob |
|---|---:|---:|---|
| 69 | 20 | 5430670 | a2a95b82a9ede38c4a63d6c13252565f3d92a53d |
| 72 | 58 | 47989760 | 81a88097e3cc3e670d841a5162480314bc7544d0 |
| 74 | 103 | 86918656 | cf724f74ae9883920f8b229d045bd0204da5ae20 |
| 77 | 4 | 33341427 | b5f7617086549b2290556abe5c252df1ffe4489d |
| 78 | 64 | 88748032 | d4c422f29ed40b161fa6a8091402ed371490a326 |
| 79 | 40 | 45559296 | 12d619cc38f7040523dead5000d1de121173769f |
| 80 | 14 | 3618816 | 464a68813b676254807a3718c5fde01e97491e58 |
| 81 | 4 | 38400 | 01f7a63137873c745b30ca84be9d2f2d7f9591b7 |
| Total | 307 | 311645057 | PASS |

Execution: fetched exact test bodies and core function bodies in V8, with module import/export declarations removed and console output replaced with return; HC11-69 file read and assertions replaced by fetched reference text and equivalent assertion adapter. All eight returned the previously recorded totals. This is a consolidated repeat regression of these eight campaigns, not the entire repository suite and not direct Node module execution.

Independent reconstruction of campaign opcode sets compared to the 307-entry HC11-67 timing inventory (blob d2f7df44b7a3dc4662ef0105fda2c380391751b4): 307 distinct, zero duplicate assignments, zero missing and zero extra. Coverage is at the specific depth stated in each campaign report; not exhaustive combinations of all machine states. Assertion count includes 1024 timing comparisons; 311644033 excluding those repeated comparisons. Do not add consolidated replay totals to historical unique counts.

## Remaining
- Direct Node CLI module regression, full existing repository manifest suite and global historical evidence reconciliation.
- Comprehensive address/bus/peripheral and interrupt/reset/wakeup qualification remains separate from instruction encoding coverage.
- Physical qualification deferred in TODO; no production firmware, calibration, core, CI or hardware changes made by this pass.
