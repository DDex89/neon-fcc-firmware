# FCC Stock S01 — SCI-SCOPE-53 configuration boundary and scope decision

2026-12-05. Preflight bench pin 91448dac4161d81602cdf2308756bfc003d9628d. Canonical Markdown/JSON register, F04 and FCC references checked; previous SCI-WORD-52 retained. Separate Spark and CPU16 work unchanged.

## Scope decision
Reviewed [M68HC11E Family Data Sheet Rev.5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), printed pp.107,110–112 (page images). 8N1 character-level operation is the current bench model baseline. Nine-bit word reference exists separately (SCI-WORD-52); its integration, WAKE/RWU, SBK, interrupt arbitration, and electrical sampling are not covered by the baseline. Prioritize reset and ordinary bench lifecycle requirements rather than implementing every optional HC11 mode. Deferred capabilities are not proved unnecessary for any stock ROM. Reopen when an ordinary-operation requirement or independent hardware evidence establishes a need. No target firmware source or runtime reachability analysis in this pass.

## Test
[Test](../tools/test_fcc_sci_scope.mjs), commit b13d99b6c3f911adcc7738bf4e09a6f242acd336, blob 7573574c216407f834a6a26ee1da9f61ba0c6bb9. Enumerates 256 byte settings for each of two control registers in a fresh generic model at default BAUD, plus 32 local reset configurations. 512 configuration cases: five accepted register/value pairs, 507 rejected; verifies accepted readback and enables, unchanged snapshots on rejected configuration, reset time and selected registers. 1194/1194 assertions pass in equivalent JS execution; exact saved sources refetched and rerun, same count. No native Node execution for new test: Node v22.16.0 present in current container, previous local source bundle absent. Prior native results retained as historical evidence, not repeated. No new claims of electrical or real silicon behavior. These guards deliberately reject unsupported register values; actual hardware semantics differ, including reserved-bit writes. Register test counts are not independent hardware trials.
Dependencies at preflight: timed 2a86046bf607bb2b348b8bd9437e3a7e19cf861c; TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e; RX 956ea1b8f6529479dcd665aada957b04b35f6449; composed 9d215e1e6b6c121282e8c79755379eb9d880a97f. No model changes. Previous 14-module runner unchanged.

## Next
Prioritize generic RESET evidence and ordinary bench requirements; optional modes deferred, not closed. Hardware reset, actual firmware operation and physical qualification remain open. S01/F04 OPEN. No stock ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
