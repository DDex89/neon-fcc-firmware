# FCC Stock S01 — SCI-CONFORMANCE-46 / SCI-NATIVE-47

2026-12-05. Follow-up to [SCI-LIFECYCLE-45](FCC_STOCK_S01_SCI_LIFECYCLE.md) and [SCI-REGRESSION-44](FCC_STOCK_S01_SCI_REGRESSION.md). Current canonical register, JSON, F04 worklist and FCC references checked. Preflight bench pin da327c3e53e0d2f51f296736745ab812927c6a8c. Parallel CPU16 MAIN-34 and FCC-C4 Spark work are separate lanes. No stock code, production firmware or existing model changes.

## SCI-CONFORMANCE-46
Primary reference: [Freescale M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), pp.109,111–115, sections 7.6–7.7.5, Table 7-1. Read actual page images. The 32 classic BAUD settings in the model match the independent rounded 2 MHz bus-frequency table. SCR[2:0] is unaffected by reset. SCSR receive flags use status-then-data clearing; IDLE must see new line activity before reassertion. FE is set with RDRF and inhibits new transfers until cleared; overrun retains the previous byte. These facts are consistent with the selected model contract, not proof of all hardware behavior. The prose descriptions contain apparent typographical errors for NF clearing on p.109 and TDRE empty value on p.112; prefer the explicit per-flag semantics and block diagrams rather than duplicating those errors. E20-only prescaler and test bits are outside the classic subset; 224 rejected byte values are model guards, not silicon behavior. RWU, SBK, ninth-bit mode, precise physical sampling, full hardware RESET, SCI IRQ and active-transfer BAUD changes remain outside the model.

New native standalone test: 1120 assertions including 32 independent rounded BAUD comparisons, 224 unsupported-byte guards, 96 clean synthetic cases (32 rates x 3 time origins), 9 assertions each including partition invariance and local reset. All pass. No diagnostic traffic, ROM, electrical timing or new firmware evidence. [Test](../tools/test_fcc_sci_conformance.mjs), commit ca97412f638bce1ba0ab0b90b71c3e6d2438205d, Git blob a487b8b171052155356b9d3f563dbb61ededcb85.

## SCI-NATIVE-47
[Runner](../tools/run_fcc_sci_regression.mjs), commit 829c4016d16a25b304ac28606f12295bee601ce9, Git blob 4b105c744a1cce644bf398ba8380ec2c761b9506. All 21 existing file identities in its manifest were re-read at the preflight pin and match. New test and runner were read back and their Git blob hashes match the local tested files exactly.

The runner preflights every requested file against the pinned Git blob SHA-1 (including byte length and blob header), then runs each standalone Node process, requires zero exit and expected assertion count. Default full-synthetic mode specifies 12 modules/22 files, expected 163033 assertions; this full mode has not executed. Explicit peripheral-only mode runs eight modules/14 files. Node v22.16.0, locally available exact previous source copies plus new test, all eight subprocesses exit 0; 51649 assertions including 50529 repeated prior assertions and 1120 new assertions. Three negative runner controls (missing dependency, invalid option, hash mismatch in a disposable copy) each exit 1; no claim that they add ECU coverage. Direct git ls-remote failed DNS; the four integration modules' native dependencies are absent in the local copy. Default mode correctly fails preflight rather than silently reporting partial success.

For a checkout of the published files, run from repository root:
```
node tools/run_fcc_sci_regression.mjs
node tools/run_fcc_sci_regression.mjs --peripheral
```
Do not refresh expected hashes without reviewing source changes. No CI modified or launched.

## Remaining
Native full-synthetic integration suite, hardware-specific SCI semantics, actual ECU reset, ordinary stable firmware operation and physical validation remain open. Existing stock firmware evidence unchanged. F04/S01 OPEN. No original ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
