# Large IRQ index provenance and ISO DTC Y lifetime — 2026-12-04

Scope: selected JS cores executed on fetched C3 with old-byte-checked
C4, DTC and temperature-sentinel overlays, checksum adjusted.
No independent SHA, Node CLI, full CPU execution, hardware or CI.
No executable firmware, calibration or OEM source change.

## Index address analysis

audit_large_irq_index_intervals.mjs (328d723cc47f9fa16ab58f149503d3b76be68c0b)
uses X/Y closed intervals or unknown, conservative call clobber, joins
at PC and widening to unknown after four changes. Unknown is not
treated as a valid address. Both conditional successors explored.
Initial trial with per-path interval enumeration hit state limit;
replaced with finite joined analysis before committing.
OC1 45/81, TIC1 35/124 resolved away from F4..F8,005B,0486.
audit_large_irq_index_call_effects.mjs (ab64e80bea83a553a339228fd2269f3a38934c2a)
adds transitive syntactic may-write register summaries; if a callee
does not modify an index register anywhere in selected graph,
retain that register at return. No register-restoring stack idiom
assumed. OC1 45/81, TIC1 116/124. No protected-byte overlap among
resolved sites. Uses inherited decoder and conditional dispatch
sets, not a proof against arbitrary bad state or stack corruption.
Unresolved TIC1: DA35/DA37/FC21/B456/B45B/B47F/B496/8041.
The first six include pointer/stack flows; determine exact
provenance rather than infer from address names.

verify_iso_dtc_y_lifetime.mjs (b04ea235a41c267f51645ed3f41d03d6b25ac203)
also verifies bounded clear loops 5465 (0135..0148,20 bytes) and
5470 (011E..0126,9 bytes), no protected-byte overlap.
Thus combined qualified sites 163/205, OC1 47/81, TIC1 116/124;
42 remain open for whole-scenario alias proof. Eight small IRQs
14/14 as previously reported. No full Temp3/4 or mask89 writer
invariant yet.

## New finding: Y register clobber after ISO service 03

Selected byte-anchored path:
- OC1 1219 initializes Y=0400. 1448 JSR 1ABA enters ISO.
- ISO state16 valid service03, count=1, cursor=0, one allowed
  bitmap bit. DTC response selects ToggleBits ROM at D9E3
  (1FE6), increments Y twice per skipped group (2016/2018).
  2037 saves this *table pointer* and 205E restores it, not
  caller Y=0400. 20A1 -> 1F17 -> 1F33 RTS does not reload Y.
- 1DB2 call returns; 1DB5 INC0486; outer state returns.
  144B DRB inactive path 1459->14D1->1563 (request bit4 clear)
  reaches AIS/link tail with unchanged Y.
- With LinkStatus/BitFlags gate clear, 15ED..15F3 uses Y as
  companion IO base. ROM byte Y+3 supplies a branch instead of
  intended 0403. If bit0 set, jump to 16AF BSET 03,Y,#01,
  then restore OC1 mask/RTI. If clear, 15FB BSET 00,Y,#08
  then link path. Intended peripheral writes replaced by
  accesses to ROM-address range in this selected scenario.
  Hardware response to those writes not modeled.

Enumerated 46 single-bit DTC fixtures with nonzero descriptor
code and ROM masks accepted; 26 ROM bit0 set, 20 clear.
Examples:
  RAM0136 mask02, count1, cursor0 -> code0340,
  exit Y=D9E3; read D9E6 bit0 clear -> 15FB writes D9E3.
  RAM0138 mask02, count1, cursor0 -> code0403,
  exit Y=D9E5; read D9E8 bit0 set -> 16AF writes D9E8.
These are selected register/address witnesses, not full request
reception or hardware traces, and not probability. DTC bitmap
and status fixture reachability and actual link behavior require
bench verification. The code pattern already exists in OEM source,
not introduced by sentinel correction; exact historical behavior
across every OEM binary not checked. Do not claim calibration
corruption or confirmed engine failure. Separate this issue from
main scratch overlap: these selected wrong addresses are in ROM.
Do not close remaining OC1 Y sites solely by assuming Y=0400.

## Next
Priority: full selected OC1 diagnostic trace including Y across
1448, CheckForBadMAP and DTC response/continuation, assess isolated
Y-preserving wrapper or reinitialization only after proving
caller ABI/flags/stack and available bytes; no speculative patch.
Finish remaining TIC1 stack/address ranges, all OC1 buffer pointers,
Temp3/4 preservation, HPRIO subsequent entries and COP elapsed
timing. Active DRB/shutdown, DTC atomicity, full regression and
bench remain open. No working ROM/OEM/calibration, CI, published
BIN/XDF, AIS/RPM or 8000 RPM qualification.
