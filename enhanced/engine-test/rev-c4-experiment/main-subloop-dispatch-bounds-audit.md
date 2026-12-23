# Remaining subloop dispatch and bounded-loop conditions

2026-12-04. Executed selected JS cores on C3 reconstructed with C4 and
DTC cursor overlays (old-byte checks, checksum adjustment; SHA not
independently computed). No full opcode execution, hardware or CI.
No firmware changes.

audit_main_subloop_dispatch_cfg.mjs
e831e8f3934aa3f3df9392bf702dd6e235c759f2
follow-up f4d1b0f467ff738bc0d210c2e6ab985456ae262f preserves mask
site inventory at summarized 5FD7 (timing unchanged; follow-up
inventory not separately executed).

## CCD
TX table 44BF, 128 entries, 11 unique targets:
476E,4767,4791,47D7,4836,47BE,47CB,4785,48C7,47F5,477A.
RX table 449F, 16 entries, 7 unique targets.
65536 A/B arithmetic fixtures at 45EF..45F4: index offset
2*((slot+1)&127), stored slot preserves original high bit,
low seven bits increment modulo128. High bit does not affect
target index. RX masks offset after ASLB, even offsets 0..30.
Resolved calls 45F9,4615; 3 interpolation indirect sites also
overapproximated with two known targets. No CCD wire timing
or packet consistency claim.

## Error reset loop
5FD7 sets B=1, DECA/BEQ/ASLB/BRA. All 256 initial A values
modeled, iterations A if nonzero else 256, 65536 caller
arithmetic combinations at 5FC3 yield A=0..15 upon carry.
A=0 requires old timer F0 and matching input nibble 0;
actual writers and reachability not established. C4 jump
5FDF->FED8 tail 46..51 E cycles from selected CFG. Whole
helper 56..2611 E cycles, including RTS, not caller.
A=0 shifts B to zero (no bit selected). Do not change OEM
encoding semantics without writer review. Tail contains
I-aware mask logic; separate complete I-state analysis needed.

## Temperature sentinel
2480 derives group 0..3 from flags, reads four-byte entries
2440..247F. Fourth threshold pointer is 0000 in every group,
not a constant zero. 262144 combinations of group, sensor
byte and RAM[0] -> 130505 pass beyond group, conditional
on selected synthetic values, not probability. If RAM[0]=0,
all terminate <=4; 64..142 cycles. Example group0 sensor=0,
RAM[0]=1 passes sentinel; following data may be interpreted
as table entries. Trap 8D9D ORs fault cause into TrapCause;
reset init restores Temp0 to TrapCause on cold/nonvalidated
branch and warm path may retain it. Need trace actual
post-reset and sensor states before claiming reachability
or out-of-range read sequence. Do not silently force zero.
24E4 disabled by CONFIG2=80 (bit6 clear); 14 cycles. For
other configurations second table has same sentinel design,
not qualified in this run.

## Diagnostic pulse delay
6508/6530 18 iterations each, 90 cycles per delay.
64EE..6538 (SEI through CLI inclusive) 268..280 E cycles
(134..140us), 8 structural paths. From end SEI to end CLI
266..278 cycles. Larger than previously selected main
critical sections; no global maximum.

## Conditional root rerun
ROM-local mode assumes immediate table pointer provenance,
valid ADC and RAM[0]=0 for 2480. General count-zero
envelope still used for unresolved table pointers.
| Root | Closed direct calls | Conditional min/max E |
|---|---:|---:|
|Main|34/55|open|
|A|5/5|264/1532|
|B|5/5|325/4506|
|C|9/9|542/8072|
|D|4/4|186/230|
|E|2/2|133/170|
|F|16/16|994/2241080|
|G|5/5|227/1201|
|H|5/5|213/257|
F max dominated by unresolved FA9D count-zero envelope,
not realistic operating timing. All 8 structural roots
conditional, not certified WCET. Main 21 calls remain open.
Mask sites inventory not complete dynamic I-state proof.
Next: qualify table pointer provenance, TrapCause and error timer
writers, then remaining Main dispatcher/loops (253A,2A22,
3570,6CBD,5078,554D,5943/597C/59B5/5A84,F0AE,
3306,4C78/4C8B/4DBE,5260,5C3A,5EB5,752E,B3EA,B528,
F093/F118/F12F/F1BA, alternate FAB0 entry, shutdown).
No changes to guard, watchdog, calibration, OEM or firmware;
no published BIN/XDF; AIS/RPM separate.
