# TOC4 scheduling, timer wrap and knock sample lifetime — 2026-12-01

## Scope and identity

Source-only C4 remains unchanged from the ADC ownership revision:
SHA-256 `40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e`,
183 changed bytes versus exact C3. No new overlay, BIN/XDF or CI.
The selected timer arithmetic was executed on exact C3 bytes; its
tested instruction spans and calibration are unchanged by C4.
OEM src/ and historical ROMs stay immutable.

## Timer configuration and priority

Normal reset $8DEB initializes TMSK2=$11 (prescaler /4) and
HPRIO=$22 (PSEL=2, PAI promoted). The normal reset later sets
TMSK1=$BE, including IC1 and OC4. The diagnostic/service setup at
$6745 has HPRIO=$2B (PSEL=B, OC1 promoted); do not conflate that
mode with normal running. The raw operand scan also sees the
shared trap/reset setup at $8DC7. This is not an exhaustive
indirect write proof.

Hardware reference: NXP M68HC11E family data sheet rev 5.1,
sections 5.4/5.5 and 9.4, tables 5-3 and 9-4:
https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf
With normal HPRIO, PAI is promoted, and among the timer sources
IC1 has precedence over OC1 and OC4; OC1 precedes OC4.
IRQ priority selects among pending sources, not preemption of
an I-masked ISR. XIRQ/traps are separate. At assumed 2 MHz E-clock,
a timer tick is 2 us, wrap period 131.072 ms.
The physical FCC oscillator and exact derivative remain to verify.

## Arithmetic: executed actual-ROM scheduler

$843D-$8453, including the called ScaleYbyA $FACF-$FADE:

    ldd <$FB
    subd <$61
    asld
    xgdy
    ldaa >$BC13
    jsr >$FACF
    xgdy
    addd <$FB
    std $1C,x
    ldaa #$10
    staa $23,x

$BC13 = $AA = 170. With capture E, preceding capture P,
p=(E-P) modulo 65536, the actual arithmetic is:
d=floor((((2*p) modulo 65536)*170+128)/256);
TOC4=(E+d) modulo 65536.
All 65,536 possible p values executed with varied capture
counter phases (including wrap); zero deviations. 21,947
fixtures wrapped the final addition. For p>=32768 the ASLD
drops its high carry (32,768 arithmetic fixtures). This is
not automatically an operational defect: ordinary phase
selection and period/overflow validity constrain the input.
No physical crank cadence is implied by an exhaustive word test.
Check the long-period/cranking paths before changing this math.

## Conditional W1C event loss

The exact write sequence is $844E STD $1C,X (TOC4), $8450
LDAA #$10, $8452 STAA $23,X (TFLG1). Nominally 6 E cycles
from the completed TOC4 write to the flag clear. A new compare
can set OC4F during that window; the following W1C clears it
while TIC1 remains masked. A target already passed before
the write also cannot produce its intended immediate match;
the same counter value recurs only at a later wrap unless
TOC4 is reprogrammed. The high-byte write inhibits compare
for one bus cycle (data sheet 9.4.1).

Separate conservative boundary model (not full CPU scheduler):
five TCNT values 0,1,7FFF,FFFE,FFFF; four prescaler phases;
seven relative compare offsets -2..+4 ticks.
140 cases: 25 strict interior matches erased by W1C;
50 later matches; 40 already-past targets; 25 coincident or
boundary-ambiguous cases. Strict cases exclude same-cycle
write/clear ordering. Example TCNT=FFFF, target=0000, next
timer tick 2 E cycles after completed write: match precedes
clear at +6. The potential missing event is confirmed
conditionally, not shown reachable in ordinary engine operation.

Do not simply swap the two instructions: that can expose
an old pending match or a match against the previous TOC4.
A qualified redesign must distinguish old/new events,
preserve coherent register writes and handle late deadlines.
No firmware correction to TOC4 yet.

## Sample lifetime and remaining scheduling requirements

TIC1 phase 3 schedules a new compare and later consumes
$8E at $8944. TOC4 itself writes $8E at $AE31. With TIC1
I-masked, the sample for the newly scheduled event cannot
be written by that ISR before this same phase reads it.
The consumer therefore intentionally or inadvertently uses
an earlier sample. Whether it is exactly the intended
previous window is not established. If both IC1 and OC4
are pending, IC1 wins; a phase-3 entry that clears OC4F may
discard a prior pending sample, conditional on delivery timing.
No age/generation guard was found in the selected consumer.
Do not classify this as an OEM defect solely because the
two events are pipelined. Need full tooth/phase timing and
actual interrupt delivery with the hardware latch/reset
signals, including PAI and service modes. A delayed TOC4
also delays external reset at $0403 bit 3; physical analog
front-end behavior is unknown.

All 65,536 raw sample/threshold combinations verify the
selected comparison $8944 LDAA $8E / SUBA $CB / BLS:
32,640 satisfy unsigned sample > threshold. At threshold
255 none qualify. This is arithmetic, not sensor sensitivity.

A full peripheral model should record capture time, compare
program/flag times, IRQ pending and service times, ADC channel
and completion, sample generation, consumer event and age,
and external knock-window control. Exercise prescaler phase,
counter rollover, pending TOC1/PAI/IC1/OC4, main masked sections
(including C4 ADC helper), acceleration, cranking and reset.
Only then decide whether a late-deadline policy or explicit
generation validity is needed. Do not invent an acceptable
sample age or knock calibration.

Reproducer: verify_toc4_schedule.mjs. Core run independently;
Node wrapper not run. Initial boundary-count assertion used
incorrect expected totals; corrected oracle only, then all
tests passed. No patch or new test claim for full C4 image.
