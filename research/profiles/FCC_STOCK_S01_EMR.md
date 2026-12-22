# FCC stock S01 — multi-byte EEPROM, EMR ring and continuation conflict

2026-12-04 · FCC-stock/S01/EMR-03. Source pin 3751ac8cd0c7cc11ca1755f92383c83820a1f058. Central preflight 64d71d8ebe9ce7696c0065da534dc4407bb6afac. Reuse stock restoration from SHUTDOWN-01 and EEPROM-02, exact previously SHA-256 verified B4CC 5007033 and 5269718, same fetched Enhanced-255 inputs, no new full hash computed in this session. Existing HC11 CPU with mutable EEPROM B600..B7FF separate from ROM. Synthetic erase to FF, program by AND, no physical timing/endurance. No changes to firmware, calibration, CI, hardware, or Enhanced research.

## Scope and scheduling

B4CC Main calls F8DD then 69AF; EMR 68BE dormant in Main. B559/B4F3/B4C2 Main calls 68BE, F8DD, 69AF in that order (23_main_loop.asm lines109–111). 198 normalized nonempty source lines from EmmissionMaintenanceRemider1_MM through writer before MonitorEgrFlow identical across all four families (including labels); this extends earlier EMR-only source comparison, not a rerun of all-family ROM tests. Selected actual instructions executed ONLY on both B4CC images, with explicit 68BE calls for scheduled-family surrogate. No claimed whole native B559/B4F3/B4C2 replay.

## F8DD multi-byte lifecycle on stock

20 fixtures per ROM: marker or invalidate request (6B mask04/08), failure address none/first B616/second B617/both/counter B613, shared flag59.2 initial clear/set. Initial marker FF FF or invalidate 4A B5; B613=03, stopped flag71.7 set, countdown2. F8DD then69AF each pass with B2 increment externally; no DTC aging or competing fault calls. Separate erase/program model. End when pending, continuation and request clear, then extra F8DD to read marker. All 40 complete, identical traces between ROMs, 120 grouped predicates (queue/request clear, first byte, marker reader). Table with initial shared flag clear:
| request | failure | final B616 B617 B613 | enables | synthetic passes |
|---|---|---|---:|---:|
|marker|none|4A B5 00|3|11|
|marker|first|FF B5 00|13|31|
|marker|second|4A FF 00|13|31|
|marker|both|FF FF 00|13|31|
|marker|counter|4A B5 03|13|31|
|invalidate|none|EE EE 03|4|11|
|invalidate|first|4A EE 03|13|29|
|invalidate|second|EE B5 03|13|29|
|invalidate|both|4A B5 03|12|27|
|invalidate|counter|EE EE 03|4|11|
For marker both failure, B613=00 here; older C3 fixture reported 03 under a different bus/pass policy, do not treat results as interchangeable. All marker/invalid requests clear despite failed verification on individual bytes. Reader 6B.1 matches exactly 4A B5 in these fixtures. Counter failure also permits valid marker with counter not cleared. No transaction-wide success/rollback. Pre-set shared flag shortens retry but does not prevent other byte attempts.

## EMR ring

72 selected successful fixtures per ROM: latest 7,254,255,256,1C9B,2756,3937,FFFE,FFFF x8 rotations. Seed eight consecutive ascending unsigned words latest-7..latest; mark 73.1, B610/11=00, call 68BE/F8DD/69AF sequentially each external main pass. Target oldest slot overwritten with min(latest+1,FFFF), magic pair 5A A5 only for 1C9C/2757/3938, otherwise 00 unchanged. Actual EEPROM latch addresses confined to expected target word and optional magic pair. 144 fixtures, 576 grouped predicates, zero mismatch. 5..19 synthetic passes; no physical deadline. Not arbitrary corrupted rings or full native scheduling.

## New conditional liveness witness: ring request during magic continuation

Shared continuation 72.1 has no explicit producer owner; 73.1 ring takes priority over 73.0 magic. At 6970 ring continuation checks CF<=0E; magic high byte queued at CF=10, then writer clears pending but leaves continuation. If a new ring request arrives, ring branch clears pending at 6958 but keeps both 73 request bits and 72.1. With no other F8DD request, next scheduled EMR repeats the same failed admission. Static TIC2 producer at B010/B025 adds 1 or 2 to speed pulse counter 002E and sets 73.1 if result zero; CONFIG2.5 controls increment. B559 source checked, not assumed identical absolute layout for all families.

Forced-state screening: 9 offsets (00/02/0E/10/11/13/16/17/FF) x3 request bit combinations 1/2/3 per ROM, continuation set, pending clear, no F8DD requests. 54 fixtures, identical traces, 40 still stuck at 40 synthetic passes (20 per ROM); not normal reachability or failure probabilities.

Composed actual accepted IRQ witness: 8 fixtures per B4CC ROM. Seed ring words100..107, magic FF FF, 73.0 set, stopped flag, countdown2. Execute 68BE and writer at B2=0 then compare B2=2: magic first byte becomes5A, second FF, 73=01,72=02,CF=10. Set VSS count FFFE or FFFF; four TCNT/TIC2 values 0,0100,1000,8000; invoke actual vector FFEC (AFFA in both images) with I=0, execute until RTI to 1200. All 16 accepted and returned, no emulator errors. In both images increment1: FFFE control -> FFFF and73=21, FFFF ->0000 and73=23. Resume 40 selected passes 68BE,F8DD,69AF. Eight controls complete 5A A5 and clear continuation/request; eight overflow witnesses remain 73=23,72=02,CF=10, magic5A FF, zero subsequent enables. 37 or44 ISR steps respectively, not E cycles. No full scheduler/other producers injected. The witness uses seeded near-wrap counter and manually invoked dormant B4CC EMR; source establishes relevant schedule and TIC2 request in B559, not full natural active-family trajectory or permanent hardware deadlock. Record as conditional stock liveness defect pending exact scheduled-family replay. In key-off, continuation can hold countdown via writer only while pending; here pending is clear, so do not claim power-hold indefinite.

## Evidence and next

Total 254 selected fixtures (40 marker,144 ring,54 forced continuation,16 IRQ composition), 696 grouped assertions on marker/ring, zero mismatch in those predicates; remaining fixtures are observed traces, not all passing cases. Existing C3 DTC aging evidence not counted as Stock. Test functions executed in-session, standalone wrapper not yet saved. Next qualify exact scheduled-family ROMs (availability/assembly), DTC slot aging + writer + shutdown in actual stock, torn ring scan and reader recovery, active heater S01. No new firmware, hardware or CI. S01 remains open.
