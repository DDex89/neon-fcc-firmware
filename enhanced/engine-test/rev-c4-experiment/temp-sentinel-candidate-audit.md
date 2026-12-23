# Table-only temperature terminator experiment — 2026-12-04

Scope: experimental overlay on exact reconstructed C4+DTC cursor.
JS SHA-256, old-byte checks, checksum, calibration/vector comparisons
and selected verifier cores executed. Python builder / Node CLI not
independently launched; no full HC11/peripheral trace, hardware or CI.
No release BIN/XDF, no edits to original source or working firmware.

## Design decision

Prefer table-only redirection over a code-cave null-pointer guard:
each four-byte terminal record 00 00 00 00 becomes
address_of_own_third_byte (16-bit big endian), 00 00.
The third byte is an existing immutable ROM zero; last byte retains
the zero output flag. Eight records:
244C->244E, 245C->245E, 246C->246E, 247C->247E;
24B0->24B2, 24C0->24C2, 24D0->24D2, 24E0->24E2.
No instruction, threshold value, flags field, RAM allocation,
stack depth, code cave, vector, IRQ mask or watchdog change.
This removes TrapCause dereference without erasing the trap log.
The second routine 24E4 is disabled in CONFIG2=80, but tested
as enabled in selected abstract fixtures.

## Exact image and build

build_temp_sentinel_experiment.py
(af2fa6416cde984eb4747e22575602128c0543e6).
Independently recomputed SHA-256 from fetched bytes:
C3 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b
C4 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda
C4+DTC 538d6acc6be1dced001b4135959af50280288baedf2d5ec5ed24c4aaa64f4df8
candidate 7ad64a152073fbb62fd5013cf31b3364c9e2d48e202a53ab40e2ca53ea9a0578
17 changed bytes vs C4+DTC: 16 pointer bytes plus FF50 19->39.
Checksum 33 hex, all 145 calibration manifest entries and vector
bytes FFD6..FFFF verified identical in reconstructed images.
Builder requires exact input/output hashes, old record bytes,
manifest nonoverlap and opt-in --bench-only --out; not run
independently. C4 positive-gauge guard untouched; AIS separate.

## Selected routine equivalence

verify_temp_sentinel_candidate.mjs
(d0dfd0e7640e39d061d6981c13e774dd996a28d8, corrected prefix timing
7d0e3a90ade153f953b0627bbec81b959b8f2b18, re-executed corrected core).
Byte signatures of entire 2480 and 24E4 routines verified.
For each enabled routine 65536 temp/status pairs compared against
original TrapCause=0 with candidate TrapCause=FF. Additionally 262144
cause/group/temp fixtures with varied preserved flag bits per
routine. Total 655360 paired fixtures, zero mismatches in status,
A/B/X, selected NZVC, iteration count or modeled cycle count for
first sweep; second sweep checks status, steps, no RAM00 read.
No selected candidate reads RAM00. The terminal-pointer identity
establishes independence from RAM00 for arbitrary status values.
Not full instruction execution, not a claim about physical ADC.
Interrupts, stack ABI outside selected paths, asynchronous
status writers and actual reset state still require integration.
The disabled 24E4 branch is unchanged; 14 cycles, no table access.

| routine | enabled iterations | E cycles incl RTS | extra stack/cycles |
|---|---:|---:|---:|
| 2480 | 1..4 | 64..142 | 0/0 |
| 24E4 | 1..4 | 70..148 | 0/0 |
Nominal E=2MHz. Initial verifier 2480 prefix mistakenly used
21 rather than 19 E cycles; fixed and re-executed. This agrees
with prior 2480 bound 64..142. The established F bound
994..13196 E (0.497..6.598 ms) remains numerically unchanged
under remaining prior conditions; sentinel TrapCause=0 premise
removed by design. No full CFG rerun for new image yet.
Prior cause80/ADC196/cold scale/temp127/group0/low flags0
witness: candidate terminates at 244C after 4 comparisons,
status00 instead of 17 comparisons/statusC4 in old model.
No assertion that actual post-reset trajectory was observed.

## Y ABI difference

At sentinel, Y becomes ROM address instead of 0000; intentionally
not bit-for-bit register equivalence. 64064/65536 cases per enabled
routine terminate at sentinel. Other A/B/X, modeled NZVC and
outputs identical. verify_temp_sentinel_y_liveness.mjs
(2c9dc952be594fb7e71553f0b2fb4ef5e303b984):
raw JSR/JMP inventory 91EC,940D,9410, source agrees.
Selected interprocedural CFG until Y overwritten:
91EF 289 states, kill E25C; 9410 with CONFIG2 disabled 281 states,
enabled 14 states (kill 24FB); 9413 after enabled 24E4 276 states.
No read-before-kill or unresolved continuation in these runs.
Conservative prefixed-opcode handling, CPD #/direct/indexed-X/extended
excluded as non-Y operations. Not whole-program indirect-entry
proof or interrupt register-preservation qualification. Need full
regression, including optional AIS overlay, reset path and IRQ ABI,
before merging candidate into any integrated test image.

## Next priorities
Refine AIS 3514 and fault 5C2F maxima, including actual diagnostic
mask, scratch producer/consumer correlations and error reset.
Then elapsed Main/IRQ/COP/pacing, active DRB and shutdown,
DTC atomicity, full integrated regression and bench qualification.
No automatic CI, no engine approval, no working firmware change.
