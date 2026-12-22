# HC11-80 / HC11-81 — ordinary stack, subroutine and control instruction conformance

2026-12-05. CPU-only synthetic programs. Reference: [M68HC11E Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), Table 4-2, printed pp. 73, 75–78, page images reviewed.

## Evidence
Core blob ab66b128d0b6ef3e836623676fa70b05c731e812. [Stack and calls test](../tools/test_hc11_stack_calls_80.mjs), commit a58a0ea845707f9011545b1f7360a2a57ca05acf, blob 464a68813b676254807a3718c5fde01e97491e58. [Control modes test](../tools/test_hc11_control_modes_81.mjs), commit 3559f325437c3425124be263c3c004d2a4530b73, blob 01f7a63137873c745b30ca84be9d2f2d7f9591b7. Both scripts fetched back with core pinned at respective publication commits and repeated in V8; identical totals. Import/export declarations removed, console output replaced with return; direct module CLI invocation not performed.

| Group | Encodings | Check groups | Assertions |
|---|---:|---:|---:|
| Ordinary push/pull | 8 | 293888 | 3526656 |
| Subroutine call/return | 6 | 7680 | 92160 |
| SWI/RTI | 2 | 1536 | 15360 |
| WAI entry and elapsed wait | 1 | 1536 | 15360 |
| STOP instruction | 1 | 768 | 7680 |
| Total | 18 | 305408 | 3657216 |

All passed; repeated runs not counted twice. Push/pull full source register ranges with selected CCR patterns plus boundary values crossed with all CCR and three ordinary stack locations. Subroutine round trips in all five call forms with all CCR and three stack locations; check ordinary register/stack restoration, adjacent sentinels and cycle totals. SWI/RTI normal round trip across all CCR and three stack locations, unchanged synthetic handler context. WAI initial transition and 100 elapsed E-cycles, STOP permission bit behavior. Check groups include elapsed waiting, not necessarily individual instruction executions. No external interrupt timing, arbitration, wakeup, reset, bus-level behavior, or physical qualification claim.

## Coverage
Recent campaigns HC11-69/72/74/77/78/79/80/81 collectively enumerate 307 distinct normal-mode opcode encodings at different depths of semantic coverage. This closes encoding-level campaign inventory, not complete architecture conformance. Earlier tests and cross-version evidence require reconciliation; full pinned regression, direct Node module invocation and comprehensive address/bus/peripheral/hardware qualification remain open. TEST special mode excluded. No changes to core, production firmware, calibrations, CI or hardware in this pass.
