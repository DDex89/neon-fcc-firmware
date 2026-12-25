# Free space in ROM, RAM and EEPROM

This is the starting point for changing the firmware: where new code, tables and variables can go
without moving anything that exists. Addresses are for B4CC unless stated; the other code bases
are listed where they differ. "No direct access" means no instruction uses the address as a
direct or extended operand; accesses through an index register are not counted, so each region
below was also checked against the index bases the code loads.

## ROM

| Region | Size | Contents now | Notes |
|---|---|---|---|
| $B4CD-$B5FF | 307 bytes | $FF after the last routine of code part 1 (`RescaleEngineRPM_MM`) | B4F3: $B4F4-$B5FF (268), B4C2: $B4C3-$B5FF (317), B559: $B55A-$B5FF (166). Counted by the checksum.<!-- option wide16 --> The [WIDE16 option](../../enhanced/wide16-option/README.md) uses $B55A-$B5DF.<!-- /option wide16 --> [code] |
| $DA0C-$DFFF | 1,524 bytes | $FF between the end of the fault descriptor table area and the tables at $E000 | B559: $DA12-$DFFF (1,518). No code reference points into it; `ldx #$DDD0` in the cruise code is a constant (a divisor), not an address. Counted by the checksum.<!-- option map16 --> The [MAP16 option](../../enhanced/map16-option/README.md) uses $DA20-$DB17<!-- /option map16 --><!-- option fuel16 -->, the [FUEL16 option](../../enhanced/fuel16-option/README.md) $DB20-$DCCA<!-- /option fuel16 --><!-- option spark16 -->, the [SPARK16 option](../../enhanced/spark16-option/README.md) $DCE0-$DE46<!-- /option spark16 --><!-- option rise16 -->, the [RISE16 option](../../enhanced/rise16-option/README.md) $DE50-$DF6F<!-- /option rise16 --><!-- option wide16 -->, the [WIDE16 option](../../enhanced/wide16-option/README.md) $DF70-$DFCE<!-- /option wide16 --><!-- option map16 -->.<!-- /option map16 --> [code] |
| $FDDA-$FFA2 | 457 bytes | $FF after `VarRevLimit_Return`, before the copyright text | The same in all four code bases. $FF50 inside it is the spare byte that editors use to fix the checksum, so keep one byte for that. The [OEM Bugfix](../../enhanced/oem-bugfix/README.md) uses $FDDA-$FDEB, [OEM Fast](../../enhanced/oem-fast/README.md) $FDEC-$FEF4, Enhanced C4 other parts of the range. [code] |
| $FFC0-$FFD5 | 22 bytes | $FF between the copyright text and the vectors | [code] |
| Never called, B4CC only | 8.5 KB in 18 pieces | Code of the OBD-II monitors and the variable rev limit, which 5007033 and 5269718 contain but never call | Largest pieces: $9881-$9FDA (1,882 bytes), $2F58-$32E0 (905), $A337-$A676 (832), $ED24-$EFA9 (646), $A0DB-$A335 (603), $428A-$449E (533), $6180-$634E (463), $6A22-$6BC2 (417), $FC3B-$FDD9 (415). In B559, B4F3 and B4C2 this code runs. Enhanced C4 uses $9881-$9989 for faster arithmetic. [code] |

Together about 2.3 KB without the last line. Code part 2 and the calibration area are reached with 16-bit addresses like
everything else, so a new routine can live in any of them; the 68HC11 has no banking here.

Earlier versions of these annotations decoded $FEFD-$FFA2 as code because the table at $8D04 was
taken for code pointers. It holds the injector clear masks FE FD FB F7 FE FD
(`InjCylinderClearMasks`), so that area is plain filler. [code]

## RAM

