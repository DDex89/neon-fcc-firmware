# Main mode separation, F lookup provenance, conditional closure — 2026-12-04

Scope: JS cores executed on fetched C3 plus old-byte-checked C4 and
DTC cursor overlays, checksum adjusted. No independent SHA, Node CLI
run, full CPU trace, hardware or CI. No firmware or calibration change.
The inherited nominal instruction cycle table and CFG overapproximations
are not a hardware-certified WCET.

## Mode and F refinement
audit_main_mode_and_f_cfg.mjs (34b334f1fdba4d2a33418bafc345d22c7f35a751).
The former FAB0 cycle in A74B and ACD9 came through tail JMP FA9D,
not necessarily an actual entry into the middle of lookup. DDA2
selects DDC0/DDCB/DDD6, all 3-point ROM tables; DDA7 returns to
FA9D with incoming X, still general count envelope. ACD9 is
CalculateKnockRetard_MM (correct earlier incorrect cutout label).
General conditional direct-call closure 47/55.
Key-on branch FB10 (0400 bit6 clear) returns without shutdown;
shutdown graph retained as separate unresolved mode. SCI 5260
has no timeout. For healthy SCI scenario assume TDRE within
2560 E cycles (one 10-bit frame at 7812.5 baud and E=2MHz);
7-cycle polls, allowance 368 checks, 16..2585 E cycles incl RTS.
Not proof of actual TDRE response in every mode or if disabled.
Key-on conditional closure 49/55.

F: walk acyclic control-flow and X immediate-load propagation
E3C3..E434 and E477..E4F6; reset X to unknown after each FA9D call.
All four calls E3D5/E422/E487/E4E4 have only two ROM X targets
E1FF (TMPTL1, 7 points: 0,83,215,230,241,246,255) and
E21A (TMPTL2, 4 points: 66,87,197,255). Strict increasing axes,
nonzero counts. No zero count at these sites; no full interpolation
arithmetic or asynchronous bus/interrupt trace. Upper routine
E3C3 494 E cycles, E477 496 E cycles; old envelopes ~1114436 each.
F root 994..13196 E cycles = 0.497..6.598ms at E=2MHz,
vs former 2241080 E cycles. Includes local CFG bounds and generic
error-reset loop, assumes valid remaining immediate table pointers,
RAM[0000]=0 sentinel and healthy ADC. This is refinement of estimate,
not firmware speedup, measured worst case, or proof against trap
state. At nominal 64 main passes between F calls, upper isolated
F contribution averaged over 64 passes is ~103.1us/pass, not peak.
F mandatory follow-up numerical blocker resolved, remaining
sentinel/reachability, mask/COP and full trace qualification open.

## Cruise, fault scan, link register
audit_main_cruise_link_fault_cfg.mjs (af8396103c833fd27ce8c16185a8c2b0b794aa61).
Initial trial signature F407 wrong, corrected from actual bytes
96 4E 27 0F before successful run; no invalid artifact committed.
CRUZ7 CAA3 bit0=1 selects F014 base, scan first actual entry
F016. 6 increasing thresholds 31/99/163/211/241/255, 256 inputs
all terminate <=6. F0AE targets F0B0/F0CD/F0B8/F0C1/F0D9/F101.
F118 normalization exhaustive 65536 16-bit inputs with zero
substitute one: <=15 shifts. F12F inverse shifts assume Temp0
preserved. F427 repeat exit: setpoint cleared at F422, reset
tail F1BA->F407 then zero branch F41A->F4E9; 63-cycle tail.
Conditional only; actual interrupt scratch preservation open.
5C3A bit scan all 256 request masks, 8 nonterminal rotations,
ninth carry exits; handler calls assume saved Temp3/4 and valid
descriptor pointers. Structural max 8228 E cycles for 5C2F,
not observed or exact path. Link 5943/597C/59B5/5A84 indexed
jump tables 5841/5861/5881/5811 each 8 slots, target sets
resolved; 58A1 126..3391 E cycles. Key-on 52/55; remaining
diagnostic service calls 4FDB,552D,5061.

## No-active-DRB profile
audit_main_idle_drb_cfg.mjs (875cef37545560b3afd8cd1e6a592eed795b5ae8).
Separate selected scenario, not statement that diagnostics
cannot run with engine turning:
- key on (0400 bit6 clear), healthy ADC/SCI, CONFIG2=80,
  CRUZ7 bit0 set, previous lookup/sentinel and scratch assumptions;
- DRBSerialMode high nibble zero, no new RX byte (RDRF clear),
  DRBPointer1=0, ATMOffset=0; ISO latch either state, optional
  SCI errors/baud initialization included, low nibble idle counter
  can change. These are state invariants for the selected pass,
  not proven forever. Actual D03E=1; AltSerialComsRoutine
  returns through mode-bit gate; no RAM program/flash path.
- 4FDB 75..112 cycles, 552D 11 cycles, 5061 21 cycles.
- 55/55 direct calls closed structurally, 8/8 subloops as before.
- Main structural envelope 6514..30161742 E cycles, incl RTS,
  excl caller, dispatcher, subloop, pacing wait, interrupts.
  Lower endpoint 3.257ms is a structural lower bound not guaranteed
  attainable. Upper (~15.08s) dominated by generic FA9D count-zero
  envelopes and unrelated branch maxima, NOT a normal WCET.
  Nine dominant roots: 6F7F,F05E,32E1,3514,A74B,72F8,ACD9,
  76A1,A677. Active DRB and shutdown remain open, as do true
  table provenance and runtime correlations.
- Next refine remaining X/count provenance and eliminate broad
  count-zero envelope only with evidence, evaluate first/second
  COP intervals and real I-state. Separate active diagnostics
  and key-off; complete F sentinel/trap reachability and mask
  qualification, dynamic scheduling, DTC atomic/packet checks
  and latest full-image regression. Do not publish BIN/XDF,
  start CI or change firmware/OEM/calibration/watchdog/priority.
  C4 guard retained; AIS/RPM separate.
