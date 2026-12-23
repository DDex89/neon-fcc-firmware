# Carry-correlated AIS, fault descriptor timing and sentinel CFG — 2026-12-04

Scope: selected JS cores executed on reconstructed C4+DTC and
C4+DTC+temperature-sentinel candidate, old bytes and checksum
verified. Full root CFG rerun on both, identical timing rows.
No independent Node CLI/Python run, new hash computation, complete
CPU/IRQ trace, hardware or CI. No production ROM, original source
or calibration changes.

## AIS
audit_main_ais_fault_correlated_cfg.mjs
(4567feee893e7cdc2d5f1d6ab7c94594f90c052d).
30 distinct direct JSR sites to 41F6/4241, 20 records at
37DE..382D and 3DA9..3E20; 27 paired immediate BCS sites,
3 sites continue without immediate carry branch. Raw absolute
call inventory and source review; all immediate X loads checked
against record set. Getter selected from record +4 (rather than
any of 20 getters); record +2 zero gate fixed. Carry result
from SEC/CLC tails correlated with immediate caller BCS. Other
conditions overapproximated. The non-BCS sites merge both outcomes.
Local reject cost 14..43 E, accepted 121..352 E across records
(includes getter, RTS, excludes caller). ControlAIS 525..5201 E
(previous maximum 8626): reduction 3425 E / 1.7125ms.
Not all flag/state combinations proved reachable; getter X
preservation, indirect entries and asynchronous scratch remain open.
No AIS behavior or separate AIS-start-delay overlay change.

## Fault processing
5C2F rotates one bit through A, B advances by 3 from 3 to 24,
ninth rotate exits. 8 records at 57F9..5810. Fixed descriptor
flags and nonzero maturity count qualify branch outcomes in 5B0A;
carry-clear and carry-set return costs separately bounded. The
per-bit optional IPL1 write follows descriptor bit4 and carry-set.
| bit | descriptor | flag | count | max E incl scan |
|---:|---|---|---:|---:|
|0|D63B|C3|9|985|
|1|D4EB|D3|10|989|
|2|57F7|3B|127|128|
|3|D633|C3|9|985|
|4|57F7|3B|127|128|
|5|57F7|3B|127|128|
|6|57F7|3B|127|128|
|7|D613|13|10|128|
Flags without 80 take carry-clear short path, not worst-case
DTC publication. 5C2F 11..3627 E, prior max8228, reduction4601 E.
Assume Temp3/4 and caller context intact, stable ROM; no full
indirect writer or ISR scratch preservation proof. Known direct
CrankFaultRequests producers in crank/fuel source OR 80/08/01; restricted
mask89 bound 2191 E (1.0955ms) is separate sensitivity result,
not substituted in main due incomplete writer inventory.
No change to count/bitmap publication or DTC ordering.

verify_main_fault_scan_correlated.mjs
(30f738e990f5338358ca4a42dc2898b5b433642b):
opcode-anchored outer-loop model, descriptor body stubbed with
selected upper duration and compatible carry return. 65536
mask/carry cases, 256 countdown cases, 4080 synthetic arrival
cases (single selected bit before its test or after clear).
No mismatches in consumed order, pending latch or IPL result.
Observed model upper 3627 E (matches formula), restricted mask89
2191 E; 278528 local mask windows 8 E from SEI end to CLI end.
Arrival after own clear remains pending, before own test is
consumed, already-set same bit coalesces. No guarantee of all
real event timing, IRQ delivery or individual event accounting.

## Refined selected Main/COP/F
Key-on, no active DRB, healthy ADC/SCI, prior table/scratch
conditions. 55/55 direct calls structurally bounded.
| interval | min E | max E |
|---|---:|---:|
| MainSubLoop |6514|68013|
| first AA to second AA |2956|36788|
| second AA to main RTS |3414|31081|
| second AA to F AA |3676|31343|
| second AA to H AA |3718|31385|
| F AA to F RTS |894|13096|
Main upper 34.0065ms vs 38.0195ms, reduction8026 E /4.013ms.
No interrupt elapsed time, pacing, caller or selected subloop
in main root. Prior mutually exclusive branch overapprox remains.
Actual no-DRB C4+DTC+sentinel CFG rerun: same timing rows as
C4+DTC, unknown lookup fallback list empty; synthetic 2480
fallthrough count 130505->0, sentinel constraint removed for
candidate. F 994..13196 E (0.497..6.598ms); other assumptions
unchanged. This is not full-image regression, WCET or approval.

## Next
Prioritize actual interrupt I-state and scratch lifetime across
Main/F, including Temp3/4 during 5C2F; audit selected ISR entry
and nested mask delivery, P0 COP interleavings, pacing phase and
elapsed COP intervals. Refine Spark A74B and remaining large
paths only with proven state correlations. Active DRB, shutdown,
DTC atomicity, current-image regression and bench remain open.
No CI, published BIN/XDF, working firmware/OEM/calibration
changes; retain positive-gauge guard and separate AIS/RPM.
