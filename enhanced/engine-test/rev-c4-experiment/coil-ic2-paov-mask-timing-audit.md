# OC3/OC5, IC2, PAOV and local TIC1 mask timing — 2026-12-03

Scope: executed selected JS cores on fetched C3 bytes; no full hardware
emulator, no independent Node CLI, no CI requested. No firmware changes.
These routine ranges are outside the recorded C4, AIS and DTC cursor
overlay patches; no full latest-image regression/hash claim.

## OC3/OC5 and PAOV selected machine execution

verify_coil_paov_handlers.mjs (b238d6b4499d4b2e42a6739caa5db54c8008739e).
Exact signatures AC21..AC6E, AC6F..ACBC, 7956..7964.
262144 fixtures per coil (sync, crank-seen, TCTL1 action, bank, phase,
8 period boundary values, all 256 advance values, 2 coefficient endpoints);
6800 rearm paths each, zero disagreements with independent gate and
modulo compare oracle. All 65536 PAOV mask/count pairs pass.
Nominal E cycles include 12 entry +12 RTI; static register inputs.
Coil paths 46,58,64,71,77,105,112,114,123,142,149,151 cycles.
W1C own compare flag at +21, own IRQ mask cleared before exit on every
path, no other flags changed. Rearm writes at +104/123/130/132.
PAOV 40/46 cycles, flag clear +28/+34; increments 047B modulo 256
only if PAOVI enabled. No saturation; repeated arrivals in pending
window are not queued individually by the one-bit flag.
Gate includes ASLD/TSTA: ((period*2)&FFFF)<0100, not a monotonic
16-bit bound over all synthetic inputs. Normal producer domain still
needed; do not change it from high-word test alone.

OC3/OC5 hardware pin action occurs at compare match (not at ISR
entry). Eligible handler clears action bit and sets compare to
old compare + 1500 + 8*coefficient (mod 65536); disables IRQ,
not the output compare hardware. At /4, 6000..14160 E cycles
(3.000..7.080 ms at 2 MHz). No assertion of physical coil current
or dwell polarity. ScheduleIgnitionCoils 7BE5..7CE8 can separately
reschedule/force pin and change masks; no interference modeled.
model_coil_compare_deadline.mjs (f2065ab5047e18b83d60064e33e4199d6ea0300c):
25600 arithmetic fixtures (all coefficients, five compare origins,
four write offsets, +/-2 cycles about target), zero modulo errors.
10240 early, 5120 coincident (hardware ordering unresolved),
10240 late. If intended compare is already past and no later
reschedule, next equality is a full counter revolution later
(131.072 ms at /4, E=2 MHz) minus lateness. Strict latest IRQ
start budget using worst write offset +132: 5867..14027 E cycles.
This is conditional arithmetic, NOT a verified missed spark.

## IC2 speed capture

verify_ic2_timing.mjs (d2663bb99bbbd7dfda9cb1c30884b91d93746f3e).
CFG walk of actual C3 bytes AFFA..B149 and helper AFF0..AFF9;
CONFIG2=80 fixes bit5 branches. Three GPIO qualification outcomes
and all-fail path fixed. Other branches overapproximated; 14581
abstract paths (4860 each successful qualification, 1 all-fail).
Actual opcode cycle table, no full register execution.
| GPIO outcome | Min/max cycles incl entry/RTI | Flag clear min/max |
|---|---:|---:|
| first accepts |136/378|124/366|
| second accepts |203/445|191/433|
| third accepts |270/512|258/500|
| all fail |205/205|193/193|

TIC2 timestamp read +17, W1C IC2F at B111, immediately preceding
RTI. Max explicit return stack 2 bytes beyond nominal IRQ frame.
Each retry has FDIV=41 plus helper and branch, adds 67 cycles.
Incoming X/D affect division, but helper reloads A and recomputes
the GPIO qualifier. If new capture arrives after read before
W1C it may be cleared unread; before read it can overwrite old
capture. No actual event frequency/pin noise/bus tie or path
reachability established. No speculative relocation of flag clear.

## Local TIC1 mask/flag offsets

verify_tic1_local_mask_offsets.mjs (7918b2db84885c5ddd5bd45268a3a10aa1f044f5,
final 9788f1b89cb736af4775da6867d895ace340925a).
All local acyclic branch paths with X=REGS; instruction-end cycles
relative to segment entry (NOT vector entry), not physical bus phase.
| Segment | Instruction | Operation | Offset E cycles |
|---|---|---|---:|
|7DD3 (P1)|7DF0|disable TOI|28..62|
|7DD3 (P1)|7DF3|disable IC3I|35..69|
|7DD3 (P1)|7DF8|W1C IC3F|41..75|
|83E4 (P3)|83FE|W1C PAOVF|43|
|83E4 (P3)|8400|enable PAOVI|50|
|83E4 (P3)|8409|W1C IC3F|30..62|
|83E4 (P3)|840B|enable IC3I|37..69|
|7B21 (P0 fragment)|7B42|disable TOI|23..68|
|7B21 (P0 fragment)|7B47|W1C IC3F|29..74|
|79BC (preamble)|7A0C|disable TOI|47|
|79BC (preamble)|7A11|enable IC3I|38|
|79BC (preamble)|7A16|W1C IC3F|44..126|
|79BC (preamble)|79F5/79F8|disable TOI/IC3I|104..110 /111..117|

Offsets not valid as absolute schedules without dispatcher/prefix
state, particularly P0 fragment after other work. Initial local
P1 end excluded final W1C; corrected end to 7DFA and reran.
Need full vector trace with dynamic register writes and actual phase
state, W1C arbitration and timer progression. Prior Python trace
fixtures have flat peripheral memory and cannot establish hardware
collision behavior. Retain prior synthetic scheduler as such.

## Next gates

Integrate OC3/5 actual compare action/mask/rescheduling, IC2/PAOV
stimulus rates and one-bit pending flags into dynamic model; replace
synthetic IC3 mask offsets using concrete vector traces. Derive main
loop and COP budget; account for remaining interrupt chains and
peripheral timing. No changes to guards, watchdog, priority,
calibrations, OEM source or published BIN/XDF. DTC atomic producer,
packet, latest regressions, hardware qualification remain open;
AIS and RPM rounding separate.
