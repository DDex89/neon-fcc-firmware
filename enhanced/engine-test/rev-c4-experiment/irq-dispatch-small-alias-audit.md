# IRQ dispatch state and small-vector index aliases — 2026-12-04

Scope: selected JS cores run on fetched C3 with old-byte-checked C4,
DTC cursor and temperature-sentinel overlays; checksum adjusted.
No independent SHA/Node CLI/full HC11 or peripheral simulation,
hardware or CI. No executable firmware or calibration edits.

## ISO dispatcher at 1AC4 (OC1)

audit_irq_dispatch_state_cfg.mjs (5f9e1f546d987f3ff3a9e5c419f7a3734d27afcd).
Byte-anchored 1ABA: X=1AC6, B=RAM[0486], ASLB, ABX, LDX 0,X,
JMP 0,X. 18 actual state entries at 1AC6..1AE9. No local range check.
Outer machine state exploration, independent branch outcomes and
selected Validate/Build call summaries for offset only:
323 (PC,state) states, all 18 states reachable from zero in
overapprox, all return offsets in 0..17.
| state | possible next states |
|---:|---|
|0|0,1|
|1|0,1,2|
|2|0,2,3|
|3|0,3,4|
|4|4,5|
|5|6|
|6|6,7|
|7|8|
|8|8,9|
|9|10|
|10|10,11|
|11|0,11,12|
|12|12,13|
|13|14|
|14|14,15|
|15|0,15,16|
|16|0,15,16,17|
|17|14,17|
All 256 offset values considered: 18 legal; 18 invalid values
128..145 alias legal table slots because ASLB truncates; other
220 invalid values address bytes beyond this state table.
Do not assert corrupt state is reachable, or add a guard without
review; preserve protocol behavior and separate safety from timing.

Reset byte anchor 8F1B: CLRB; TSX; DEX; STAB 0,X; CPX #0438;
BHI loop. With SP=04FF at top-level entry, clears 04FF..0438
(200 bytes), includes 0486. Actual SP/IRQ state and stack frame
integrity not independently traced here. Previous reset I-state
graph suggests masked until later ADC CLI; no new HPRIO conclusion.

audit_irq_diag_state_writers.mjs
(8e740460a88690d4fdc0643e651b501f320ca0e6):
29 direct writes to 0486 in expanded normal IRQ graph, all in
state machine; separate resolved ValidateRequest/BuildResponse
graphs contain no direct 0486 or F4..F8 writes. Indexed aliases
remain open. Hence 0..17 invariant conditional on no aliasing
writes/reentrancy/corrupted state, not whole-program proof.

## Additional indirect target sets

ISO service1/2 response jumps 1F46/1F60 resolved by ROM table
enumeration (1AEA..1B15, 22 slots; 1B16..1B31, 14 slots).
16 nonzero service1 targets in CONFIG2=80 (PID12 excluded);
10 nonzero service2 targets. Source ValidateRequest checks
PID range, nonzero pointer and configuration; validation-to-use
state lifetime still open. Includes actual modified PID0B target
FDDA rather than relying on OEM source target. B47A/B490/B4A1
include both B4A8/B4AC, based on B3CA/B437 signed/unsigned
header selection and saved routine pointer; complete stack alias
and alternate entry proof remains open. Conditional target sets,
not unconstrained indirect CFG proof.

Expanded OC1 1862 nodes (was830), 81 indexed write sites;
TIC1 2584 nodes (was2572), 124 indexed writes. All 10 normal
vectors now have no unresolved transfers in selected target-set
graph. No direct F4..F8 writes; direct 005B producers unchanged.
Do not use this to mark complete RAM preservation or timing.

## Small handlers indexed write qualification

audit_small_irq_index_alias.mjs (a1bd7f4afe07bff51764892e63bb0b8e79abaa8b).
Selected X provenance dataflow, follows both conditional paths,
invalidates X on unknown register-changing ops/call continuation,
rejects unknown base at write. All 14 indexed write instructions
in eight small normal vectors have known addresses and widths.
| vector | indexed sites | destinations |
|---|---:|---|
|PAI|1|1025|
|PAOV|1|1025|
|TOF|1|1025|
|OC5|4|1023,1020,101E..101F,1022|
|OC4|1|0403|
|OC3|4|1023,1020,101A..101B,1022|
|IC3|2|1025,1024|
|IC2|0|none|
No selected indexed overlap with F4..F8,005B,0486.
Not a full stack write or asynchronous hardware proof.
Two large handlers remain with 205 indexed sites (81+124,
counts by graph, possible shared instructions); next qualify
stack-owned scratch, fixed peripheral bases and table/RAM
pointer ranges. Full Temp3/4 invariant remains open.

## Next priorities
Complete OC1/TIC1 index alias and stack lifetime, especially
ISO buffer pointers, DTC and B47A stack-local data, C4 hooks.
Confirm HPRIO writer inventory/subsequent Main I-state, P0
COP/heartbeat interleavings and dynamic elapsed Main/F pacing.
Active DRB/shutdown, DTC atomicity, full regression and bench
remain open. No working ROM/OEM/calibration, AIS/RPM, CI or
published BIN/XDF changes. No 8000 RPM qualification.
