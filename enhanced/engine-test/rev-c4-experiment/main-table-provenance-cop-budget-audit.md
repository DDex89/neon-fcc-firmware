# Main lookup provenance and COP CPU budget — 2026-12-04

Scope: executed selected JS cores against C3 with checked old-byte C4
and DTC cursor overlays, checksum adjusted. No independent SHA or Node
CLI run, full opcode execution, hardware or CI. Existing nominal opcode
table and structural branch overapproximations inherited. No firmware
or calibration change.

## Lookup refinements

audit_main_table_provenance_cfg.mjs
(0768a334663cf77bdad7ef15a8dd1a55afe0ec89).
23 newly resolved call sites: 17 selected local X-only CFG traces
with explicit entry/exit assumptions, 5 stack-helper outputs verified
against C4 bytes, 1 A73C helper called from two PTU paths (4 tables).
8448 input/table fixtures, no out-of-range index in selected model,
strictly increasing axes. Two cruise sites F7BF/F7CE remained open
due to signature address F757 (actual F759); not used for refinement.
Remaining unknown sites F7BF,F7CE,DDA7,B583,DC8D. Preliminary main
upper 5663973 cycles, not physical normal timing.

audit_main_remaining_table_provenance_cfg.mjs
(5dccd149478bffc29be340ef8a55d73f20aec5b6).
Correct F759 anchor, resolve F7BF X from CA03/C9ED, F7CE X from
C9F8/C9E2 stored at Temp2 (scratch preservation assumption).
F62E does not change X. B583 and DC8D from selected 7825 caller
X=BEBA (4 points); FF2E saves/restores X, B5D7 tail retains X.
DDA7 early-return tail receives BBBE/BBC9/BBD4 (each 2 points)
from three direct DD76 callers. Raw direct-call inventory/source
review and byte anchors, not exhaustive proof against indirect
entries or asynchronously corrupted RAM.
27 call sites + 1 tail, 10752 input/table fixtures, all nonzero
counts 1..9, strictly increasing axes; no index mismatch/outside
for selected abstract lookup progression. Not full interpolation
arithmetic, scratch lifetime or whole-program incoming-edge proof.
No remaining generic FA9D count fallback *reported by this selected
idle-DRB CFG*. Existing immediate-pointer premise retained. RAM table
0101 and active diagnostic/shutdown paths not generally qualified.

## Conditional main bounds

Key-on, no active DRB, healthy ADC/SCI, valid sentinel and table
pointers, prior loop/scratch invariants. All 55 direct calls structurally
closed. Main 6514..93895 E cycles (3.257..46.9475ms @2MHz), excl
caller, pacing, dispatch, selected subloop and external interrupts.
Previous 30161742-cycle envelope removed from selected scenario;
not firmware acceleration. Upper still combines mutually exclusive
maxima, generic B3EA count and error reset scan bounds; not a
realistic operating WCET, lower not necessarily attainable.
Largest call upper envelopes:
76A1 16919; A74B 13304; 3514 8626; 5C2F 8228; F05E 4397;
72F8 3888; 5F3B 3775; 58A1 3391; E4F7 3224; 6632 2958;
1A1F 2752; 5E95 2004 E cycles.
Subloop F remains 994..13196 cycles (0.497..6.598ms) conditional;
TrapCause/sensor/trap, scratch and IRQ mask qualification open.

## COP CPU intervals
audit_main_cop_cpu_budget.mjs
(31fce717151531be2f9ec198f20a610d7f9341a1).
Linear top-level MainSubLoop machine-code path summed with call
bounds, agrees with root summary. Instruction-end checkpoint
timings, first AA at 92E3, second AA in FBD5 helper from 9348.
| Interval | Min / max E cycles | Min / max ms at 2MHz |
|---|---:|---:|
| entry to first AA |144/144|0.072/0.072|
| first AA to second AA |2956/46165|1.478/23.0825|
| second AA to main RTS |3414/47586|1.707/23.793|
| second AA to F AA (dispatch included) |3676/47848|1.838/23.924|
| second AA to H AA (longest dispatcher path) |3718/47890|1.859/23.945|
| F AA to F RTS |894/13096|0.447/6.548|
CPU time only; real elapsed gaps can grow with interrupt service,
pacing and event correlation. No-subloop path / next-pass pacing,
subloop-to-next-main kick, COP and P0 interleavings, actual HPRIO
I-state, external watchdog and COP enable remain open. Internal
minimum 131072 E cycles (65.536ms), not a guarantee of safety.
Main structural upper exceeds nominal 21504 E cycle pacing slot;
does not prove missed deadlines because path maxima are uncorrelated.

## Next
Refine dominant actual B3EA column counts, 3D incoming pointers and
mode-specific path correlations; reduce broad diagnostic fault
scan, error reset and sentinel assumptions. Complete F trap state
and mask timing (required). Then CPU demand vs IRQ service with
actual mask events, main pacing and COP sequence, active DRB/key-off
separation, DTC atomic/packet, full latest-image regression.
No ROM/OEM/calibration, guards, AIS/RPM, CI or BIN/XDF changes.
