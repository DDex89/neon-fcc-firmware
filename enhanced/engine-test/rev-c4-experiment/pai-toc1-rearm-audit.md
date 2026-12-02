# PAI timing and TOC1 rearm refinement — 2026-12-02

## Scope and CI
Follow the standing [local-first CI policy](../../CI_POLICY.md). No new CI
run. No firmware, calibration, OEM source, workflow, or published BIN/XDF
change. Existing C4/C4+AIS CI evidence remains unchanged. Execute JS core
directly in the current analysis environment; saved Node wrapper not
independently launched. Actual selected ROM bytes fetched from C3.
No assertion of a full C4/C4+AIS executable regression in this step.

## Waveform evidence
Existing docs/en/engine_control.md and the linked service-manual chart
describe groups of four rising edges spaced approximately 20 crank
degrees, repeated every 180 degrees, plus the alternate wide reference
window. Actual signal polarity at HC11 pins explicitly remains unverified.
The 5/10-degree falling-to-rising spacings in both queue models are
sensitivity assumptions, not measured wheel/pin widths. Preserve them
as assumptions; no change to firmware geometry.

## PAI exact selected instruction traces
Verify the full bytes 78EC..7955 before interpreting the selected
opcodes. 131072 fixtures: PEDGE, PA7, PA2, SyncFlags75.5, DRBPointer1
equal/not equal 0A, every F3 byte, CrankEventCounter 0..15.
Fixed GPIO during each fixture, seeded other flags and RAM.
20 unique PC paths; all selected assertions pass. An initial independent
expected-state oracle reversed PA2 high/low mapping; corrected against
actual BRSET $00,X,#04 and reran. An intermediate base64 decode trial
failed length check; corrected, no failed trial counted.

| PAI path | Fixtures | E cycles incl ideal entry/RTI | Flag clear cycle range |
|---|---:|---:|---:|
| PA7 differs from armed PEDGE | 65536 | 66..71 | 42 |
| Matched falling/low | 32768 | 113..140 | 89..111 |
| Matched rising, PA2 low | 16384 | 120..147 | 96..118 |
| Matched rising, PA2 high | 16384 | 123..150 | 99..121 |

PA7 read at selected instruction-end offset 31 E cycles;
PA2 read for matched high branch at +48. PAI compares live PA7 to
armed edge, not a captured GPIO history. A mismatch skips sync update
and goes to flag clear/F3 handling. On matched high, PA2 high selects
event 07 and PA2 low selects 0F; matched low selects (old & F8)|03.
If SyncFlags75.5 was clear and edge matches, CrankActivityTimer refreshes
to FF, ATMOffset clears, and DRBPointer1 clears only if previously 0A.
PACTL is unchanged in all fixtures. The old annotation about PAI itself
flipping PEDGE is inaccurate for this routine; TIC1 contains the
PACTL update at 7A61..7A71. OEM annotated source left untouched.
At assumed 2 MHz, max selected PAI cost 75 us; PA7/PA2 sample end
15.5/24 us. These are instruction-end estimates, not measured pin times.

## TOC1 rearm
Verify exact prefix 1219..1230.
Entry including nominal 12 E-cycle hardware overhead:
flag clear +25; TCNT read +30; TOC1 write +39; OC1 interrupt mask
clear +46. New compare value = (TCNT_at_read + 953) mod 65536.
At /4 prescale, next match after 3839..3842 E cycles from ISR entry
(1.9195..1.921 ms at 2 MHz), depending on timer subcycle.
262144 arithmetic fixtures (every 16-bit timer value x 4 subcycles),
3812 wrap fixtures; target arithmetic and positive time-to-match pass.
This is not complete TOC1 timing: alternator/CCD/DRB/ISO/AIS tail,
mask re-enable, other timer collisions, and hardware waits remain open.
The initial match in the sensitivity model is synthetic; subsequent
matches are rearmed from TCNT at entry+30.

## Queue sensitivity rerun
Previous model preserved. New model_tic1_capture_queue_rearm.mjs uses
selected PAI maximum 150 E cycles and dynamic OC1 rearm. OC1 body
costs still synthetic 480/900; OC4 and main mask assumptions unchanged.
Same 4032 scenarios, 387072 rising edges; accounting invariants pass.
All other prior limitations remain (especially preassigned phase
labels, fixed GPIO/cam timing, assumed falling widths, no IC3 ISR,
no real output deadlines). Dynamic OC1 mask re-enable assumes
completion before next compare, not yet derived from full ROM.

| RPM | profile | prior wrong-pair scenarios /336 | revised wrong-pair scenarios /336 | revised IC1 loss scenarios /336 |
|---:|---|---:|---:|---:|
| 5500 | normal moderate | 12 | 0 | 0 |
| 5500 | normal heavy | 272 | 192 | 0 |
| 5500 | all-cut moderate | 12 | 0 | 0 |
| 5500 | all-cut heavy | 276 | 184 | 0 |
| 6600 | normal moderate | 138 | 97 | 0 |
| 6600 | normal heavy | 336 | 220 | 112 |
| 6600 | all-cut moderate | 146 | 70 | 0 |
| 6600 | all-cut heavy | 336 | 84 | 168 |

IC1-only cases unchanged and no loss/pair mismatch. Heavy-profile
losses are synthetic stress results, not real-engine probabilities.
The revised numbers do not imply an improvement in firmware: only
the model changed. Wrong-pair sensitivity persists at 6600 under
moderate assumed costs, despite zero IC1 loss. No patch warranted
solely from this model.

## Next
Trace actual TOC1 normal and service paths through ISO/DRB/AIS,
including mask re-enable and execution-time constraints; derive
real IC3/TOF and GPIO phase behavior. Obtain actual pin waveform
for falling-edge widths/polarity, integrate PAI state changes and
timer capture/compare semantics. Preserve firmware, C4+AIS opt-in,
and guard policy; batch changes before independent CI when needed.
