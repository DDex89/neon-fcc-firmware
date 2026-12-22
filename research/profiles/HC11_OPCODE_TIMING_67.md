# HC11-66 / HC11-67 — normal-mode opcode timing inventory

2026-12-05. Source: tools/verify_fcc_binary_isr.mjs, main at retrieval, blob 32e947a61734a7db2262e43d8632e50e9c6f7427. CLV/SEV handlers now present in shared source; historical HC11-65 report and TODO describe an earlier candidate state. Do not infer that the complete candidate regression was run.

Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), Table 4-2, printed pp. 72–78 (all seven page images reviewed). Alias mnemonics counted once. TEST 00 is special test-mode only and excluded. WAI initial cost is 12, excluding waiting and vector fetch.

## Native isolated timing check

The instructionCycles function was transcribed into a standalone Node.js input. Length 2119 characters and rolling unsigned 32-bit hash (multiply by 31, add code unit, initial 0) 3365274984 matched the function fetched via GitHub; this is not a cryptographic identity check. Reference encodings and E-cycle values were independently reconstructed from instruction families. Node v22.16.0 executed the function for each of 256 values in each of four pages. Unsupported values were compared as null.

| Page | Valid | Rejected | Mismatches |
|---|---:|---:|---:|
| 00 | 232 | 24 | 0 |
| 18 | 64 | 192 | 0 |
| 1A | 7 | 249 | 0 |
| CD | 4 | 252 | 0 |
| Total | 307 | 717 | 0 |

1024/1024 comparisons passed. This is isolated decoder evidence, not full machine execution, and is not added to prior CPU semantic assertion totals until registry reconciliation.

## Reference timing map

Hexadecimal opcodes, grouped by page and decimal E-cycle count. Every omitted pair is rejected within the normal-mode timing API.

```
00/2: 01 06 07 0A 0B 0C 0D 0E 0F 10 11 16 17 19 1B 40 43 44 46 47 48 49 4A 4C 4D 4F 50 53 54 56 57 58 59 5A 5C 5D 5F 80 81 82 84 85 86 88 89 8A 8B C0 C1 C2 C4 C5 C6 C8 C9 CA CB CF
00/3: 04 05 08 09 20 21 22 23 24 25 26 27 28 29 2A 2B 2C 2D 2E 2F 30 31 34 35 36 37 3A 6E 7E 8E 8F 90 91 92 94 95 96 97 98 99 9A 9B CC CE D0 D1 D2 D4 D5 D6 D7 D8 D9 DA DB
00/4: 32 33 3C 83 8C 9E 9F A0 A1 A2 A4 A5 A6 A7 A8 A9 AA AB B0 B1 B2 B4 B5 B6 B7 B8 B9 BA BB C3 DC DD DE DF E0 E1 E2 E4 E5 E6 E7 E8 E9 EA EB F0 F1 F2 F4 F5 F6 F7 F8 F9 FA FB
00/5: 38 39 93 9C 9D AE AF BE BF D3 EC ED EE EF FC FD FE FF
00/6: 12 13 14 15 60 63 64 66 67 68 69 6A 6C 6D 6F 70 73 74 76 77 78 79 7A 7C 7D 7F 8D A3 AC AD B3 BC BD E3 F3
00/7: 1C 1D 1E 1F
00/10: 3D
00/12: 3B 3E
00/14: 3F
00/41: 02 03
18/4: 08 09 30 35 3A 6E 8F CE
18/5: 3C 8C A0 A1 A2 A4 A5 A6 A7 A8 A9 AA AB DE DF E0 E1 E2 E4 E5 E6 E7 E8 E9 EA EB
18/6: 38 9C AE AF EC ED EE EF FE FF
18/7: 60 63 64 66 67 68 69 6A 6C 6D 6F A3 AC AD BC E3
18/8: 1C 1D 1E 1F
1A/5: 83
1A/6: 93 EE EF
1A/7: A3 AC B3
CD/6: EE EF
CD/7: A3 AC
```

## Remaining work

Direct import regression of the current full core, semantic execution coverage, operand and CCR conformance, invalid instruction behavior, bus-level timing, and full manifest reconciliation remain separate. No changes to production firmware, calibration, CI, hardware, or CPU source in this pass. Physical qualification remains deferred.
