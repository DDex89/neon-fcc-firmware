# C3 follow-up — RPM numerical finding, retained-RAM cadence and allocation audit

## Executed checks (2026-11-30)

Source image: published C3 BIN (60,928 bytes), Git blob
`f17b24f3143d2059c68738b288a9c0f76b04d8e5`. Executed actual selected
68HC11 opcodes in a separate JavaScript instruction interpreter, not
the repository Python script or a full peripheral simulator.

| Check | Result |
|---|---:|
| Repeated modifier passes, retaining RAM | 96 |
| Synthetic IRQ frames with MAP conversion at $84F9 and synthetic RPM word store | 144 |
| Fresh command writes permitted at $8050/$8CFB | 208 |
| Fresh command writes blocked | 80 |
| Explicit vacuum recovery checks | 48 PASS |
| Maximum observed selected stack use | 31 bytes |
| Edited-table RPM transitions with third published tuple | 76/96 |

The cadence test used 48 groups of three selected crank events,
two command-site checks per event, and a separate recovery pass per
group. No partial publication was observed at the sampled points.
This is not full vector dispatch, real elapsed time, physical injector
output, or worst-case stack coverage. The earlier 40-byte observed
stack result remains valid; 31 is specific to these fixtures.

Artificial monotone 2-point tables at $C2AB and $C510 were installed
only in the private emulated memory, using bytes
`02 00 00 01 00 FF FF` (adjacent padding available in this image).
No calibration file or BIN was edited. Example: BARO 130, MAP 40,
RPM high byte 0 -> 255 between BARRPM and AIRRPM. Published tuple
(base, slow, MAPFAC, extended mode):

- old: (272, 246, 241, 0)
- new: (272, 271, 241, 0)
- mixed: (272, 235, 241, 0), below both coherent endpoints.

This establishes a numerical defect under nonconstant calibration
fixtures, not a measured engine fueling error with the stock tables.
The repository Python regression now includes the edited-table
sweep; the Python version itself has not yet been executed.

## RAM findings — do not allocate $046B

A whole-ROM literal scan (not a disassembly proof) reveals:

- $FDDA: `B6 04 6B` (LDAA $046B), EnhancedObdMap0B.
- $FDFB: `F7 04 6B` (STAB $046B), EnhancedObdRefresh.
- `enhanced/build_map16.py` explicitly defines ObdMapKpa = $046B.
  This is an actual live collision for any proposed RPM allocation.
- ROM $E1AE/$E1B0/$E1B2 contain $046A/$046B/$046C in
  FastDataOutputAddressTableX, confirmed in src/cal/5007033.asm.
  src/code/02_charging_drb_ram.asm at L14B3 -> L14CC and L1551
  resolves these pointers and reads through X into SCDR.
  Thus $046A was already addressable indirectly through OEM DRB
  diagnostics. This read does not by itself prove a writer or collision,
  but the prior direct/local-index inventory is insufficient to claim
  the byte is unused. Document and investigate its legacy semantics.

Do not extend the snapshot into the adjacent byte. Before C4,
audit indirect writers, diagnostic pointer handling, reset and
retained RAM, and any existing enhanced allocations. Consider
a stack-owned snapshot only after proving its frame layout and
nested-interrupt bounds; no arbitrary new RAM allocation.

## Input ownership (direct source evidence; indexed writers still open)

| Field | Direct normal producer | C4 implication |
|---|---|---|
| MAP $8B / $464 | crank MAP conversion | snapshot already in C3, full 16-bit required for boost |
| RPM $7A/$7B | CrankMapRpmUpdate ($8565); ResetAverageValues_MM | snapshot as one word if needed; all three slow RPM reads must share one sample |
| RPMRescaledfor3D $97 | RescaleEngineRPM_MM in MainSubLoop | distinct main-loop generation; derive from same RPM if needed, not blindly copy |
| Coolant $90 / charge $91 | temperature sub-loop F, main-loop limp-in and reset | normally sequential, not automatically an ISR race; prove indirect writers |
| BARO $33 | SaveBaroPressure, main-loop/reset | validate physical and retained-reset trust separately |
| AfterStartEnrichmentTime $93 | CalculatePartThrottleEnrichmentAndLatency_MM | normally sequential |
| Decel factor $A4 | CalculatePartThrottleTransientFuel | normally sequential |
| Temp0 $F4/$F5 | main-loop scratch | crank normally uses Temp5; trap paths write Temp0; no complete scratch or nested proof |

MainProgramLoop calls MainSubLoop before dispatching at most one
sub-loop; SubLoop F is requested about every 0.69 s. This is evidence
against treating all temperature writes as ordinary maskable IRQ
producers. Timers, flags, diagnostic paths and other indexed stores
still require a call-graph audit. Do not claim full input coherence.

## Release status

C3 BIN/XDF unchanged. Positive-gauge injector command lockout remains.
Manual-only CI unchanged, no CI invoked. No C4 image released. The
next proof must execute the repository regression, extend indexed
address analysis to diagnostic tables and indirect writers, then
select a safe snapshot ABI and verify full crank/main scheduling.
