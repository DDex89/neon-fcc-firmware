# Dynamic IC3/TOF schedule and paired wrap sensitivity — 2026-12-03

Scope: event-level sensitivity model, not instruction-executed ECU
or hardware trace. JS cores executed; saved Node wrappers not independently
launched. No ROM, calibration, OEM or firmware changes, no CI requested.

## Integrated selected schedule

model_dynamic_ic3_tof_schedule.mjs
(initial 8726faf6010e61c48c4e6f77f488dbd929a97439,
refined 9ceb353dcdab1e326dc7f0aca90bb455f3185791).
1440 fixtures, 12 180-degree groups each, 48 IC1 edges per fixture,
69120 rising-edge stimuli. 5500/6600 rpm, 5/10-degree assumed preceding
fall, 4 OC1 offsets, 3 PAI offsets, two timer origins (one with first
fall/rise around wrap), five TOC1 profiles, three IC3 arm policies.
Accounting: each rising edge read, overwritten, cleared unread, or
unread at horizon; total main-available plus IRQ cycles equals horizon.
No nested IRQ; PAI promoted, IC1 > OC1 > OC4 > IC3 > TOF in modeled
subset. Other vectors and actual phase resync omitted.
IC1 duration uses selected independent normal trace maxima; phase labels
are fixed even after lost edges. IC1 read1/read3/clear at +20/+30/+40.
IC3 arm synthetic P3 +100/+500 cycles, P0 consumer +180, P1 disable
+100. Phase/branch/mask offsets are NOT measured or proven reachable
from full code. IC3 and TOF actions use prior selected instruction-end
timings, TCNT advances /4, flag W1C and repeat service explicit.
PAI=150, OC4=160 (synthetic periodic placement); main code not executed.
OC1 rearm at +30, next match TCNT+953. Fixed durations 480 light
(synthetic), 1444 no-frame, 2124 CCD stress (historical envelopes).
DTC profiles substitute one third OC1 with selected max ISO17 CCD
(3264 gate, 3614 short /3958 CCD) or new C 3926; no actual diagnostic
state progression or companion exchange. All DTC-CCD fixtures in
this grid selected short because IC1 pending; all DTC-C fixtures
crossed next compare in the model. No physical missed compare claim.

Selected arm=100 vs no-IC3 control, each row 48 fixtures:
| RPM | Profile | Main available off/on % | Max no-main gap on ms | Loss scenarios off/on |
|---:|---|---:|---:|---:|
|5500|light|30.32/26.51|2.89|0/0|
|5500|no-frame|18.83/12.99|5.20|48/48|
|5500|CCD stress|6.85/3.17|20.30|48/48|
|6600|light|14.90/10.64|4.26|0/0|
|6600|no-frame|2.65/1.44|54.41|12/12|
|6600|CCD stress|1.44/1.43|54.55|48/48|

Arm 100/500 outcomes identical in tested grid. At light 5500/6600,
3960/3696 IC3 services, 3432/3168 repeats; no IC1 losses, 0/6
wrong-pair scenarios respectively. At overload the IC3 itself may be
starved: low service counts do not prove lower demand. Main available
means cycles not occupied by modeled IRQs, not actual loop completion.
The largest gaps can be horizon-limited. No TOF ISR was dispatched in
these high-RPM grids, so cannot use them to qualify TOF servicing.
High-RPM underflow examples were all wrong-pair at modeled consumer,
not correct paired wrap witnesses. Separate this from wrap race.
No steady engine probability, WCET, or COP timeout conclusion.

## Isolated single-wrap paired edge experiment

model_ic3_wrap_pair.mjs (4b72d12367aeea9f87d85e5a56871bd9a794ab93).
Pre-arm IC3, falling edge before wrap and matching rising after wrap;
no competing crank edges, one optional opaque nonpreemptible service
beginning at fall, initial 0478=0/1/3. Six fall and six rise offsets
4,16,32,64,128,256 E cycles either side of wrap, six block lengths
0/20/60/120/240/480 cycles, 648 cases. IC1 outranks IC3, IC3 outranks
TOF; IC1 W1C at +40, selected consumer +180. TCNT advances, IC3
repeatedly services without clearing its own flag. Count corrected by
borrow of one; no shift/phase logic or actual engine branch execution.
466 expected corrected count zero, 97 underflow to FF, 85 other wrong
count (02). With no opaque blocking all 108 correct. Underflows
appear only when selected blocking is introduced.
| Block E cycles | correct | FF | other |
|---:|---:|---:|---:|
|0|108|0|0|
|20|90|15|3|
|60|92|8|8|
|120|78|15|15|
|240|60|24|24|
|480|38|35|35|

This is a conditional producer/consumer timing witness with correctly
paired captures, not an observed ECU failure. Block length and starting
state synthetic; actual enable, source priority, long-period mode
and consumer path must be demonstrated before changing the code.

## Next
Derive exact phase-specific mask and counter action offsets from
actual opcode paths, correlate sync state and long-period gate, add
OC3/OC5 and IC2/PAOV, full TOC1 register/peripheral traces. Establish
actual main loop instruction budget and COP margin; do not change
watchdog, priority, IRQ masks or DTC based solely on envelope stress.
No default C4 merge; atomic DTC publication and packet verification
open; AIS/RPM separate; existing guard retained.
