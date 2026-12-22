# HC11-133 — B559 EGR temperature calibration reference inventory

2026-12-06. Register preflight 371 researchDeltas. Following HC11-132. Read-only stock calibration review, no control modification or emulator execution.

Source: neon-fcc-firmware revision b34c1ffef222a4c03d57dbb6d8c89addc11988f4, docs/en/code_bases.md, blob 5d103594dd486fde5081fb1504edff550624a670. All 11 buildable B559 calibration sources fetched at that revision. The 11 source blob identities agree with the HC11-132 inventory. Two named EGR temperature fields per file were read and compared with the documented values: 22/22 observations agree. Ten variants share one group; 5013113 is the second group. This matches the partition found in HC11-132 for the selected purge calibration fields, not whole-image equivalence. The documented nominal temperature encoding gives a one-degree difference between the paired fields in both groups and an eight-degree offset between groups.

Reuse the existing HC11-132 source manifest rather than duplicating it. No claim of actual transition behavior, complete EGR operation, physical temperature accuracy or emissions validation. This is a documentary source inventory, not an independently executed control model.

F02/G8 OPEN, G6/G7 PARTIAL, G9 DEFERRED. Historical 77 leaf paths / 513371415 assertions unchanged; 22 documentary observations counted separately. No executable, model, firmware, calibration, CI or hardware changes.
