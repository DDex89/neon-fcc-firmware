# Event-counter reachability: B8 and BC — 2026-12-01

## Status and method
No firmware modification in this step. Default C4 and optional C4+AIS
builders unchanged (193 and 228 differing bytes vs C3, respectively,
as previously reconstructed). No CI, no new BIN/XDF. OEM source immutable.
The core finite-state test was executed against selected exact C3
instruction signatures/calibration bytes. Node CLI wrapper not run.
This is an exhaustive closure of an abstract event-count model,
not a complete executed main/ISR schedule or WCET proof.

## B8 writer and maintenance review

Actual instructions:
- $88B8 INC >$00B8 (phase-3 crank-synchronous path, normal synchronized
  cadence assumed one group per 180 crank degrees).
- $4D03..$4D0A: masked conditional subtraction by cap (SEI immediately
  before $4D03); if insufficient count, no subtraction.
- $4D83..$4D8A: unmasked conditional clamp, cap from $C4EA/$C4EB = 9/8.
- $4998 and $4DE5: clear through A=0 on the traced O2/cell-change paths.
- Enhanced feedback guard clears at $DF5B, $DF75, $DF88.
- Reset working RAM clear includes $B8. DRB direct-page indexed service
  writer is explicitly excluded from the normal-operation model.

Re-examined raw direct/overlapping writer hits at $60CB,$611D,$615D,
$64B4,$72F3: DF is the immediate operand of ANDA #DF followed by STAA
extended, not STX <$B7. $88A8 is the low byte of the calibration address
in LDAA >$CBDD; $AF16 is the low byte of the extended store address
$019F. None is a confirmed word write spanning $B7/$B8.
This does not resolve arbitrary indexed writers.

Each abstract epoch begins at maintenance read/decision. Enumerate
0..k increment events until next maintenance, both caps, all three
actions, all allocations of increments before/after unmasked clamp
store. Atomic subtract defers masked events. Resets conservatively
allow all n events after reset. Start at zero and compute reachable
state closure, not a finite duration sweep. Intermediate rollover
during clamp is counted even if later overwritten.

| Maximum increments per epoch | Reachable B8 values | Highest state | Rollover |
|---:|---:|---:|---|
| 3 | 13 | 12 | No |
| 5 | 15 | 14 | No |
| 8 | 18 | 17 | No |
| 9 | 256 | 255 | Yes |
| 10 | 256 | 255 | Yes |

For k<=8, closure proves FF unreachable for any number of epochs under
these premises. Invariant before decision B8<=9+k (<=17);
subtract consumes >=8 when taken; clamp/reset cannot exceed this bound.
At k=9, the model can reach FF after 239 epochs; intermediate wrap
can occur earlier (232 epochs). Those are model witnesses, not claims
that real engine branch/timing sequences admit those epochs.
The previously reproduced six lost-update outcomes require FF and
are therefore excluded by the bounded normal-operation model.

Nominal main-loop period is 21 high-counter ticks: 10.752 ms at
assumed E-clock=2 MHz, /4 prescaler. At constant 6600 rpm one
180-degree phase-3 event per 4.545 ms implies at most three regularly
spaced events in a nominal maintenance interval, conditional on one
service per pass and no accumulated event backlog/phase loss. This
is not a measured upper bound on time between maintenance decisions.
Eight events are consistent with an ideal half-open interval of up
to 36.36 ms at this speed; the actual maximum service gap including
IRQ latency, main overrun and resynchronization remains open.
No new B8 patch justified on this evidence alone.

## BC: different maintenance and a narrower conditional bound
$88BB INC >$00BC is immediately after B8 increment; both wrap.
Main zeroes BC at $4B20/$4BB4 and Enhanced $DF5E.
$4C09-$4C23 masks IRQ while reading and conditionally subtracting.
Ordinary SECRMP ($C4A3..$C4CE) event interval bytes are the second
20-byte block, values 5,6,7,8. Distinguish these from signed O2
ramp step ordinates in the first block. Special paths at $4BB7,
$4BCD,$4BEC select intervals from $CCBC,$CB8A,$CCE4; EGR override
$0115.2 selects $CB58=2. The secondary-air route specifically
requires $0112.2 and $70.4 and uses $CCE6/$CCE7=1. Other earlier
dispatch conditions must also hold.

| Model | Max increments per epoch | Highest reachable BC | Rollover |
|---|---:|---:|---|
| Normal secondary ramp | 3 | 10 | No |
| Normal secondary ramp | 5 | 12 | No |
| Normal secondary ramp | 6 | 255 | Yes |
| Including special intervals | 1 | 8 | No |
| Including special intervals | 2 | 255 | Yes |
| Including special intervals | 3 | 255 | Yes |

When only normal intervals 5..8 are allowed, <=5 increments
per epoch guarantees no wrap under the model. Allowing special
intervals 1,2,6,8 and two increments per epoch gives a model
witness reaching FF after 251 epochs, wrapping at 252. Three
increments permit wrap at 127 epochs. No proof of secondary-air
monitor enablement, continuous eligibility/duration, O2 switch
resets, or actual average cadence; cannot classify as operational
fault. Do not guess saturation semantics: counters may deliberately
wrap, and a saturation patch would alter ramp behavior. Add explicit
monitor path/duration and scheduling audit before deciding.

Reproducer: verify_event_counter_bounds.mjs.
An initial guard signature assertion had a one-byte offset error;
corrected expected bytes to actual $DF70..$DF78 and reran entire
model before saving. No failed or partial result counted as PASS.

## Next
Determine actual secondary-air/EGR monitor availability and state
durations from calibration and dispatch, then verify BC maximum
service gap and all reset routes. Resolve indirect writers and
actual full-ROM timing. Keep C4 and separate AIS research overlay
unchanged until full current-image qualification.
