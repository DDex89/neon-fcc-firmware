# Main priority loops and nested dispatches — 2026-12-04

Scope: selected structural JS analyses executed on reconstructed C4+DTC
(C3 old-byte overlays and checksum adjustment; no independent hash).
No full CPU trace, hardware tests, independent Node CLI or CI.
No firmware, calibration or original-source edits.

## Bounded loops
audit_main_priority_cfg.mjs (16ec5085adb7abc78d501d0b6129d14e6370743d)
Local loop path summaries use byte signatures, explicit exits and
maximum back-edge repetition, nominal E cycles. Invariants assume
register progress and no interfering mutation of loop bounds.
| Entry | Limit | Basis |
|---|---:|---|
|3306|8|X=B600..B60E step 2|
|4C78|2|B starts zero, INC, compare 02|
|4C8B|2|B starts 0..2, add 03, compare 06|
|4DBE|6|X starts C4DF, through C4E3, one final exit check|
|5EB5|4|B=04, DECB/BNE, 20 cycles|
|752E|12|X=8230..823B step 1|
|B3EA|256|A starts 01, increment modulo256, compare table column count; stable header assumption|
|B528|7|A=07, DECA/BNE, 35 cycles|

Bounds overapproximate mutually exclusive paths; no proof of all
actual loop entry states or table dimensions. B3EA bound is generic,
not the expected production-table count. Remaining alternate FAB0
entry cannot be substituted with FA9D summary without its input
invariant. Main closes 42/55 conditional calls. No WCET.

## Dispatch resolution
Top-level masked tables: AC 2420 (16 slots, 12 unique targets), fan
2A25 (32 slots, 17 unique targets), AIS 3573 (16 slots, 10 unique).
audit_main_nested_dispatch_cfg.mjs
(a8ec7bad87392f85d4f5037d268edae47a7a3521):
AC nested 25C2,2768,2840: tables 25C5,276B,2843, 16 slots each;
fan 2B91,2C78,2D2E,2DB3: tables 2B94,2C7B/2C9B,2D31,2DB6
(16 slots each; both configuration alternatives included).
AIS 4215/4260: getter targets from 8 records 37DE..382D and
12 records 3DA9..3E20, stride 10, pointer +4; 20 unique target
addresses, selected for both call sites as an overapproximation.
Source and binary inventory of table bases; not full register-
provenance proof. Indexed jumps modeled as tail calls.
All three top-level controller calls now structurally bounded
under previous table/ADC assumptions. Main 45/55 (81.8%).
Eight subloops remain conditionally bounded, previous F bound
unchanged and explicitly not a realistic normal execution limit.

## Remaining ten calls (priority)
931E F05E cruise: F0AE and F093/F118/F12F/F1BA
9330 1A1F ASD control: 5260 SCI status wait (no software timeout)
9333 A74B spark: alternate FAB0 entry
9351 ACD9 cutout: alternate FAB0 entry
935D FB10 shutdown/reset graph, separate run vs key-off paths
9385 5C2F fault-bit scan: Temp3 preservation and loop invariant
938E 4FDB DRB receive/alternate serial programming: 6CA8/6CBD,
           RAM copy and flash-poll path, separate service vs running
9391 552D actuator test: 554D
9394 5061 DRB command dispatch: 5078
939A 58A1 link-register reply handling: 5943/597C/59B5/5A84

SCI 5260 LDB SCSR/BPL loop lacks a software bound; nominal
baud/TDRE health assumption must be explicit, not arbitrary cap.
Keep diagnostic/shutdown/programming paths separate from
engine-running timing, with justified reachability conditions.

## Required F follow-up (explicit user priority)
After priority main closures, refine SubLoop F 93F8: trace FA9D
incoming X/count provenance (especially E3C3/E477), prove ROM
table sizes and any RAM pointer constraints; revisit 2480 sentinel
RAM[0000] and actual sensor/trap-state reachability. Recompute F
min/max and mask/COP intervals, replacing the 2241080-cycle
generic envelope only with supported bounds. Do not mark F
timing qualified until these conditions are addressed.
Then whole-main masks, COP checkpoints, dynamic scheduler and
full current-image regression. No firmware change, no BIN/XDF,
no CI; C4 guard retained, AIS/RPM separate.
