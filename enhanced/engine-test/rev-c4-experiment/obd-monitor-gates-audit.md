# OBD monitor availability and BC special ramp gates — 2026-12-01

## Scope
No ROM changes. Default C4 and separate C4+AIS remain at the previously
recorded identities (193 and 228 differing bytes relative to C3).
Reconstructed both patch lists with signature checks and checksum
correction; checked the exact C3 and both reconstructed images.
No CI, no published BIN/XDF, OEM src/ untouched.

## Dormant scheduler: B4CC / 5007033
The original annotated source src/code/33_map_diag_utils.asm describes
the OBD scheduler $E9C5 as not called in B4CC (both 5269718 and 5007033).
Independently scanned every adjacent ROM word from $1200 through $FFFE
for the scheduler address and all ten actual monitor entry addresses.
In all three images, exactly five words equal E9C5:
- $B377/$B3AE: overlapping address/operand bytes in instructions
  accessing $01E9; not an executable target.
- $E91A/$EA51/$EDF8: immediate CPY #E9C5 table-end comparisons.
The ten monitor entry addresses occur only as aligned routine fields
in the ten 14-byte records $E939..$E9C4. No absolute call, jump or
additional literal pointer to those entries was found. This confirms
the annotated dormant-dispatch explanation, but does not prove absence
of every dynamically computed address or branch into an interior.
Do not generalize the result to B559/B4F3/B4C2 or other FCC variants.

## Descriptor versus executable availability

| Monitor (actual table entry) | Status RAM | Descriptor | Raw flag byte | Descriptor enabled |
|---|---|---|---|---|
| O2 response $9881 | $010E | $D813 | CB | yes |
| Catalyst $428A | $0111 | $D863 | CB | yes |
| Secondary air $2F58 | $0112 | $D85B | 0B | no |
| EGR flow $6A22 | $0115 | $D653 | CB | yes |

The monitor identifiers in some earlier ramp comments were swapped:
$010E is O2 response, $0111 is catalyst, as established by the table.
EGR flow monitor is separate from active normal EGR control.
Secondary air additionally returns immediately at $2F58 when
CONFIG2 ($B812) bit 7 is set; actual calibration is $80. Its
state-machine entry is therefore blocked even if called with default
calibration. No attempt to enable diagnostic monitors.

ObdMonitorInit ($E8EA, reset call $9038) always clears status bit 2
(test active) for all ten records. It sets bit 7 when descriptor
bit 7 is set; it does NOT explicitly clear retained enable bit 7
when a descriptor is disabled. Thus descriptor disabled is not
alone proof that a warm retained status byte has enable cleared.
Checked all 256 input bytes for each record (2,560 per image);
zero resulting active bit 2; 256 retained-enable cases in the two
disabled descriptors combined per image. Actual reset RAM provenance
and arbitrary indexed/service writes still require qualification.

## BC secondary ramp dispatch
At $4BAB the routine clears BC if $66.4 is set or $65.4 is clear.
Otherwise the code selects:
- $010E.2 -> O2 response special interval 6 (CCBE/CCBF);
- $0111.2 AND $043D.3 -> catalyst interval 6/8 (CB8C/CB8D);
- $0112.2 AND $70.4 -> secondary-air interval 1 (CCE6/CCE7);
- otherwise ordinary SECRMP intervals 5,6,7,8.
At $4C09, EGR active $0115.2 overrides interval with CB58=2.
With all four test-active flags clear, abstract dispatch over
all 65,536 $65/$66 combinations yields 16,384 normal and 49,152
reset cases per image. Exact ROM signature verified; this is a
Boolean abstraction, not actual instruction execution across all
branches. 196,608 combinations over three images, plus 7,680
initialization cases. These are not independent firmware variants.

The previous BC special-interval rollover witness is therefore
not a demonstrated ordinary-path defect in B4CC 5007033.
Under the normal-operation assumptions (no computed/service entry,
no arbitrary RAM writes and no more than five events between
maintenance decisions), the prior finite-state closure excludes
BC wrap. Do not change the counter or claim that all OBD functions
are inactive: normal sensor feedback, normal EGR and other fault
checks still execute independently of the dormant monitor scheduler.

## Reproducer and remaining work
verify_obd_monitor_gates.mjs checks exact signatures, table references,
abstract initialization and dispatch; core run on three images,
Node CLI wrapper not independently launched. No full timing proof.
Next: main-loop service gap measurement/bounds, indirect RAM/control
flow resolution including diagnostic isolation, then full latest-image
regression. No new firmware patch justified by this check.
