# FCC DRB high-speed table bounds and DRBIII register ownership — 2026-12-04

Research ID FCC-HC11/5007033/DRB-FAST-TABLE-01. Independent non-O2 slice by user direction; no change to O2/CCD/EEPROM owners. FCC source main commit 3f33133186648626bb2e2ff98218a6e61d992b80. Reviewed [handler source](https://github.com/DDex89/neon-fcc-firmware/blob/3f33133186648626bb2e2ff98218a6e61d992b80/src/code/02_charging_drb_ram.asm), [OC1 caller](https://github.com/DDex89/neon-fcc-firmware/blob/3f33133186648626bb2e2ff98218a6e61d992b80/src/code/01_isr_toc1.asm), [5007033 calibration](https://github.com/DDex89/neon-fcc-firmware/blob/3f33133186648626bb2e2ff98218a6e61d992b80/src/cal/5007033.asm), [5269718 calibration](https://github.com/DDex89/neon-fcc-firmware/blob/3f33133186648626bb2e2ff98218a6e61d992b80/src/cal/5269718.asm). Source and finite input enumeration only; no ROM execution.

## DRBII
$144B checks DRBSerialMode.7, SCSR error bits 1..3 and RDRF. $145B reads SCDR. Commands F2/F4/F6 select raw low-page / FASTDAX / FASTDA mode respectively; FE clears mode. Raw mode X=zero extended B. $14A6 FASTDA checks FASTDT=5F (strict unsigned B<95); otherwise returns FF. Both calibration sources have 96 annotated FASTDA words including the dc.w EEPROM8 and the trailing zero words: 95 selectable, one unselected. FASTDAX at $14A1 has no matching range check. $14B3 calculates 2*B, adds table base, loads pointer, then reads pointed byte at $14CC; $14C8 conditionally suppresses B6/B7 high-address region when BitFlags72.0 is set. No special FFFF sentinel guard is visible.

Parsed both calibration sources, including internal labels, dc.b, dc.w and dcb.b fills. Each FASTDAX section ends before TMPAMB, 446 bytes / 223 words, including 62 FFFF entries. Enumerated all 256 input bytes after valid SCI reception with a selected mode, using the source branch conditions (not machine execution):
- Four command values bypass data dispatch; 252 other values enter raw mode read.
- FASTDA 95 accepted, 157 rejected.
- FASTDAX 223 in-section indices (62 FFFF pointer entries), 29 beyond annotated section. These are table-domain counts, not observed hardware transactions. Actual adjacent data words and resulting reads require byte-identical ROM replay; do not classify as RAM corruption or claim host protocol intent.
- Qualified OC1 source has direct jump to DRBII; ordinary path falls through via ISO and charging code. This does not establish serial timing or all activation preconditions.

## DRBIII
Compared full source suffix beginning XmitRequestedRamLocation_DRBIII across src, src_b4c2, src_b4f3, src_b559: identical text in all four. RAM symbols 049B/049C/049D are separate bytes. $1549 loads cached byte 049D into A, clears 049B, then $1560 writes B to SCDR; B retains received value on this branch. This is a source-level register/response discrepancy, not an established protocol defect: intended semantics and direct/indirect reachability of DRBIII unresolved. Do not conflate with DRBII or rename cached data without protocol evidence.

## Remaining
Qualify DRBIII callers/ROM reachability, actual table boundary from built image, permitted diagnostic client index domain, selected accepted OC1 SCI replay and read-side MMIO effects. Preserve existing stock semantics until evidence supports a change. No firmware/calibration/CI/hardware or standalone CLI changes. EEPROM deferred.
