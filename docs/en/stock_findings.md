# What was found in the original firmware

Errors, leftovers and surprising behaviour of the original images. `src/` stays the exact copy of the original, so nothing here is
corrected there; corrections belong to [FCC Enhanced](../../enhanced/README.md). Findings 4, 6, 7, 10, 14 and 16 are repaired in the
[OEM Bugfix](../../enhanced/oem-bugfix/README.md) build.

Evidence: **[code]** read in the program, **[sim]** seen in the [simulator](../../emulator/README.md), **[proven]** the exact command
sequence was executed on both sides, **[car]** seen on hardware. Nothing on this page is [car] yet. Everything marked [sim] can be repeated with
`python3 emulator/probe_findings.py <name> --parts all`; the name is given in the text.

## Summary

| # | Finding | Images | Effect | Priority for Enhanced |
|---|---|---|---|---|
| 1 | Knock retard is switched off by the calibration | 5269718, 5007033 | No protection against knock | high, one byte |
| 2 | The processor is full: at 6000 rpm the main loop runs 3 to 4 times slower than intended | all | Slow corrections come late, all times counted in passes stretch | reduced in [OEM Fast](../../enhanced/oem-fast/README.md) |
| 3 | A crank edge can be lost above 5,600 rpm, rarely | all | One spark and two injections missing; code 11 / P1391 only at a few speeds held for long | comes with the repair of 2 |
| 4 | Two lost updates between main program and interrupts | all | A step of knock retard, a delay after the start | repaired |
| 5 | One tooth of the crank wheel is 1.1° off, and the firmware knows it | all | None in the car; matters for every simulator of the crank signal | for the bench |
| 6 | Scan tool command `$14 $4B` crashes the program | all | Restart of the controller within milliseconds | repaired |
| 7 | A wrong bit in CCD message `$A4` | all | Depends on a fuel memory cell | repaired |
| 8 | A start within 0.7 s after the battery was connected stalls | all | Engine dies once | low |
| 9 | Development mode left on | 5007033 | Spark and injection can be overridden over the diagnostic link | decide |
| 10 | Checksum error is not reported | 5269718, 5007033 | A damaged ROM goes unnoticed | repaired |
| 11 | The option bit "EGR" is never read | all | EGR also runs in the images that are not marked for it: spark +4 to +8°, fuel -3 to -11 % | know it |
| 12 | Rev limit: return above the cut | 5007033 | The limiter switches twice as often | low, one byte |
| 13 | Cold deceleration almost without fuel | 5269718 | Below -7 °C the injection stops for up to 0.8 s when the throttle closes | low, one byte |
| 14 | The freeze frame of an unconfirmed fault is never erased | B559, B4F3, B4C2 | The scan tool shows a freeze frame although no fault is stored | repaired |
| 15 | A nearly empty tank switches off all OBD-II monitors | B559, B4F3, B4C2 | Intended by OBD-II; matters for test benches and engine swaps without the sensor | know it |
| 16 | OBD-II request for stored codes (service `$03`) spoils a register of the 1.9 ms tick | all | For one tick per answer the I/O device is not served | repaired |
| 17 | Retard against driveline shock takes the map value of the lower gear row instead of the interpolated one | effect in 11 images | Slightly more retard between two gear ratios when the throttle is opened suddenly | low, one byte |
| 18 | At the second and third crank edge the spark is set with the high byte of the period only | all | Spark a little earlier than calculated, on average 0.7° at full throttle, up to 3.7° when it is late | low; matters for boost |

## 1. No knock control in the two racing images

`KNKMAP` `$BB86` is the manifold pressure above which knock retard works. In 15 factory images it is `$56` (35 kPa), in 5269718 and
5007033 `$FE` (104 kPa), a value that an engine without boost does not reach. 5007033 also has the threshold `DLTKNK` at 254, and in
5269718 the largest retard `MAXRTD` is 0. [code]

With a strong knock signal at 60 % throttle the other images take back 4 to 8°, these two 0°. [sim, `knock`]

For the owner of such a unit it means: the spark map must be safe by itself for the fuel in the tank. It is certainly intended, but
nobody says so in the documentation of the part.

## 2. Processor load

The main loop is meant to run every 10.75 ms. The interrupt handlers for crankshaft (`Isr_TIC1_CrankEvent`) and the 1.9 ms tick
(`Isr_TOC1_Periodic`) take a share that grows with engine speed. 5007033, 30 % throttle: [sim, `load`]

