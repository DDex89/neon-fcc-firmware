# FCC full-phase completion of selected isolated scenarios

2026-12-03. Added ROR extended, ASRB and COMB. Exhaustive 256 operands × 2 incoming carry states × 3 instructions: 1536 checks. Total opcode checks 1595; prior ISR assertions 4783. All 8 selected phase cases reach RTI (Phase 3: 816 instructions). These are synthetic independent initial RAM states and ideal timer; no assertion of physical injector width or actual engine operation. Node CLI and CI not run; JS runtime checks passed. Next: shared RAM and timer across actual CKP/CMP sequence without synthetic phase boundary.
