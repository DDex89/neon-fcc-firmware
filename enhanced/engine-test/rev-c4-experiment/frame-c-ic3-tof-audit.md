# Frame C / IC3 / TOF follow-up — 2026-12-03

No firmware modifications in this stage; C4+DTC cursor remains opt-in.
Selected C profile CFG evaluated on reconstructed C4+DTC bytes using
old-byte-checked overlays; IC3/TOF selected opcode interpreter executed
on C3, with the same 7965..798D bytes observed in reconstructed image.
No independent SHA, Node CLI or hardware run. No CI requested.

## Frame C before capture gate

Source 01_isr_toc1.asm and 03_ais_driver.asm: 1603 tests EA.5,
then jumps to 16B7 before the 1608 IC1F check. New C is prepared
at 1262 when F2<7, EA.5 clear and EB.5 clear (selected profile);
it bypasses the 128D AIS-request generation. Pending C with F2<7
and EA.5 set goes to 128D, which may request AIS when B4 low
two bits both set. Heater special bits and DRB streaming inactive;
initial EA.4 clear, 0400.3 high at 1296 where reached, B4 !=0/128.
Both profiles explicitly allow a pending IC1; no branch reads it.
F2 initialization can recur after LinkError resets F2, but
coincidence with a live service03 request not demonstrated.

verify_toc1_correlated_frame_c.mjs
(508c6d6569345ab991b0df0b60f8a9b5f00347ab):
32 CFG profiles (new/pending, ISO16/17, ready/wait, 4 B4 phases).
Selected maximum even-phase costs, E cycles including nominal IRQ
entry/RTI, with 1625/1844 DTC summary:
| Profile | ISO16 wait | ISO17 wait | ISO16 ready | ISO17 ready |
|---|---:|---:|---:|---:|
| New C | 3865 | 3926 | 3631 | 3692 |
| Pending C | 3818 | 3879 | 3584 | 3645 |

New C frame begins at +3248/+3309 E cycles in maximum paths;
pending C +3201/+3262. All selected maximal traces omit 1608.
Earliest next OC1 compare +3839 cycles; selected worst excess 87
cycles /43.5 us at 2 MHz. This is an abstract CFG witness, not
concrete whole-ISR state/companion execution or measured WCET.

## IC3 and TOF selected opcode execution

verify_ic3_tof_handlers.mjs (513a01e26acd5e5a28b0bbd4c40bfeae5f06d08e).
Exact byte signatures 7965..798D. 327680 IC3 samples (all TCNT
words, five capture values per word), 327680 TOF samples (all TCNT,
five initial count values), zero oracle disagreements. TCNT/capture
frozen during individual fixtures; nominal instruction timings:
- IC3 61/67 E cycles incl 12 entry /12 RTI. Clears 0478 at +21,
  W1C TOF at +27, enables TOI at +34, samples TCNT by +39,
  compares TIC3 by +46, increments on TCNT<TIC3 at +55.
- TOF 42/48 cycles incl entry/RTI. W1C TOF +21; reads TCNT high
  by +25; increments 0478 modulo 256 only if TCNT<$3F00,
  at +36 on taken path. Threshold is 16128 timer ticks
  (32.256 ms with /4 and 2 MHz).
- IC3 writes TFLG2, not TFLG1. Neither read of TIC3 nor RTI
  is a W1C of IC3F. IC3 enable remains unchanged. Hence pending
  enabled IC3 can immediately reenter until another routine
  clears/disables it. Do not "fix" by adding an isolated W1C
  without establishing intended long-period measurement protocol.
  Conditional repeat model (no competing IRQ/new capture) yields
  17 services in 1000 E cycles, 66 in 4000, 164 in 10000
  counting service that reaches/passes horizon. Not observed CPU load.

## Consumer and priority dependencies

20_crank_cam_fuel.asm: 798E TIC1 clears IC1F and IC3F via
TFLG1=$05 at entry. 7A11 enables IC3, 7A14 clears IC3F;
8403..840E conditionally clears/enables IC3 in fuel phase.
79DE/7B35 consume 0478 with decrement on 16-bit capture borrow;
79FD/7B35 shift 24-bit quantity right twice, store 0479;
7B42 disables TOI and clears IC3F; 7DF0 disables TOI/IC3
and clears flag. Some routes do not enable IC3. Need stateful
model, not a single fixed IC3 cost.
Selected arithmetic stress: for every capture FF00..FFFF and
rise 0000..00FF, 65536 pairs, if stored overflow count is zero
at the borrow correction, it wraps to FF; count one corrects to
zero and leaves expected modulo interval. A missed producer
update can cause a bad period estimate; this conditional state
has not been shown reachable through complete scheduler.
Normal reset/trap HPRIO=22, special service setup HPRIO=2B;
normal IC1 and OC1 outrank IC3, TOF below IC3 per prior HC11
priority inventory. Promotion and mask state must be explicit.
Reentry is not a permanent lockup proof: higher-priority events
can interrupt the sequence at RTI boundary. Do not infer failure
probability or physical waveform from these tests.

## Next
Integrate dynamic IC3F/IC3I and TOF/TOI into continuous event model,
including pending/repeated services and W1C in TIC1, 0478 producer
and destructive shift consumer, actual timer wrap, PAI/OC1 priority,
phase resync and main gaps. Construct full register/peripheral
TOC1 traces and qualify frame C recurrence. Preserve injector
guard; no default C4 merge, no OEM/calibration changes, no published
BIN/XDF. Atomic DTC publication/packet and AIS/RPM separate.
