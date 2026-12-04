# FCC RESET, trap, retained RAM, EEPROM and key-off audit

2026-12-04. Source-only follow-up to the [central research register](https://github.com/DDex89/ECU-Test-Bench/blob/main/RESEARCH_REGISTER.md). Addresses are B4CC (stock 5007033 / 5269718), not CPU16. The source snippets for RESET decision and MainSubLoop marker store were also checked in B559/B4F3/B4C2; no claim of full code-base or Enhanced C4 equivalence. Existing Enhanced-255 SIL reports are linked, not rerun. No algorithm changes or new CI/hardware tests.

## Reset and trap are different paths

- RESET $8DEB: SEI, SP=$04FF; OPTION=$B9, TMSK2=$11, BPROT=0, PACTL conditional on PA7, HPRIO=$22, OC1M=0, TCTL1/TCTL2=$2A/$1A, CFORC=$38. Temp0..2 cleared; $5FEF computes unsigned byte sum of $0005..0036 (50 bytes) and $0100..014D (78 bytes). Max $7F80, no CRC. D compared with $0003..0004 (BYTE03). X=$AAA5 on match, 0 on mismatch, saved Temp3. At $8E47 common path initializes external I/O then copies Temp3 to BYTE03 and selects warm if marker equals $AAA5. Zero RAM and zero stored sum pass. Compensating changes can collide. The existing annotation claiming an additional pre-existing signature is misleading for RESET.
- MainSubLoop writes $AAA5 to BYTE03 under SEI/CLI after shutdown check and thermostat check, not the computed sum. This value is impossible as a valid checksum. A true RESET with that marker still present must take cold branch. Not a blanket claim about all watchdog sources or all resets before main.
- Trap_IRQ $8D9B (common entry $8D9D): records cause OR BYTE00, copies word at 8,X after TSX to Temp1/BYTE01 (see follow-up: not the saved PC for a standard interrupt frame), sets SP=$04FF and reinitializes hardware, sets BitFlags_AIS=02, copies existing BYTE03 to Temp3, tests marker and branches to $8E47 without checksum. Trap with $AAA5 reaches warm path; with other values reaches cold defaults. Non-maskable and watchdog vector routes need separate exact mapping; do not conflate with physical RESET.
- Warm clearing loops: $0037..00FF, $014E..02FF. Cold: $000B..00FF and $0102..02FF, after explicit MINTHR, knock default, AIS DF, timer 80, error erase and $0101=FF. Both clear stack-region via TSX/decrement through $0438; effective upper bound depends on SP semantics. Retained ranges are checksum coverage, not a promise of byte-for-byte preservation: BitFlags_AIS and other retained fields are explicitly modified during startup.
- Common initialization: external $0400 register offset/value table at $8E2F; SPI and SCI, watchdog, ADC (MAP/BARO, O2, VBAT, coolant, charge, ambient/battery, ASD, TPS), RPM scale bounds, OBD monitor init, conditional prime PW writes to $0424/$0428/$042C/$0430, timer flags/masks and TOC1=TCNT+10, jump SetupMainLoopCounter. No physical injector delivery or timing inferred.

## Key-off state and retention publication

$FB10 checks $0400.6 (high=key off in observed logic); low cancels countdown. Zero countdown starts $17 when cam-overflow count<4, else $09; decremented on call. $FB30 calls ShutDownSubroutineA, masks IRQ, kicks watchdog, runs ROM checksum $56E7, then examines $0113/$0114 bit2. If neither set, $FB4E debounces key-off for 32 iterations, aborts on key-on, forces coil compare outputs and pulses external I/O. If either set, bypass this path (heater routine already performed output actions). $FB8B clears both bits, recomputes RAM sum and stores BYTE03, TAP=$10, writes $0402=A4,$0400=83,$0409=40,$0403=05,SCCR2=40. $FBB6 feeds COP while key-off; $FBC9 requires 64 consecutive low checks, then jumps RESET $8DEB. If key returns before save, normal loop resumes; if after save, RESET tests sum. Hardware hold voltage/ASIC effects not proved. A reset after marker and before save is cold by arithmetic, not necessarily a demonstrated real failure.

### Key-off O2 sub-state machine
ShutDownSubroutineA clears $0104/05/08, builds $0109 high bits from $0113/14.7, sets low nibble=1. Entry requires at least one flag plus battery >= LCC95 and engine-running time >= LCC96; otherwise returns $97D8. On qualified path sets both .2, masks timer IRQs (TMSK1 &=80, TMSK2 &=0F), forces outputs, requests OutputBits2.0 hold and polls LinkInputWordHi.0 (bounded 14 attempts), then low nibble=2, ASD command bit set. $9543 starts TOC2 at TCNT+$C350 and increments $010A. State 2 waits LCC97, samples O2 then state 3; state 3 qualifies response and battery, clears ASD command bit and enters 4; 4 pulses I/O and captures baselines, enters 5; 5 checks trend/drop counters and marks $0113/14 results, terminates at calibrated bounds or no remaining channels. $9779 kicks COP and polls key and OC2 flag; key-on returns via $97D2. Exact rekey path when .2 still set, IRQ/HPRIO behavior, TOC2 W1C collateral, physical ASD polarity/hold and full timing remain open. $97D9 O2LoadTestSample polls ADCTL.7 without software timeout, requests and clears OutputBits2.3, polls LinkInputWordHi.3 with bounded retries; returns four samples and VBAT. ADC progress is a required hardware premise, not a proven WCET.

## EEPROM separate from retained RAM
$B600..B7FF, 512 bytes, excluded from ROM checksum. No bulk adaptive RAM-to-EEPROM copy in inspected shutdown. RESET reads EEPROM7/6 complement condition (EEPROM7 !=4A and ~EEPROM7==EEPROM6 sets BitFlags6b.1). $F8DD foreground service reads EEPROM5, EEPROM10/11 (complement or default PointlessFuelFactor=08), EEPROM7/7a (complement with 4A). CCD_HandleAlarm reads EEPROM4; DRB $15 indirect reads EEPROM when PPROG.1 clear; CAL ID path reads EEPROM12. EMR $68BE producer uses $5AA5 validity and ring records; not scheduled in B4CC, scheduled in other three reviewed main loops. $69AF writer still called by all: alternate main passes, BitFlags72.0 pending; offset/value at DRBOffsetStored_HB/LB, target EEPROM1+offset, reads/clears PPROG, compares/retries; PPROG sequence sets latch, writes indexed byte then enables programming; completion/failure clears pending or reports code63. Sources include CCD and $F8DD queue producers. Exact offset domain, interleavings, erase/write electrical timing and all indirect callers remain open; do not mark unreferenced EEPROM free solely on direct xrefs.

## Existing independent SIL (different image)
[Warm boot](https://github.com/DDex89/ECU-Test-Bench/blob/main/profiles/FCC_WARMBOOT_VERIFICATION.md): Enhanced-255, 9 cases x16 main passes, 834 checksum and 76 branch/state checks. [Shutdown](https://github.com/DDex89/ECU-Test-Bench/blob/main/profiles/FCC_SHUTDOWN_VERIFICATION.md): 4 key-off cases, 28 shutdown checks, retained copy / corrupt byte / rekey / cancellation. Stored sum 4421 in completed synthetic shutdown, valid round trip. No physical power, no IRQ scheduling in those runs; no new tests here. Trap-vs-RESET marker behavior and qualified heater states need dedicated regression.

## Remaining work
Exact C1/C2/C3/C4/C4+AIS binary identity and diff for these regions; complete trap vector/frame map, all direct/indirect writers to retained/EEPROM queue, reset causes and interrupted publication, qualified O2 shutdown/rekey branches and ADC/Link/TOC2 timing, physical standby/ASD/EEPROM power failure. Documentation correction should propagate to wiki and old architecture summaries without changing original ASM. No new CI, firmware or hardware work.

## Source blobs inspected on main
- [src/code/21_isr_misc.asm](../../src/code/21_isr_misc.asm) — blob 40c09a838c8747f29431813a28ee4a781a277828
- [src/code/22_reset_init.asm](../../src/code/22_reset_init.asm) — blob 1d8db5d8cc3a86b568fa1f822b9fe1f57040e5ea
- [src/code/23_main_loop.asm](../../src/code/23_main_loop.asm) — blob db776581dac900ab2685ebbb5698cdf770322fa8
- [src/code/35_utilities.asm](../../src/code/35_utilities.asm) — blob 3aaf90146246e9da697e5889c302e88faa5c12a5
- [src/code/15_fault_monitors.asm](../../src/code/15_fault_monitors.asm) — blob 40e540691e603759618882bfb998edcc4d320cd4
- [src/code/16_misc_services.asm](../../src/code/16_misc_services.asm) — blob 86a35f9328f9135e02c6d768a426578919c1a886
- [src/code/14_rom_checksum.asm](../../src/code/14_rom_checksum.asm) — blob 89cfcd6d3d46053d2fa4f57c575bc1351df742bd
- [src/code/13_drb_sci_diag.asm](../../src/code/13_drb_sci_diag.asm) — blob 2bafdc8d9a445a83891a9b747969a6659c893c5b
- [src/code/11_ccd_data.asm](../../src/code/11_ccd_data.asm) — blob 17db50d4dbe7e57068e83b95f80b88e6d7974e2d


## Follow-up — reset vectors and trap diagnostic frame (2026-12-04)

Source-only evidence, no new emulator or hardware run. Compared instructions and labels (comments/whitespace removed) of 21_isr_misc.asm and 37_vectors.asm across B4CC, B559, B4F3 and B4C2. B559 and B4F3 match B4CC in both modules; B4C2 trap body differs only in ORG (-$31), vector labels same with relocated literal clock/reset vectors. No C-series binary equivalence claim.

| Vector | B4CC/B559/B4F3 | B4C2 | Cause |
|---|---|---|---|
| FFD6/FFD8/FFF0 | 8D7F | 8D4E | 01 SCI/SPI/RTI |
| FFE6 | 8D97 | 8D66 | 40 OC2 |
| FFF2 | 8D9B | 8D6A | 80 IRQ |
| FFF4 | 8D83 | 8D52 | 02 XIRQ |
| FFF6 | 8D93 | 8D62 | 20 SWI |
| FFF8 | 8D8F | 8D5E | 10 illegal opcode |
| FFFA | 8D87 | 8D56 | 04 COP reset |
| FFFC | 8D8B | 8D5A | 08 clock monitor reset |
| FFFE | 8DEB | 8DBA | normal RESET |

Common Trap entry ORs cause into BYTE00, reads TSX / LDD 08,X into BYTE01/02, resets SP, enters common init. Motorola M68HC11RM Rev6.1 (https://www.nxp.com/docs/en/reference-manual/M68HC11RM.pdf), printed pp.168,572,594: TSX = SP+1, nine-byte interrupt frame gives PCH at X+7 and PCL at X+8. Therefore LDD 08,X reads PCL followed by a byte outside the frame for a standard interrupt entry, not the saved PC. Example with saved PC 1234 and adjacent byte 56: recorded 3456. COP and clock monitor are reset sources, not ordinary frame-producing interrupt entries: do not interpret their recorded word as PC. External reset circuit can affect source-vector selection; physical verification open. Both COP/clock vectors still select the software marker path, with retention conditional on BYTE03=AAA5 and actual RAM contents. Do not confuse with the normal FFFE checksum path.

This is a diagnostic correctness candidate, not a demonstrated operational failure; no firmware correction authorized. A trap test should check cause accumulation, ordinary IRQ frame offset, reset-type entry without fabricated IRQ frame, marker valid/invalid and stack reset, then use existing ECU-Test-Bench CPU infrastructure. No duplicate emulator. Exact silicon and board reset behavior, Enhanced binary equivalence, retained BARO and qualified O2 shutdown timing remain open.
