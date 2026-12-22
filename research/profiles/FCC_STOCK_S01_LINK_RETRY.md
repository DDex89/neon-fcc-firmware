# FCC Stock S01 F04 — Link retry initialization and diagnostic admission

2026-12-04 · FCC-stock/S01/LINK-RETRY-26. Preflight JSON register 1e5d8676a9a5cb3399b2d15977304893e4954ad0; no newer delta. Reuse QUEUE-LINK-CADENCE-25 and EEPROM-COMPETITION-11; four instrumented repetitions, not four independent new waveform profiles.

## Four-family static comparison

Normalize by stripping semicolon comments, trimming, collapsing whitespace, removing empty lines, from named label to next separator comment. LinkError 15 lines, Load05Into0167_SM 16 (includes adjacent constants), LinkRegisterUpdate 82, CODE5a0c 12, UpdateErrorTimersAndPossiblyClearErrors_MM 50, SubLoopD 6. All six spans equal across B4CC/B4C2/B4F3/B559:181 normalized lines per family,724 total. This is source equivalence, not native execution of other families.

| Family | 04_ccd_bus_battery.asm | 15_fault_monitors.asm | 23_main_loop.asm |
|---|---|---|---|
| B4CC | 0e3ffcd13a11a8434a49c3e0ef5086331b52e3d1 | 40e540691e603759618882bfb998edcc4d320cd4 | db776581dac900ab2685ebbb5698cdf770322fa8 |
| B4C2 | 4b91e3cdd99b921175282441e88e3ce6c1a492e4 | fa67dcf837d4deec0b7b4ebad56a1e756e707b04 | 9afa19a082c5196c07d03819f4a72087d77044a6 |
| B4F3 | bf6d61744212e32d0cce76df540911b4f30a8d19 | 2733e1de15d503552772d72533f69c342ad7dd1e | ad21e179235b37b6cf3800eaddf8aac243ae0502 |
| B559 | b6fed80635f578b48a70d65fe6d253d6afed96f0 | 5a5bf7e3a226745318c023ba8c9c355f79f90c16 | 298f71f79a8184fd1f94ed8299d594e08764956e |

## Passive native observation

Existing engineProbe, chronological clearWins/wordBus/gated PA, candidate phase119/eight cycles/6000 E drain. Two reconstructed B4CC images checked against prior connector blob identities, length60928; no fresh SHA256. No additional RAM seeds or diagnostic commands. Existing conditional undefined division policy unchanged. First error before first reload in all four traces; cold model initial retry byte zero. At store197E observe modulo decrement except old1 ->10 decimal, at1986 verify reload5. First error E55120/55102 for respective ROMs. First reload and first zero-result recovery below are instruction-entry observations.

| ROM | RPM | first reload E / prior count | first zero-result retry store E | LinkError | reload | 1->10 transitions | grouped checks |
|---|---:|---|---:|---:|---:|---:|---:|
|5007033|850|222583 /212|240923|590|7|56|597|
|5007033|3000|351977 /181|369943|174|1|10|175|
|5269718|850|222472 /212|240905|590|7|56|597|
|5269718|3000|350166 /181|369848|174|2|10|176|

1545 grouped predicates, zero mismatch;1528 errors and17 reload entries,132 zero-result transitions, four initial 00->FF. Four completed traces,500 phase dispatches,zero reported wrong steady dispatches. This establishes selected model ordering; initial zero is model cold-state evidence, not proof of all real retained/RESET configurations. No new confirmed defect.

Diagnostic gate at5906: all267 entries rejected by BatteryVolts below A2; zero heater/countdown rejections in the chosen classification priority and zero admissions. No observed EB.2 transitions, no CODE5A0C entries. DTC service5DF0 called267 times, but Counter_MainLoop==0 on only8 entries (2 per run); these are aging admission opportunities, not actual slot decrements. Source dispatch tables L5841/L5861/L5881 in reviewed spans do not name CODE5a0c. Search returned its definition, not a caller; raw ROM word scan 1200..FFFF excluding EEPROM B600..B7FF found zero 5A0C words per image. Raw scan is not a decoded indirect/relative reachability proof; label remains unqualified/dormant candidate, not deleted. Battery rejection alone does not prove that reporter would be reached at normal battery voltage. Do not treat LinkError entries as code53 reports. Earlier synthetic reporter matrices remain conditional.

[Saved SHA-gated runner](https://github.com/DDex89/ECU-Test-Bench/commit/11c1c3b7357a34ee6ed69dd0e4da31ebab556180), same function executed in-session, standalone CLI not launched. Next reconcile remaining source reachability and qualified supply premise, then natural running-to-key-off/Heater/RESET; actual CCD/DRB publication remains unqualified. F01–F03 separate. No firmware/ASM/calibration/XDF/CI/hardware changes. S01 OPEN.
