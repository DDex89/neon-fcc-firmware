# FCC Stock S01 F04 — runtime counter boundaries and native accumulation

2026-12-05 · FCC-stock/S01/RUNTIME-29. Preflight register b7131c65b9af446941b9fdb9ea57e66e7c995cec. Preserve parallel C4 RAWREF-24/25: 67 raw matches structurally categorized,33 open graph entries, no allocation. Reuse RUNNING-KEYOFF-28, LINK-SUPPLY-27, prior heater admission/retention work; no repeat of isolated heater matrices.

## Source comparison
IncrementLoopCounters_MM at F88C: same retrieved instruction body in all four stock families, including wrap, saturation, stall snapshot and SubLoopRequests. Source blobs 35_utilities.asm: B4CC 3aaf90146246e9da697e5889c302e88faa5c12a5; B4C2 428b2af439169f77683a19e88379b1d3e7e7ad56; B4F3 1a604bf707cbf265881e38d870a7e64b559d2746; B559 02b89e62358b30a24fb9fa880f682ae5ed57a0ae. Source equality only, not native execution of other families. Counter B2 increments each MainSubLoop, B1 saturating increments on wrap, 38 saturating increments on wrap if 71.7 clear. The subsequent stall detection checks 5D>=2 and copies updated 38 to B3; this order matters on coincident wrap/stall. Both reconstructed B4CC CC96=70h=112. Nominal source cadence 2.75s per wrap gives 308s, not measured elapsed-time guarantee.

## Selected native boundary matrix
Two reconstructed B4CC inputs length60928, pinned connector blobs checked against previous identities; no fresh SHA256. Actual F88C suffix through return to synthetic caller, no IRQ injection. Per ROM 4 loop values (0/127/254/255) x3 key counters (0/254/255) x5 runtime (0/111/112/254/255) x2 stopped states x4 cam-overflow counts (0/1/2/4) x3 request masks (0/55/FF) =1440 cases. Nine grouped predicates per case: loop, requests, key time, runtime, stall snapshot, flags71, AIS, closed-loop flags, activity/AIS timer. Both ROMs:2880 cases,25920 checks,zero mismatch. runSlice clock does not supply a meaningful duration here (reported maxCycles0), do not use this field as timing evidence. Not a natural full-runtime or full IRQ reachability proof.

## Native unseeded accumulation
Existing engineProbe, chronological clearWins/wordBus/gated PA, AN1=190,850rpm phase119,24 cycles plus6000 E drain; no direct RAM seed, existing conditional undefined FDIV policy unchanged. Two completed continuous profiles,312 Main entries and311 F88C entries each,381 phase dispatches each,zero reported wrong steady dispatches. One actual wrap per ROM, then B1 and38 both increment from0 to1; four counter-change predicates across both traces,zero mismatch.
| ROM | B2 wrap E | B1 increment E | 38 increment E | final E |
|---|---:|---:|---:|---:|
|5007033|5865509|5865546|5865570|6882472|
|5269718|5858512|5858549|5858573|6882473|

First runtime increment at about2.933/2.929s from model RESET at2MHz, not steady inter-wrap period (only one wrap observed). At final observed F88C entry B2=45, runtime=1, key time=1, flags71=21h. No new confirmed defect. Threshold 112 read from ROM, no full 112-wrap execution or new heater admission test. Full qualified heater/save/reset remains open; existing selected seeded heater evidence separate. [Saved SHA-gated runner](https://github.com/DDex89/ECU-Test-Bench/commit/a34859783b559d6317019afc057739adfa48c12a), same functions executed in-session, standalone CLI not launched. Next conditional runtime boundary-to-qualified heater composition with explicit seed disclosure, then uncompressed natural runtime if execution budget permits. F01–F03 separate. No firmware, ASM, calibration, XDF, CI or hardware changes. S01 OPEN.
