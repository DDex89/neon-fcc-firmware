# FCC Stock S01 F04 — CCD/DRB queue order and passive IRQ controls

2026-12-04 · FCC-stock/S01/QUEUE-ORDER-23. Preflight JSON register cf42c411a8aac4c6d365a9f723288fe720a337be. Reuse EEPROM-COMPETITION-11 (360 selected CCD/DRB admission fixtures,1800 checks), OC1-DIAGNOSTIC-LINK audit (Enhanced-255 selected paths), C4 RESOURCES-13/RECLAIM-14 and CRANK-STOP-22. No repeat of prior admission matrices or Enhanced tests.

## Four-family source comparison
For each direct store to DRBOffsetStored_HB in 11_ccd_data.asm and 13_drb_sci_diag.asm, take 12 preceding lines, store line,11 following lines. Strip semicolon comments, trim, collapse whitespace, discard empty. CCD lines 307 and357:22/20 normalized lines; DRB lines759 and992:19/21. All four families exactly equal for these 82 normalized lines each,328 total. Source agreement only.
| Family | CCD blob | DRB blob | Main blob |
|---|---|---|---|
|B4CC|17db50d4dbe7e57068e83b95f80b88e6d7974e2d|2bafdc8d9a445a83891a9b747969a6659c893c5b|db776581dac900ab2685ebbb5698cdf770322fa8|
|B4C2|0875da70e02ba3ce7874bab98f2a0ee2d8a85422|60a84a2813f34c4888ff4b6685c96184733bbdfc|9afa19a082c5196c07d03819f4a72087d77044a6|
|B4F3|07521a28065f9a1afb31edeadfb9ae3e5e086f89|3640b8d9897759525e5607886cf3401b48fc11d8|ad21e179235b37b6cf3800eaddf8aac243ae0502|
|B559|15312bfea5e53ddc18a5351f91f2f5d3dc8bbe8f|9efe1069c225a809f77f229f1e6e5789ebf1768f|298f71f79a8184fd1f94ed8299d594e08764956e|

MainSubLoop direct JSR order checked across all four: B4CC55 calls; others65. Relative order of existing EEPROM producer/service, serial input/dispatch, CCD processing and Link update identical; the other three have an additional early EMR call. Direct call order is not a complete call graph or guarantee of IRQ isolation.

## Passive native controls
Existing engineProbe, candidate waveform, chronological clearWins/wordBus/gated PA model; eight cycles plus6000 E drain. Both reconstructed B4CC images length60928, connector blob IDs checked against previous pins; no fresh SHA256. No diagnostic messages or additional RAM seeds, no externally requested EEPROM writes. Observe five named routine entries per Main pass, queue projection at instruction boundaries and accepted IRQ stack. Existing engineProbe conditional undefined-division policy remains unchanged. Prior waveform phases reused only as passive new observation controls, not new independent waveform qualification.
| ROM | rpm/start phase | complete Main passes | ordered entry checks | IRQ entries | phase dispatches |
|---|---|---:|---:|---:|---:|
|5007033|850/119|106|532|780|125|
|5007033|3000/500|27|137|365|126|
|5269718|850/119|106|532|780|125|
|5269718|3000/500|28|142|365|126|

Four complete controls,267 full Main passes,1343 checks (includes final two entries in each partial pass),2290 IRQ entries,502 phase dispatches, zero order mismatches or queue projection changes. No pending/continuation at observed entries. This is an idle-queue negative control, NOT active publication reachability, protocol qualification or absence of races in all contexts. No new confirmed firmware defect. Saved [SHA-gated passive runner](https://github.com/DDex89/ECU-Test-Bench/commit/8a3510b238b9de5566055298ec1d90113cfbce96); same observation function executed in-session, standalone not launched.

Next: safe isolated queue consistency/ownership model and Link/DTC cadence, then natural shutdown. Active CCD/DRB publication lifetime still open; no live diagnostic commands or hardware access. Earlier720 synthetic FDIV blockers and unseeded diagnosis remain separate. F01–F03 and parallel lanes untouched. No firmware, ASM, calibration, XDF, CI or hardware changes. S01 OPEN.