| rpm | In interrupts | Mean pass of the main loop | Longest pass |
|---|---|---|---|
| 900 | 32 % | 11.6 ms | 15 ms |
| 2000 | 41 % | 13.7 ms | 17 ms |
| 3000 | 51 % | 16.4 ms | 20 ms |
| 4000 | 59 % | 19.1 ms | 23 ms |
| 5000 | 69 % | 25.2 ms | 33 ms |
| 6000 | 78 % | 35.4 ms | 45 ms |
| 7000 | 86 % | 55.6 ms | 68 ms |

The factory images with running OBD-II monitors (B559, B4F3, B4C2) need 14 ms already at idle, 42 to 47 ms at 6000 rpm and 65 to 140 ms at 7000 rpm. While the fuel is cut at the rev limit
single passes last up to 0.2 s. The watchdog survives this because above 5504 rpm it is also served in the crank interrupt. [code, sim]

What follows from it:

- Spark advance, fuel factors and throttle enrichment are calculated in the main loop. At 6000 rpm they are 35 to 70 ms old, 2 to 3 engine
  cycles. MAP and pulse width are calculated per cylinder event and are not affected.
- All times given as "x 11 ms" or "x 2.75 s" hold for a pass of 10.75 ms. On the real clock they are longer, at 6000 rpm more than three times.
- There is **no spare time for additions** at high speed. Every extension has to save time elsewhere first. That was done: the [OEM Fast](../../enhanced/oem-fast/README.md) build calculates the same values with less work, 66 % and 20 ms at 6000 rpm.

The number can be checked on a real controller without opening it: DRB command `$15 $04 $54` returns the longest pass since the start in units of
0.512 ms. The simulation of 5007033 gives 26 at idle, 38 after 3000 rpm and 86 after 6000 rpm; one slot is 21. This is the best single test of how well the simulator
matches the hardware.

## 3. Lost crank edges at high speed

At 6000 rpm the teeth of a group are 0.55 ms apart. The handler of the first tooth takes up to 0.7 ms. If the 1.9 ms tick has just begun when that tooth comes, its handler
starts up to 0.45 ms late; the third edge then arrives before the second was read, and one is lost. [code, sim]

