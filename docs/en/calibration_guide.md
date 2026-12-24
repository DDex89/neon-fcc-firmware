# Calibration guide: which table does what

The [calibration reference](calibration_tables.md) lists all 1,039 items by address with values, units and readers. This page is the way
in: the tables sorted by task, how they work together, and what else has to change with them. Addresses are for B4CC, B4F3 and
B4C2; in B559 everything from `$C983` is 4 higher and from `$CB37` 6 higher ([code_bases.md](code_bases.md)).

## Before you change anything

1. **Curves carry their slope.** A curve stores x, y and the slope to the next point. After changing a y or an x the slopes on both
   sides must be recalculated, otherwise the curve jumps ([table formats](architecture.md#table-formats)). MP Tune does it by itself.
2. **Maps have no axes of their own.** Row and column come from coordinate curves. `RPMSCL` is the rpm axis of every rpm map, `MAPHI` the
   MAP axis of `PRTTBL` and `HOTMRP`. Changing such a curve shifts every map that uses it.
3. **Checksum.** The 8-bit sum of the ROM must equal the byte at `$B805`. Correct it with `$FF50`, not with a constant. The factory images
   store code 53 on a wrong sum, B4CC does not.
4. **Some items do nothing in B4CC** (see the end of this page), because the routines that read them are never called there.
5. **Two images, two sets of values.** What differs between 5269718 and 5007033 is listed in [calibration_variants.md](calibration_variants.md):
   the shortest way to see what Mopar changed.
6. Try the change in the [simulator](../../emulator/README.md) first: it finds crashes, faults, a broken idle or a limiter at the wrong
   place. It does not tell whether the mixture or the spark suits a real engine.

## Fuel

The pulse width is a product, so every factor acts on the whole map:

```
base  = (MAP - MAPMIN) x DFPART x (0.5 + PRTTBL / 256)
pulse = base x (1 + throttle enrichment / 256) x slow factors x MAPFAC + transient fuel + BATOFF
```

| Task | Items | Remarks |
|---|---|---|
| Mixture at an operating point, warm | `PRTTBL` `$BEC9` 17 x 17, rpm x MAP | 128 = factor 1.0; one count is 0.3 to 0.8 %. In closed loop the trims hide a change: look at `Counter_O2SensorFeedbackCount_Signed` and the adaptive cells |
| Everything richer or leaner, other injectors | `DFPART` `$BEB8`, fine step with all of `PRTTBL` | `DFPART` is only 10, one count is 10 %. For other injectors also `STRTFL` (goes with the square: x 0.9 gives x 0.81), `BATOFF`, `PWMIN`, the transient curves `AESLOP`, `POSSLP`, `AISPL2` |
| Injector dead time | `BATOFF` `$BEA5` over battery voltage | 16 us per count |
| Part-throttle enrichment | `PTEADJ` `$BFED`, starts where MAP crosses `RPMMAP` `$C091`; pace `PTENRP`, `PTENRN`, `PTENRD` | 1 + value / 256. Leaves closed loop |
| Full throttle | `WOTENR` `$C0CA`, recognised above `DLTPRP` `$C0A9` | Same scale |
| Cranking | `STRTFL` `$BDBC` over coolant, `EPPMUL` `$BE41` over the events counted, `STFLOI` / `STFLID` over rpm, `STFBAR`, `STFTMP` | `UNLOAD` `$C0B4`: throttle position that clears a flooded engine |
| Change from start to running | `SFDCAY` `$BE96` | |
| Cold engine | `CLDLDI` `$C220` idle, `CLDLDP` `$C1C3` off idle (coolant x MAP); `CURV3D` `$C166` (coolant x time since start) | `CLDLDx` stays as long as the engine is cold, `CURV3D` fades with time |
| Air temperature, altitude | `AIRTMP` x `AIRMAP` x `AIRRPM`; `BARENR` x `BARMAP` x `BARRPM`, `BAROCP` | |
| Opening the throttle | `AESLOP` `$C307` over MAP rise, `POSSLP` `$C2F5` over throttle rise; triggers `MAPTRG`, `POSTRG`; duration `LC33D`, `LC348`; extra pulse between the cylinder events `LC3C7` | Both over coolant temperature |
| Closing the throttle | `LOTTHR`, `DECEL` with `LOTTRG`, `DECTRG`; fuel cut `DCLRPH` / `DCLRPL` / `DCLMCT` (idle switch) and `DFRPM2`, `DFS20M`, `DFSMPH` (moving) | |
| Idle valve moves | `POSTIG`, `AISPL2`, `LC43A`, `AISNLC` | `AISNLC` is the decay of the extra fuel, not a lean-out |
| Fuel against knock | `KNNRCH` `$C51F`, limit `MAXKNR` | off in 5007033 |

### Closed loop

| Task | Items |
|---|---|
| When it starts | `CLTIME` `$C458` (time over coolant at the start), `CLTEMP`; sensor limits `O2HIGH`, `O2LOW` |
| Switching point of the sensor | `LC44D`, `LC44E` (0.49 / 0.47 V) |
| Speed of the control | `PRIRMP` (step at every change of the sensor), `SECRMP` (steps while it stays on one side), 9 cells rpm x MAP plus idle |
| Where it is off | above `RPMMAP` (part-throttle enrichment), at full throttle, below `MAPDEC`; `MAPDEC` = `$FF` switches it off completely |
| Limits of the trim | `O2LIMH` / `O2LIML`, long-term `AMLIMH` / `AMLIML`; 1 count = 0.195 % |
| Cells of the long-term memory | `MP1`-`MP5` (MAP), `R1` (rpm), idle `IDLOFS` |
| Learning | `AMTEMP`, `AMTPSW`, `CELCHG`, `AMUPDT`, `CALTHP`; not above `RPMLIM`, not below `PWMIN` |

## Spark

All values are signed, 0.5° per count.

| Task | Items | Remarks |
|---|---|---|
| Base map, warm | `HOTMRP` `$B829` 17 x 17, rpm x MAP | Idle uses the same map |
| Full throttle | `WOTMRP` `$BAE6` 9 x 17 | Also the limit at part throttle above `RPMMAP` |
| Coolant | `BASADV` `$B94D` (coolant x MAP) off idle, `IDLADV` / `IDLAD2` at idle | |
| Intake air | `BASCHG` x `BASMAP` x `BASRPM`; idle `IDLIAT` x `ILDMAP` | |
| Holding idle with spark | `SPKADD`, `SPKRET`, `SPKAD2`, `SPKRT2` over the rpm error | Fast part of the idle control; the valve is the slow part |
| Knock | threshold `DLTKNK` over rpm, gain `RTRDRT` x `INNBNK`, limits `MAXRTD`, `RETMAX`, return `INCSRT`; only above `KNKRPM` and `KNKMAP` | Retard acts on all cylinders. **Off in 5269718 and 5007033**: `KNKMAP` is 104 kPa there, 35 kPa in all other images |
| Long-term knock retard | `ARMAP` + `ARRPM`, scaled with the learned index | Learned from repeated knock |
| Fixed advance for the timing light | `SPKSET` `$B827` = 12° | DRB command `$21 $01` |
| Coil charge | not in the calibration | The program lets the dwell time fall slowly and lengthens it when the event "coil current reached" is missing |

## Idle

The target comes from `AISPN` (park, neutral, manual) or `AISCLD` (gear engaged), 8 rpm per count over coolant, plus `TIMED2` after a start.

| Task | Items |
|---|---|
| Idle speed | `AISPN`, `AISCLD`; lower limits `LC5E8`-`LC5EB`; while a fault or basic timing is active `IDLDEF` |
| Valve position at the start | `AISTRT` over coolant |
| Valve with the throttle open | `CLDPOS`, `LC690`, `THRPOS`, `ADDAIS`: this is the air that catches the engine when the throttle closes |
| Return to idle | `DANOM`, `TEMPDC`, `DAACF` (MAP reference), `LC840`-`LC86D` (steps), `DLYTIM`, rolling idle `RPMDLT` |
| Control | error terms `LC6CD` / `LC6EC`, thresholds `LC70B`, `LC71A` (pause between two corrections), steps `LC729` x `LC738` opening, `LC747` x `LC756` closing. These tables also set the dead band |
| Fine correction with the spark | `LB9AA`, `LB9BD` (0.5° per count), limit `LB9D0`, coolant `LB9D2` |
| Load steps | A/C `LC77D`, `LC78C`; fan `LC76D`-`LC778`; power steering `LC77A`, `LC77B`; gear `LC619`, `LC628` |

## Limits, fan, charging

| Task | Items | Remarks |
|---|---|---|
| Rev limit | `REVLMT6` cut, `REVLMT5` return, 32 rpm per count | Raising it also raises the load of the processor, which is already at 85 % at 7000 rpm ([findings](stock_findings.md)) |
| Rev limit with failed sensors, high load | `REVLMT`-`REVLMT4` | |
| Speed limit | `SPDLMH`, `SPDLML`, only above `SPDRPM` | |
| Radiator fan | `FANTMP1`-`FANTMP6` | 5007033 switches 6 to 17 °C later than 5269718 |
| Charging voltage | `BATVLT` over battery temperature | |
| Torque converter lock-up | `$CAE1`-`$CB25` | automatic only |

## Sensors

| Change | Where |
|---|---|
| Other MAP sensor | Not in the calibration: slope `$F4` and offset `$15DC` are constants in the code at `$E8DF`. The value is limited to 105 kPa. [MAP16](../../enhanced/docs/map16.md) of FCC Enhanced makes it a table |
| Other temperature sensors | `TMPTL1` (cold range), `TMPTL2` (hot range), `TMPAMB` |
| Limits for sensor faults | `$CD4A` onwards, one section in the reference |
| Vehicle speed | `$C99E` section and the speed constants; 5013113 is made for a sensor with half the pulses |

## Items without effect

- **Never read:** `IPLMSK1`-`IPLMSK3` (`$B817`-`$B819`), `LMPSHF` `$C525`.
- **Read only by routines that B4CC never calls:** canister purge (`$C8EA`-`$C98E`), cylinder trims (`$C98F`-`$C99D`), variable rev limit,
  all OBD-II monitors (EGR result, catalyst, misfire, O2 response and heater, secondary air, fuel system, purge). They work in B559, B4F3
  and B4C2.
- **Values that switch a function off:** `$FF` for a temperature or rpm that the engine never reaches, for example EGR in 5007033.