| Region | Size | Use | Notes |
|---|---|---|---|
| $0220-$03FF | 480 bytes | No direct access in normal running | `DrbRamBuffer` ($021C) is the DRB RAM-program download buffer; a download may fill it up to $0437. So this RAM is free while no DRB RAM program is loaded. In B559 the buffer starts at $021E, so the free part is $0222-$03FF. The reset clears it up to $02FF.<!-- option wide16 --> The [WIDE16 option](../../enhanced/wide16-option/README.md) keeps lambda, the reading and its timer in $02F8-$02FE.<!-- /option wide16 --> [code] |
| $04C4-$04FF | 60 bytes | Stack | The reset code sets the stack pointer to $04FF; the deepest use seen in the [simulator](emulation_results.md) is 46 bytes ($04D2). Not free. [code] |
| $0464-$0467 | 4 bytes | No direct access | Cleared at reset. <!-- option map16 -->The [MAP16 option](../../enhanced/map16-option/README.md) keeps `MapPressure16` in $0464-$0465<!-- /option map16 --><!-- option fuel16 -->, the [FUEL16 option](../../enhanced/fuel16-option/README.md) its factor in $0466-$0467<!-- /option fuel16 --> |
| $01EE, $00A5 | 1 byte each | No access at all, in none of the four code bases | Cleared at reset.<!-- option rise16 --> The [RISE16 option](../../enhanced/rise16-option/README.md) keeps its present addition in $01EE.<!-- /option rise16 --> [code] |
| $01BE-$01BF, $01A8-$01A9 | 2 bytes each | Written, never read: `IdleRpmDelta` (one `std` at $3B2C) and `MisfireRpmDrop` | Free once the instruction that writes them is taken out.<!-- option rise16 --> RISE16 uses the first for its filter.<!-- /option rise16 --> [code] |

$000D-$0010, $0012-$0018 and $002A-$002D also have no direct access, but they are in use: the first two are cells of the
adaptive fuel memory (read through `ldx #$0D`), the last four are the learned start duty of the cruise control and its
counters. Earlier versions of this page listed them as free. [code]

The RAM fault bitmap at $0135-$0148 has no direct access either, but it is used through the fault
descriptors (offset from $0135), so it is not free. A warm start keeps RAM only if the 16-bit sum of
$0005-$0036 and $0100-$014D matches the stored copy (`CountRamValuesFrom05to38`); a variable placed
in those ranges either has to be included in that sum or not be kept over a warm start. [code]

## EEPROM ($B600-$B7FF, 512 bytes)

Bytes used by the code: $B600-$B611 (`EEPROM1`-`EEPROM3`, including the emission maintenance
reminder records), $B612-$B618 (`EEPROM4`-`EEPROM7a`, configuration and checks read at reset and by
the CCD code), $B61D (`EEPROM8`, read by the crank / fuel code), $B7E0, $B7E1 and $B7EF (`EEPROM10`-
`EEPROM12`) and the part number at $B7F0-$B7F3. Nothing in the code accesses **$B61E-$B7DF** (450
bytes) directly. DRB command $15 can read any EEPROM byte, so a scan tool may still look there.
EEPROM is outside the checksum. Writing it needs the PPROG sequence and about 10 ms per byte, and its
endurance is limited, so it suits learned values saved at key-off rather than live data. [code]

## Processor time

There is hardly any. The main loop is planned for 10.75 ms per pass and needs 11.6 ms already at idle in B4CC, 14 ms in B559 and B4F3; at
6000 rpm the interrupts take 76 to 79 % of the time and a pass lasts 34 to 47 ms. [simulator, table in [stock_findings.md](stock_findings.md#2-processor-load)]
New work in the main loop therefore delays spark and fuel corrections, new work in the crank interrupt or in the 1.9 ms tick makes lost
crank edges more likely.

`LoopTimeWorst` (RAM $0454) keeps the longest pass since the start in units of 256 timer ticks (0.512 ms); $15 is a full slot. Reading that byte
over the DRB link (`$15 $04 $54`) is the way to measure it on a real controller; the simulator gives $1A at idle, $26 after 3000 and $56 after 6000 rpm for 5007033.

The build [OEM Fast](../../enhanced/oem-fast/README.md) gains time without changing a result: table lookups, scaling and the filters of the crank interrupt are written more tightly. At 6000 rpm that leaves 34 instead of 22 % of the time for the main loop, a pass takes 20 instead of 35 ms.
More could be gained from code that is called but does nothing useful in a given car (automatic transmission, cruise control, factory break-in, secondary air) and from the waiting loops of the 1.9 ms tick.
