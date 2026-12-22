# HC11-CORE-QUALIFICATION-06 — reproducible synthetic regression and static decode classification

2026-12-05. OPEN. Predecessor [phase 05](HC11_CORE_QUALIFICATION_05.md). Core unchanged: `ab66b128d0b6ef3e836623676fa70b05c731e812`.

## Native runner

`node tools/run_hc11_synthetic_regression.mjs`

Fixed list of 22 synthetic-only runners, process exit and JSON checks, exact scenario/assertion counts, complete-set validation, zero failure assertions and specific capability, decode and bus-order guards. CPU and arbitration blob identities pinned; all suite identities recorded and checked unchanged during run. No production ROM input, network, CI changes or external I/O. Native subprocess wrapper has not been executed in the current environment.

## Results

| Suite group | Cases | Checks |
|---|---:|---:|
| Prior 21 replayed through contract | 36650375 | 136952503 |
| New static decoder matrix | 1024 | 1040 |
| Combined 22-suite evidence | 36651399 | 136953543 |
| Separate contract self-test | 19 | 19 |

Zero failed assertions. Previous 21 published bodies actually re-executed in two batches and validated by the contract; the new decoder was executed separately. Not a claim of a completed native CLI process run. Contract self-test includes 17 rejection cases and two positive cases, separately counted.

Static normal-mode classification over 1024 map positions: 307 documented instruction encodings, 714 reserved positions including TEST 00, three prefix-only positions. No reserved instruction execution added. Prior dynamic rejection count 713 deliberately excluded TEST and prefixes and remains unchanged. See [M68HC11E Rev 5.1 p.89](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf#page=89) and [M68HC11RM Rev 6.1 p.189](https://www.nxp.jp/docs/en/reference-manual/M68HC11RM.pdf#page=189). Page images inspected. Trap timing not asserted.

## Open gates

- All 21 prior function bodies replayed with actual result validation, then the static decoder suite executed and combined counts verified. The native child-process wrapper itself has not been executed in this environment.
- Only static normal-mode classification, not execution or timing of reserved opcodes. Hardware illegal-opcode trap and special TEST behavior remain open. No assumed exception cycle count introduced.
- Source identity checks pin CPU core and arbitration module; suite identities recorded before and after native run, rather than all individually pinned to historical blobs. Legacy peripheral integration and physical bus timing still open.
- No production ROM or hardware execution; prior firmware and CI unchanged.

RAM-OWNERSHIP-49 paused 30/42; 37 potential ROM bytes unqualified. Firmware, ASM, FLASH, calibrations, XDF, CI and hardware unchanged. [JSON](HC11_CORE_QUALIFICATION_06.json).
