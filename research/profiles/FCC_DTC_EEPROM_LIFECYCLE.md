# FCC DTC slot lifecycle and multi-byte EEPROM publication — 2026-12-04

Research ID FCC-HC11/5007033/DTC-EEPROM-LIFECYCLE-01. Follow-up to [EEPROM failure](FCC_EEPROM_FAILURE_AUDIT.md), not a repeat of successful writer matrix or O2 heater. Source FCC revision a35301ac77e699b4227fe222c3e7ec9a0a92825a. Executed selected actual ROM instructions on published C3 blob f17b24f3143d2059c68738b288a9c0f76b04d8e5 (previously SHA256 verified 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b) with existing Test-Bench HC11 CPU and mutable synthetic EEPROM. No complete latest-composite qualification, no physical programming or CI. No O2 tests.

## DTC slot reclamation

$5DF0 ages nonzero slots $54/$55 only when MainCounter $B2=0: decrement respective $56/$57, clear ID only if resulting count zero. Initial count zero wraps to FF. Actual selected 4608 cases = 2 slots x 3 IDs (0,31,44) x 256 counters x 3 main counts (0,1,255); 13824 assertions, zero mismatch. Set $71=80 to exclude unrelated drive-trip aging. $542C EraseErrorCodes actual four fixtures (counter0/1/10/255) clear fault lists, bitmap and $59.2 but leave $54..57 unchanged. Warm/cold RESET clears all four via common RAM clearing range. No claim slot0/1=nonzero,count0 is normally reachable.

Combined writer + age routine in source order (writer then age), main counter advanced modulo256 externally, no other main calls or competing faults, EEPROM never changes. 15 scenarios (count0,1,2,10,255 x start main count0,1,255); all eventually record DTC63 and abandon. For start0:

| Initial count in both occupied slots | First free pass | First DTC63 slot | Completion pass | Program enables |
|---:|---:|---:|---:|---:|
|0|65281|65283|65303|32651|
|1|1|3|23|11|
|2|257|259|279|139|
|10|2305|2307|2327|1163|
|255|65025|65027|65047|32523|

All 15 finish within 65558 synthetic passes. This qualifies the prior 16-call persistent-retry witness: absent replenishment, aging eventually allows maturation. No general elapsed deadline, real write endurance, or normal reachability proof. Actual replenishment/IRQ races may change outcomes. Do not convert synthetic pass counts into physical time.

## Shared diagnostic flag: actual handler chronology

CODE5a0c ($5A0C) consumes LinkStatusFlags EB.2, calls descriptor44 (08 threshold, flash53, flags C3, bitmap13E.4, P0605) and sets $59.2 on maturity. Selected forced Link status bit repeated 9 times actually matures the code; no real Link fault trajectory. EEPROM code63 descriptor31 (0A threshold) matures after 11 failed compares. Two chronological fixtures:
- Link first: actual code53 bitmap and list44, then EEPROM one enable/failed compare drops pending; no 13C.1, no code63 list entry.
- EEPROM first: actual code63 bitmap/list31, then nine Link observations register code53 too. Both bitmaps set; list ends31,44.
This proves asymmetric suppression for selected real code paths, not merely a seeded common flag. $542C clears shared flag but not pending DTC slots. Reset and diagnostic erase timing remain distinct. Source direct setters are $5A0C and $69E1 path; indirect writers unresolved.

## Multi-byte producer F8DD

In B4CC Main, F8DD is called immediately before 69AF. Queue uses pending $72.0 and continuation $72.1; no success token distinguishes confirmed compare from abandon at 6A0D. Request $6B.2 (mask04) produces B616=4A, B617=B5, then B613=00. Request $6B.3 (mask08) produces B616=EE and B617=EE (invalidate). Each stage is a separate byte transaction. Source triggers: diagnostic path in src/code/05_asd_relay.asm sets mask04; running-count and AC routes in F8DD/src/code/07_air_conditioning.asm set mask08. Do not assign business meaning beyond observed source. $6B.1 (mask02) checks pair during normal F8DD (only after pending clear); this is not the same as startup predicate at 8FC1..8FEB using EEPROM7/EEPROM6 and !=4A. Need distinct field/address inventory before assigning names.

Eight actual producer/writer fixtures: marker or invalidate x neither/first/second/both pair bytes fail. Initial marker FF FF; invalidate 4A B5; B613=03, seeded request, stopped flag, even counter, no age routine; run F8DD then 69AF until request/queue clear, synthetic commit on enable except failing selected addresses. Persistent failure matures DTC63; results:

| Request | Failure | Final B616 B617 B613 | Program enables | DTC63 |
|---|---|---|---:|---|
|marker|none|4A B5 00|3|no|
|marker|first|FF B5 00|13|yes|
|marker|second|4A FF 00|13|yes|
|marker|both|FF FF 03|13|yes|
|invalidate|none|EE EE 03|2|no|
|invalidate|first|4A EE 03|12|yes|
|invalidate|second|EE B5 03|12|yes|
|invalidate|both|4A B5 03|12|yes|

All eight clear request and queue. Key finding: even if marker byte fails, producer proceeds to next byte and may clear B613, despite invalid marker. If both invalidate bytes fail, original valid marker remains while request clears. No transaction-wide readback or rollback. Intermediate flag6B.1 may be stale until subsequent idle F8DD. Actual isolated F951..F966 all 65536 pair combinations (initial flag set), zero mismatch; only 4A B5 accepted. This rejects mixed marker values in steady normal reader; it does not guarantee counter reset or successful invalidation. No power-loss or real EEPROM timings in this matrix.

## EMR ring and remaining work

Compared normalized instructions of EmmissionMaintenanceRemider1_MM 68BE..69AE across B4CC/B559/B4F3/B4C2: all identical. This producer is not scheduled in B4CC; other three schedule it (prior source audit). It uses same continuation flag for 5A/A5 validity bytes and high/low ring counter. $6922 finds successive word difference=1 and selects maximum; second byte recomputed at 699B from predecessor (saturated FFFF). Need separate scheduled-family and torn-ring trajectory validation, source proof of ownership for overlapping continuation, arbitrary DRB access, full composite fault-helper replay, real DTC atomicity/IRQ. Preserve O2 agent work separately; current latest commits b9b75c5/df912fc/54639c1 are O2 evidence only, not duplicated.

No firmware, calibration, CI, or hardware changes. JS test functions executed in-session; standalone CLI for this delta not saved/run. No claims of whole-system liveness or corrected firmware.
