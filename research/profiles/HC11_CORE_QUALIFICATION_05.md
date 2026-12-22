# HC11-CORE-QUALIFICATION-05 — frame and vector callback ordering

2026-12-05. OPEN. Predecessor [phase 04](HC11_CORE_QUALIFICATION_04.md). Generic synthetic CPU only. Baseline `acad736957aba8e1786c3b4f233a9c62a62699ea`; final `ab66b128d0b6ef3e836623676fa70b05c731e812`.

Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), §5.5.1–5.5.3, table 5-5 and figure 5-5, printed pages 88, 89, 92. Page images reviewed.

## Correction

[Core commit](https://github.com/DDex89/ECU-Test-Bench/commit/fc18ff0caa9a59a9e17a3721264d15e95a51d930) implements silent fixture preflight, complete frame write, CCR mask update, then observable vector byte reads. WAIT resumes without a second stack frame. IRQ/XIRQ/SWI covered in architectural mode. Legacy default retained.

## Evidence

[New test](../tools/verify_hc11_frame_order.mjs) verifies exact logical callbacks, values, CCR at each callback, entry cycles, RTI and three protective preflight failures. 4355 scenarios/20483 assertions PASS. Old core negative control detects wrong callback order. One positive SWI stack configuration overlaps the protected vector and is excluded; aborted preliminary run not counted.

Previous phase-04 logical bus matrix: 1792 vector-before-frame observations on baseline, zero on final core.

| Set | Cases | Checks |
|---|---:|---:|
| Previous 17 suites, repeated | 28229424 | 128435507 |
| Phase 04 three suites, repeated | 8416596 | 8496513 |
| New frame-order suite | 4355 | 20483 |
| Final 21-suite replay | 36650375 | 136952503 |

Zero failed assertions. Separate division replay 9760 cases/19688 assertions, 2499 undefined remainder cases, not included above. Repeated matrices not additional independent coverage.

## Remaining gates and limits

- Architectural order fixed in cpuOnly/architecturalIRQ configurations; legacy defaults intentionally remain unchanged.
- Static preflight requires both vector bytes and raw destination in verified fixture ranges; frame writes into ROM rejected before any IRQ bus callbacks. If peripheral callbacks change actual destination to invalid after preflight, exception occurs after frame and mask updates; not transactional rollback.
- Logical callback ordering is not a physical E-cycle schedule. No dummy access model, late interrupt arbitration or physical timing proof.
- Illegal Opcode Trap and TEST special mode remain unimplemented; fail-fast behavior unchanged.
- All tests executed in session JS with published function bodies. The first replay reached tool-call limit after 18 suites; remaining three and separate division ran in another invocation on the same blob. Standalone Node CLI and full native peripheral integration not run. Historical manifest pins unchanged.
- One positive SWI stack configuration overlaps protected vector and was excluded; aborted preliminary run not counted.

RAM-OWNERSHIP-49 paused 30/42; 37 potential ROM bytes unqualified. No production ROM execution or change to firmware, ASM, FLASH, calibration, XDF, CI or hardware. [JSON evidence](HC11_CORE_QUALIFICATION_05.json).
