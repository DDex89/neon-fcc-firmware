# TIC1 capture backlog and paired-edge sensitivity — 2026-12-02

## Scope / CI policy
No new CI run, at user request to minimize CI use. Existing C4/C4+AIS
image builders, calibrations, OEM src and prior independent CI unchanged.
No ROM or BIN/XDF publication. JS model core executed directly; the
new saved Node wrapper is not independently launched in CI.
Source: NXP M68HC11E Rev 5.1, pp.131–132,138
https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf .
Actual FCC input pin/device and clock qualification remains open.

## Exact entry prefix
Verified unchanged on C3 and reconstructed C4/C4+AIS using old-byte
signatures (for this prefix check no new image hash/build claim).
$798E: CE 10 00 EC 10 DD FB A3 14 18 8F 86 05 A7 23.
LDX #1000; LDD TIC1; STD FB; SUBD TIC3; XGDY; LDAA #05;
STAA TFLG1. Selected instruction-end accounting, including assumed
12-cycle ideal hardware entry: TIC1 read at +20 E cycles, TIC3 read
at +30, W1C at +40 (10/15/20 us at assumed 2 MHz).
Bus read phases and coincident edge/clear arbitration not simulated;
these are instruction-end approximations. IC1/IC3 flag bits 04/01.
Reading does not clear their flags; write-one-to-clear does.
High-byte capture read inhibits a new transfer for one bus cycle;
the model does not include that detailed collision behavior.

Separate potential losses:
1. A new rising edge overwrites an unread TIC1 timestamp.
2. An edge after TIC1 read but before W1C is cleared unread.
3. TIC1 timestamp read successfully, but TIC3 already records a later
   falling edge, so subtraction pairs different pulses.
4. An ISR ends after the next edge, but all captures are read and
   cleared correctly: not itself a lost edge.

## Model and results
model_tic1_capture_queue.mjs: 24 four-edge groups (96 IC1 edges each),
at 5500/6600 rpm. Phase angles 0/20/40/60 in each 180-degree group.
Service durations from selected vector-trace maxima, including nominal
entry, combined independently (not proven jointly reachable):
5500 cut=00: 1037/707/847/3817; all-cut max: 1037/1008/1047/4307.
6600 cut=00: 1174/707/847/3817; all-cut max: 1174/1008/1047/4307.
Other source costs explicitly synthetic, NOT measured or WCET:
moderate PAI/OC1/OC4/main mask =160/480/96/112 E cycles;
heavy =220/900/160/112. Fixed periodic OC1 3812 E cycles rather
than actual rearm-on-service. OC4 stimulus at P3+79.6875 degrees
(not dynamic compare register/W1C scheduling). PAI offsets 0/10/30/
60/90/120/150 degrees, spacings 210/150/150/210. OC1 offsets
0/200/600/1000/1800/3000 cycles; two priority choices (PAI or OC1
promoted); synthetic falling edge 5/10 degrees before each rising
edge; two time origins. Main mask begins only on idle release.
IC3 latch tracked but IC3 ISR and dynamic enable state not modeled.
No phase resync, actual GPIO, capture overflow IRQ, coil IRQs, actual
peripheral delivery, or full engine trajectory. Phase labels are
preassigned even after a missed edge. Edge-first tie convention.
No complete maintenance gap or whole-ECU WCET proof.

336 fixtures per row, 4032 total, 387072 rising-edge events.
Offsets/origins are sensitivity variations, not independent probability
samples. All event identities accounted for as read/overwrite/W1C loss.

| RPM | Cut profile | Other source costs | Scenarios with IC1 loss | Scenarios with wrong TIC1/TIC3 pair | Lost by overwrite/W1C |
|---:|---|---|---:|---:|---:|
| 5500 | cut=00 | IC1 only | 0 | 0 | 0/0 |
| 5500 | cut=00 | moderate | 0 | 12 | 0/0 |
| 5500 | cut=00 | heavy | 0 | 272 | 0/0 |
| 5500 | all-cut max | IC1 only | 0 | 0 | 0/0 |
| 5500 | all-cut max | moderate | 0 | 12 | 0/0 |
| 5500 | all-cut max | heavy | 0 | 276 | 0/0 |
| 6600 | cut=00 | IC1 only | 0 | 0 | 0/0 |
| 6600 | cut=00 | moderate | 0 | 138 | 0/0 |
| 6600 | cut=00 | heavy | 272 | 336 | 1660/120 |
| 6600 | all-cut max | IC1 only | 0 | 0 | 0/0 |
| 6600 | all-cut max | moderate | 0 | 146 | 0/0 |
| 6600 | all-cut max | heavy | 276 | 336 | 2720/140 |

6600 IC1-only all-cut-max witness, one 24-group run:
96/96 captures read, 72 handlers end after next edge, zero capture
loss/wrong pairs; max start/read/clear delay 199/219/239 E cycles.
TIC1-only group cost 7536 cycles versus nominal 9090.91 cycles,
82.90% modeled load. Cut=00 costs 6545 cycles (72.00%). Not total
ECU CPU utilization. With other modeled sources, paired-edge
integrity can fail before an IC1 loss occurs.

## Timing of paired-edge corruption
At 6600 rpm, next short-gap rise after 505.05 us. For assumed
falling edge 5/10 degrees before that rise, next TIC3 latch update
after 378.79/252.53 us. To pair original rise with intended fall,
latest ideal ISR start is strictly before ~363.79/237.53 us,
respectively (subtract 15 us to instruction-end TIC3 read).
Actual wheel waveform and peripheral bus edge are not qualified.
A later falling edge read with old rising edge gives unsigned
modulo subtraction close to FFFF, even across counter wrap.
Verified 524288 modular subtraction fixtures in JS, all 65536
timer origins for floor/ceil tick separation at both RPM and
5/10-degree assumptions. At 6600: 65346–65347 ticks (5 deg)
or 65409–65410 ticks (10 deg). This is an arithmetic check,
not full opcode or phase-state execution. No proof of real
synchronization loss: subsequent branches and dynamic IC3 enable,
overflow correction and PAI state need actual model.

## Next
Establish actual crank waveform falling/rising widths and IC3
capture/IRQ enable and flag timing, trace TOC1 and PAI costs
and rearm behavior, integrate real timer/compare events (including
OC3/OC5), and run stateful capture sequences. Refine interrupt
collision and main maintenance bounds. Do not change COP, IRQ
priority, guard or OEM semantics from synthetic stress witnesses.
Reserve CI for meaningful code changes or consolidated regressions.