It is rare. At constant speeds from 5200 to 7200 rpm in steps of 100 one of the 17 images loses edges, 5269718 at 6800 rpm, about one per second. [sim, `edges`] A finer search
(steps of 20 rpm, 15, 40 and 100 % throttle, 4 s each, five images, `edges_fine`) gives: 5007033 at 2 of 243 points, 5269718 at none; 4874159, 5269712 and 5269646 only at 15 % throttle in two narrow bands,
5620-5640 and 7000-7140 rpm, there up to 12 per second. The firmware notices the loss, drops synchronisation and finds it again within the same revolution: one spark and
two injections are missing each time. Only in the upper band did repeated losses store a code (P1391).
During a pull at full throttle to the rev limit 4 of the 17 images lose one or two edges, without a code ([results](emulation_results.md#images)).

The lengths of the handlers come from the instruction count and are reliable; the answer time of the companion chip, which is served in the tick, is assumed.

The order of service is right already: cam sensor first, then crank, then tick. The program wants to change it on every pass of the main loop (`HPRIO` = `$2B`, tick first), but the HC11 takes a write to these bits only while interrupts
are masked, and here they are not. So the value `$22` from the reset routine stays. Only shorter handlers help: with those of [OEM Fast](../../enhanced/oem-fast/README.md) edges are lost at 2 instead of 17 of the 1,215 points, one each.

> Until 24 December 2026 this page said that edges are lost at many speeds because the tick is served first, and proposed another `HPRIO` value as a repair. That was an error of the simulator, which accepted the write. It is corrected, and
> the numbers above are new.

## 4. Races between main program and interrupts

66 candidates were examined, two variables can matter: `KnockRetardSum_AllCyls` loses a step of retard, `Timer_CountdownFromStartRunForAisFeedback` loses the delay
before idle control. [proven] Details in [isr_races.md](isr_races.md). In the repaired version every possible moment for the interrupt was tried, none gives a wrong result. The first has no effect in 5269718 and 5007033 as long as finding 1 stands.

## 5. The uneven tooth

The speed is calculated from the time between the first and the last tooth of a group, nominally 60°, times three. The constants for the two kinds of groups are
different: 120,000,000 for cylinders 2 and 3 (`$CB94`-`$CB97`), which is exactly 60°, and 122,257,788 for cylinders 1 and 4 (`$CB90`-`$CB93`), which is 61.13°. [code] So in the groups
that begin with the wide slot the first edge comes 1.13° early, at 70.1° instead of 69° before top dead centre. All 17 images have the same numbers.

The simulator confirms it: with ideal teeth the calculated speed jumps by 1.9 % from half turn to half turn and is 0.9 % too high on average; with the 1.13° it is right within
0.02 %, idle speed and rev limit hit their targets. [sim, `speed`]

**A bench that generates the crank signal should shift this one edge by 1.13°**, otherwise the controller sees an engine whose speed swings by 1.9 % every half turn, and
idle spark control and the misfire monitor react to it.

## 6. Scan tool command `$14 $4B`

`$14` returns a value by number. For numbers from `$40` the program takes an address from a table of 11 entries, but accepts 12 numbers. `$4B` jumps to `$BD67`, which is data, and
ends at an illegal instruction. The trap handler restarts the controller with the RAM intact, the engine drops a few cycles and goes on. [code, sim, `drb4b`] A scan tool that tries all
numbers will trigger it.

## 7. Message `$A4` on the CCD bus

`CCD_SwitchState` sets bit 7 of the second byte from bit 5 of `$0011`. This address was a flag byte in an older program and is an adaptive fuel cell here, so the bit is
random. [code; sim, `test_oem_bugfix.py --only ccd`] What it once meant is not known. The next controller, SBEC3, sends the same message; there the other bits of the byte mean the same, and bit 7 is marked unused and always 0.
[code of 05269833]

## 8. First start after the battery was disconnected

With empty RAM the controller first drives the idle valve fully closed, 223 steps, about 1.3 s. If the engine is started 0.3 s after key-on (in most images also 0.7 s), it fires with a closed valve and dies; from 1.0 s on it
starts normally. [sim, `early`] Turning the key on and waiting two seconds avoids it.

## 9. Leftovers of the development

- `$D03E` = `$01` in 5007033: over the serial link a mode can be entered that replaces spark and pulse width by values from RAM. Without that session nothing happens. Every other
  image has `$00`. [code]
- Not called in B4CC: 3,559 instructions, 8,829 bytes, mostly the OBD-II monitors, purge, cylinder trims, variable rev limit ([code_map.md](code_map.md#code-that-is-never-run)). The factory bases call them.
- Never read: lamp masks `$B817`-`$B819`, wastegate limit `$C525`, `COILLO`/`COILHI` `$CDA7`/`$CDA8`.
- Never written: `$01DC` (A/C pressure, read by the A/C and fan logic), `$04B2` (compared once).
- Secondary air: the output is active for one pass after the start, the run times are 0.
- EGR in 5007033: enabled in `CONFIG`, but its window is outside anything the engine reaches.
- The fuel cut at high manifold pressure (`MPSHFT`, `MPSHFA`) comes from the turbo program and is set out of reach.

## 10. Checksum

Every image adds up its ROM after each key-off, before the controller switches itself off. A wrong sum stores code 53 / P0605, which is seen at the next start. In 5269718 and 5007033 the fault descriptor is disabled, the sum is calculated and nothing
happens. [code; sim, `test_oem_bugfix.py --only checksum`] So with the other 15 images an edited calibration without a corrected checksum shows up as code 53, with these two it does not.

## 11. EGR

Bit 6 of `CONFIG` `$B811` is set in the images for cars with EGR (4874155, 4874157, 4874159, 5007033). In none of the 17 images does an instruction test it: 16 instructions load the byte, they test bits 1, 2, 5 and 7. [code]
The solenoid follows only the windows `EGR21`-`EGR27`, and with it `ADVNGM` (more spark) and `PEFMUL` (less fuel). They are open in all 15 factory images. On a car without the valve the program
therefore corrects for exhaust gas that never comes; the closed loop gives the fuel back, the extra spark stays. [code; sim, `compare_cal.py`]

To switch EGR off, move the windows out of reach, as 5269718 and 5007033 do (`EGR21` = 253, `EGR23` = 254). To switch it on in 5007033, copy the five values of 5269709
([edited/5007033-egr-knock](../../edited/5007033-egr-knock/README.md)).

## 12. Swapped limits

In 5007033 `REVLMT6` (cut) is 7168 rpm and `REVLMT5` (return) 7200 rpm, `REVLMT4` and `REVLMT3` likewise. In every other image the return is lower. So there is no hysteresis: at the limiter the cut changes
14 times per second instead of 7. [code, sim] Harmless, perhaps even smoother; `REVLMT5` = 223 (7136 rpm) would be the usual order.

## 13. Cold deceleration in 5269718

`LC328` is the factor by which fuel is taken away when MAP falls, over coolant temperature. 0 means "no lean-out". The other images with this shape have 0 below -7 °C, 5269718 has 1, which means 1/256. In the simulator
the factor stays at 1 for 0.8 s after closing the throttle at -15 °C, at +20 °C it is 0.73. [code, sim] Most likely a typing error of the calibration engineer.

## 14. Freeze frame without a fault

When a monitor passes after one failed trip, `ObdProcessMonitorResult` takes back the pending fault and wants to erase the freeze frame that belongs to it. The compare at `$EC09` (`cmpa 6,y`) reads the high byte of the
address of the fault descriptor, always `$D6` or `$D8`, instead of the fault number behind that address. Fault numbers end at 159, so the two are never equal and the frame stays. [code] In the simulator EGR fails on one trip and works on the next:
no code, no lamp, but the frame is still there with priority 1. [sim, `test_stock.py --only monitors`]

A confirmed fault replaces the frame, 40 warm-ups or clearing the codes remove it. The correction would be `ldx 6,y` and `cmpa 0,x` as in the rest of the routine. Dormant in B4CC.

## 15. Fuel level and monitors

The analog input that earlier versions of this documentation called "ASD output voltage" is the [fuel level sensor](io_map.md#fuel-level). While it reads "nearly empty" (above 3.14 V at 14.1 V battery; in 5013113 below 2.80 V), bit 0 of `ObdStatusFlags` is set for
nine of the ten monitors, and none of them starts. After refuelling the car must drive 16 miles, then a lamp that came on with the empty tank goes out. The sensor fault "no change over miles" ends the block. [code, sim]

A bench or a car without the sensor should hold the input between 0 and 2.5 V (5013113: about 3.4 V). An open input was not tested, its level depends on the circuit in front of the processor.

## 16. Service `$03` and the I/O device

The answer to the OBD-II request for stored codes is built inside the 1.9 ms tick (`Isr_TOC1_Periodic`). When at least one code is stored, the routine uses register Y as a pointer to the fault descriptors and returns with it
(`$D9E5` in 5007033). The rest of the tick expects `$0400`, the address of the I/O device. So once per answer the inputs are read from ROM and the outputs, idle valve steps among them, go nowhere. The next tick, 1.9 ms later, is normal. [code; sim,
`test_oem_bugfix.py --only iso`]

No lasting effect was seen. It is an error all the same: what the tick reads there depends on the calibration.

## 17. Map of the retard against driveline shock

When the throttle is opened suddenly, `CalculateRetardFromDeltaRPM` takes back spark and lets the retard fade over time and gear, map `$BCBA`: 5 rows for the ratio of speed to rpm, 7 columns for the time. At `$AB47` it calls the map routine, which returns the result in A, and then loads the
retard itself into A as well. The product is formed with what the routine happened to leave in B, the value of the row below without interpolation between the rows. `LDAB` instead of `LDAA` at `$AB4A` (opcode `$F6` instead of `$B6`) would give the intended product. [code]

So the retard changes in steps from gear row to gear row and is larger in between, at most by the difference of two rows. The map is all zero in 4874156, 4874158, 4874159, 5269712 and 5269738 and has equal rows in 4874165; the other 11 images are affected. It is not repaired
in OEM Bugfix, because the values of the map were chosen by driving with this error.

## 18. Spark time from the high byte of the period

The crank interrupt sets the spark time at the edge 69° before top dead center and calculates it again at 49° and 29°, from the time that the last 20° took. It needs `time for 160° x share of 160° / 256` and has a routine for that, `ScaleYbyA`: 16 bits in Y, 8 bits in A. At `$7E1E` and `$829C`
an `xgdy` exchanges the two before the call. So the share goes in with 16 bits and the time with its high byte only. That the share was rounded to 8 bits just before shows what was meant. The calculation at 69° does it right. [code; the same bytes in all 17 images]

The time therefore comes out too short, never too long. By how much jumps with the speed: 8 % at 6000 rpm, 12 % just above 6510 rpm, almost nothing at 4000 and 6500 rpm, below 2000 rpm never more than 4 %. The spark comes earlier by that share of the angle that is still to go. For 25° at full throttle that is little, for a late spark a lot. [sim]

| | Original | Without the two `xgdy` |
|---|---|---|
| Full throttle, 1000 to 7000 rpm, mean deviation from the calculated angle: 5007033, 5269709, 4874162 | 0.7°, 0.8°, 0.7° | 0.2°, 0.3°, 0.3° |
| 5007033 with 9° in the whole map, 6000 rpm | 3.4° too early | 1.1° |
| 5007033 with -3° in the whole map, 6750 rpm | 3.7° too early | 0.7° |

It is not repaired in OEM Bugfix: the maps were chosen on engines with this error, and the exact time would give a slightly later spark at high speed everywhere.<!-- option spark16 --> The [SPARK16 option](../../enhanced/spark16-option/README.md) calculates exactly above 104.6 kPa, where the spark is late.<!-- /option spark16 -->

## Behaviour that looks like an error but is not

| Observation | Explanation |
|---|---|
| Engine stops when the camshaft signal is lost while running, but starts without it | While running, the cam edges confirm the phase; without them synchronisation is given up and the start sequence begins, which works without the sensor and stores P0340. [sim, `cam`] That the restart does not succeed while the engine is still turning depends on the engine model |
| MAP sensor shorted while driving: no code | The voltage check runs only between 400 and 1500 rpm with the throttle nearly closed. At idle code 14 is stored, but before that the engine may stall on the wrong mixture. [code; sim, `mapv`] |
| Coolant sensor fails on a warm engine: idle rises, mixture very rich for some seconds | The substitute value is about 21 °C. The idle valve opens for it, and the extra fuel for the opening valve is that of a cold engine. [code; sim, `ect`] |
| Cold engine idles 20 to 40 rpm off the target for minutes, automatic images most | Dead band of the idle control, set by the calibration; up to 88 rpm in 4874159. The fine correction starts only at 66 °C coolant, in 5013113 never ([details](engine_control.md#how-exactly-the-idle-speed-is-held)). [code, sim] |
| After a reset while driving (supply voltage gone for a moment) the factory images give no fuel until the pedal is released or the engine has slowed down, 12 to 22 s at constant pedal | The learned closed-throttle value is lost, and the start value `MTHRMX` is 1.8 V. A pedal below that counts as closed, so the overrun cut works. Releasing the pedal for a second ends it. 5269718 and 5007033 (1.04 V) and 5013113 go on at once. [code, sim] |
| Service 4 of J1979 gives no answer with the engine running | Clearing faults is refused above 0 rpm. [code, sim] |
| The spark jumps by a few degrees at high speed although the calculated angle stands still | The spark time is set at the first crank edge and calculated again at the second, in steps of 0.6° and with a rounding error ([finding 18](#18-spark-time-from-the-high-byte-of-the-period)); if less than 64 us remain then, the coil is fired at once, too early. Which case occurs depends on how late the interrupt gets there. 5007033 from 1000 to 7000 rpm: median deviation 0.7° at full throttle, 95 % of the sparks within 2.4°, single ones 4.7°. [code; sim, `spark`] |
| 12° at the timing light although the map says otherwise | Basic timing mode, DRB `$21 $01`. It stays until `$21 $00` |
| 5013113 shows a wrong vehicle speed in another car | It counts two edges per pulse of the speed sensor (CONFIG2 bit 5), for a sensor with 4 pulses per turn; other cars have 8. Its A/C request is active high, the cruise buttons have other voltages. [code, sim] |

## Checked, no effect found

| Place | Result |
|---|---|
| MAP check at `$5F99` sometimes reads the A/D value of the knock channel | 47 wrong readings in 20 minutes at idle with a dead knock sensor, never enough in a row for a code. [sim] |
| End of the A/C temperature table read from the wrong address | Matters only after a trap and below 0 °C. [code] |
| Paging of the code list for the scan tool | Correct with four stored codes. [sim] |
| `$014E` written by main program and interrupt | No effect while the engine turns. [code] |

## One path without a confirmed effect

With the A/C clutch on, `DecideToUseDecelFuelCut` restarts the idle filter in every pass as long as the engine speed is more than `DCLRPH` above the target (960 rpm in 4874159, 1,408 to 1,984 rpm in the others). So idle control does nothing
in that range. If the idle valve were stuck wide open there, the speed would stay high until the A/C switches off. In the final engine model the speed always falls below the limit by itself, so this
is only noted. [code; sim, `hang`]
