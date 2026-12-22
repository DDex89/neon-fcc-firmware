# HC11-CORE-QUALIFICATION-03 — interrupt boundaries, CPU reset, timed helpers

2026-12-05. **OPEN.** Predecessor [HC11-CORE-QUALIFICATION-02](HC11_CORE_QUALIFICATION_02.md). Baseline `4d568611acb7cb3bb6daad77ec1dae51f8f8e60e`; final `acad736957aba8e1786c3b4f233a9c62a62699ea`. Generic synthetic CPU tests only.

## Reference and changes

- [M68HC11 Reference Manual Rev. 6.1](https://www.nxp.com/docs/en/reference-manual/M68HC11RM.pdf), §5.7.2, printed p.192. CLI/TAP clearing I delays maskable interrupt recognition until the following instruction; RTI clearing I does not create another boundary delay. Page image reviewed.
- [M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), §5.3.1 p.83 and §5.5.3 p.89. Page images reviewed. CPU reset vector selected by cause; S/X/I set; other register values indeterminate; three cycles from post-start reset boundary.

- [e926dd31](https://github.com/DDex89/ECU-Test-Bench/commit/e926dd319330d0cb61cb514d90919785cf17a88b): Deferred maskable interrupt admission after CLI/TAP I transition; RTI no added delay. CPU-only reset vector and explicit indeterminate-register seed contract.
- [338a38a8](https://github.com/DDex89/ECU-Test-Bench/commit/338a38a80f8f9069025ff473950bd8b3007a00da): CPU-only and opt-in helper paths use tick; timed legacy irq uses enterInterrupt; unchanged default legacy mode.

The normal-mode reset causes external/POR, clock monitor, COP use three vector addresses. The test supplies every unspecified register seed, not a claimed power-up value. Reset clears the deferred IRQ and WAIT/STOP state. Legacy fixture defaults remain unchanged; cpuOnly and architecturalIRQ use delayed maskable admission, and cpuOnly/architecturalIRQ/timedHelpers use timed execution. Generic reset does not initialize peripherals. This is a boundary-level model, not an oscillator or bus waveform model.

## Tests

| Suite | Cases | Checks | Failures |
|---|---:|---:|---:|
| [verify_hc11_irq_reset_boundary.mjs](../tools/verify_hc11_irq_reset_boundary.mjs) | 22144 | 145923 | 0 |
| [verify_hc11_timed_helpers.mjs](../tools/verify_hc11_timed_helpers.mjs) | 1793 | 6403 | 0 |
| New | 23937 | 152326 | 0 |
| Prior 15 suites repeated | 28205487 | 128283181 | 0 |
| Final 17-suite replay | 28229424 | 128435507 | 0 |

CLI/TAP paired with NOP/SEI/WAI/TAP/CLI across all 256 initial CCR values and seven A values; RTI immediate re-admission; 4 reset causes x 4 prior instruction/power states x 256 seeds; invalid reset seed/cause guards. Timed helper parity versus tick across four fixture configurations and all CCR seeds, legacy IRQ return/cycle policy and CLI deferral across slice boundaries. Separate existing division replay 9760 cases/19688 assertions, 2499 undefined remainder cases; not included in totals. Counts are executions, not independent unique states; repeat candidates not added again.

## Open gates

- IRQ admission modeled at instruction boundaries, not physical sampling phase, late priority resolution or arbitration. Caller retains pending sources.
- resetCPU is CPU-only, post-oscillator-start reset contract; new cycle epoch begins at three E cycles, register seeds are explicit, RAM preserved as fixture policy, peripheral reset not implied.
- timedHelpers opt-in for legacy fixtures; default legacy untimed behavior deliberately preserved. Synthetic return sentinel push not counted as an instruction.
- Illegal-opcode trap still fail-fast; documented return-address and frame behavior reviewed, timing and implementation pending. TEST special mode not implemented.
- Session JS function bodies executed; standalone Node CLI/full native pinned integration suite not run. Old manifest pins unchanged.
- No production ECU ROM execution or physical qualification.

RAM-OWNERSHIP-49 remains paused 30/42; 37 potential ROM bytes not qualified. No change to production firmware, ASM, FLASH, calibration, XDF, CI or hardware. [JSON](HC11_CORE_QUALIFICATION_03.json).
