# FCC Stock S01 — RESET-CONTRACT-55 opt-in synthetic initialization contract

2026-12-05. Preflight bench pin 1036ca7231ca1208773919311e200a8ce855280c; current F04 worklist and JSON register checked. Follow-up to RESET-CONFORMANCE-54. Repository is source of truth. Eight local core/model/audit identities matched the pinned Git blobs before execution. Existing models, core, timer, and previous tests unchanged.

## Scope and reference
[M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), printed pp.83–85,113,123 (page images reviewed). Section 5.3.1 defines S/X/I after reset, other CPU state is indeterminate; §5.3.2 specifies INIT=01h; Fig.8-3 specifies SPCR reset-defined bits [7:2]=000001, SPR bits unaffected. §5.3.7 and Fig.7-7 differ for BAUD; both explicit alternatives retained as host conventions, not classified as actual POR versus warm reset. No automatic cause inference.

## New evidence
[Test and isolated contract](../tools/test_fcc_synthetic_reset_contract.mjs), commit 95d0165a37329f816de6feab746d02dbe99d5843, Git blob c34647404ba5f5470034b3eb07b5f2c930e31e6e matches actual local tested source. Opt-in contract constructs a selected fresh synthetic snapshot with explicit CCR seed, preserved/seeded SPR bits and selected BAUD policy (summary fixed 04h or retain SCR). INIT and SPCR are backing bytes only, not relocation or SPI behavior. No existing caller changed. Fresh generic CPU fixture contains only NOP execution and dummy dispatch metadata; no stock ROM, physical reset, firmware session or external I/O.

Native Node v22.16.0: 2048 cases (four timer configurations x32 prior BAUD values x4 SPR values x2 explicit BAUD policies x2 CCR seeds), 28 grouped checks per case plus four invalid argument guards =57348/57348 assertions. Selected 21 earlier reset snapshot expectations plus explicit mask/retention policies and shared clocks at initialization and after one NOP. No claim that the 2048 cases represent different physical devices or reset causes. SHA256 JSON stdout ca3bfabe8d91e0fefc76426e2c2b0ea38aad9f45a1c61b83251e138e8c12eb42.

Pinned dependency blobs: CPU 5999dce85a74501bb8c99e82fd85ebedbcf558df; timer a30cabead19ac4fc55d1756657acc53db28f42d8; bridge 80af4f88336555e1179d964e2de3b5c0e5e20f6f; composed 9d215e1e6b6c121282e8c79755379eb9d880a97f; timed 2a86046bf607bb2b348b8bd9437e3a7e19cf861c; TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e; RX 956ea1b8f6529479dcd665aada957b04b35f6449; prior audit 31a7c99d951332fd1ac257e37d0f53bc5a8d195a.

## Native regression
Re-ran unchanged extended pinned runner (311257 assertions,25 verified inputs,14 modules), word registers (221408) and scope (1194) in native Node, all exit0. JSON stdout SHA256 values match RESET-CONFORMANCE-54 exactly. Existing 533859 assertions are repeated, not new coverage; plus 57348 new assertions =591207 selected native assertions in this pass across four invocations. The 84 historical reset comparisons are separate. New test standalone; pinned runners unchanged. Node test commands from checkout: node tools/test_fcc_synthetic_reset_contract.mjs; node tools/run_fcc_sci_regression_extended.mjs.

## Remaining
All three selected initialization discrepancies resolved only in the opt-in fixture contract. Existing CPU.start default, register relocation, SPI peripheral, complete CPU/MCU reset transition, reset cause, RAM/board retention and actual firmware operation remain unqualified. BAUD conflict remains explicitly unresolved. Next generic reset evidence inventory and host initialization integration scope; avoid counting more nominal matrices as ECU qualification. S01/F04 OPEN. No stock ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
