# HC11-CORE-QUALIFICATION-04 — interrupt boundary arbitration and logical bus observations

2026-12-05. OPEN. Predecessor [phase 03](HC11_CORE_QUALIFICATION_03.md). Core blob unchanged: `acad736957aba8e1786c3b4f233a9c62a62699ea`. Generic synthetic CPU fixtures only.

Reference: [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), section 5.4, table 5-3, sections 5.5.1–5.5.3. Page images 85, 87, 89 reviewed. Section 5.6.2 consulted for STOP wake restrictions.

## Scope and results

New standalone [boundary resolver](../tools/hc11_boundary_arbitration.mjs) takes a snapshot of locally enabled pending groups (15 maskable sources and XIRQ), PSEL, CCR and IRQ deferral. Default priority and promotion of one maskable group follow the documented E-family mapping; reserved PSEL 5 defaults to IRQ. Adapter invokes the generic CPU admission API and accounts for STOP restrictions at the boundary. It does not replace existing FCC scheduling.

| Runner | Cases | Checks | Failed assertions |
|---|---:|---:|---:|
| [verify_hc11_boundary_arbitration.mjs](../tools/verify_hc11_boundary_arbitration.mjs) | 8388608 | 8388613 | 0 |
| [verify_hc11_boundary_service.mjs](../tools/verify_hc11_boundary_service.mjs) | 26112 | 98688 | 0 |
| [verify_hc11_logical_bus_order.mjs](../tools/verify_hc11_logical_bus_order.mjs) | 1876 | 9212 | 0 |
| Total | 8416596 | 8496513 | 0 |

Exhaustive resolver matrix: all 65536 pending masks, all 16 PSEL values, all four I/X combinations and two deferral states; five invalid-input checks. Adapter: all unordered source pairs with repetition, all PSEL and I/X masks in RUN, WAIT and STOP. Logical callback matrix checks 16-bit word transfer order and wrap, stack byte order, RTI and canaries/context. Initial fixture overlap at 7FFF/8000 was corrected to 7FFE/7FFF; initial aborted run excluded.

## Confirmed open discrepancy

In 1792 IRQ trace scenarios, vector reads precede frame writes because enterInterrupt prevalidates the destination. Documented architectural order is frame stack, masks, then vector fetch. The separate order discrepancy is not a failed numerical assertion in the logical transfer test, and must not be interpreted as architectural PASS. Do not claim bus-cycle accuracy. No core changes this pass.

## Remaining gates

- Resolver takes a snapshot of locally enabled pending sources; no local peripheral flag or priority sampling during stack writes, no reset arbitration, no pin-level timing.
- STOP adapter uses an explicit masked-XIRQ wake policy; simultaneous wake events and oscillator restart not independently qualified at physical level.
- Logical callback trace is not a physical bus waveform. IRQ target prevalidation currently emits vector reads before stack writes, unlike documented architectural order. This is tracked, not counted as passed conformance.
- Illegal opcode trap timing and special TEST remain open; strict fail-fast behavior retained.
- Tests executed as function bodies in session JavaScript, not standalone native CLI. Prior 17-suite regression not rerun; core blob unchanged. Historical pinned manifests unchanged.
- Synthetic CPU only; no production firmware or hardware execution.

RAM-OWNERSHIP-49 remains paused 30/42; 37 potential ROM bytes unqualified. No production firmware, ASM, FLASH, calibration, XDF, CI or hardware changes. [Machine-readable record](HC11_CORE_QUALIFICATION_04.json).
