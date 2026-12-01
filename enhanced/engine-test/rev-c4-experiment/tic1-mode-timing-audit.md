# TIC1 calibration and RPM/MAP snapshot timing refinement — 2026-12-01

## Scope
Default C4 and opt-in C4+AIS reconstructed independently from exact
C3 and current patch lists, with expected old-byte signatures and
checksum adjustment. Both yield identical timing results. No ROM
modification, calibration change, OEM src/ edit, CI or BIN/XDF publication.
Executed JS core; Node CLI wrapper saved with exact image SHA guards,
not independently launched. This is a static branch-pruned CFG,
not concrete execution, measured WCET or proof of physical operating mode.

## Exact branch constraints
Checked the instruction signatures at each selected comparison before
pruning. HC11 branch predicates and timing per NXP M68HC11E Rev 5.1
Table 4-2, https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf .

Immutable ROM values and branch decisions:
- $8431: CCDCFG4 ($B816)=1, CMPA #1 / BCS not taken.
- $846C: CONFIG ($B811)=C7, BITB #20 / BEQ taken.
- $8989: TPSFL1 ($BC17)=0, BNE not taken. Weighted no-AR TPS
  filter branch excluded; the preceding TPS comparison still unknown.
- $89B6: TPSFL2 ($BC26)=99, BNE taken if that site reached.
- $8A36: RPMFC1 ($BC37)=56, BNE taken if reached.
- $8A5F: RPMFC2 ($BC38)=88, BNE taken if reached.

Additional explicit RPM/MAP snapshot premises (not derived from
the engine state or synchronized ADC sequence):
- $7ACF BLS: RPM_HB<=172 skips COP routine; $7AD9 BCS:
  RPM_HB<$C572=224 skips rev-limiter flag set.
- $84D6 BCC: RPM_HB>=46; $84DA BCS: RPM_HB<12.
- $88DA BCC: RPM_HB>=140; $893E BLS: RPM_HB<=38.
- $8937 BLS: if MAP byte<=254 and KNKMAP=$FE, skips knock
  accumulation. This is a MAP-byte premise, not the C4 READY
  flag or physical pressure proof. MAP=255 not covered.

RPM_HB assumed within the selected interval at EACH selected read
(before and after the actual P3 RPM update at $8565). A changing
engine may violate this. Labels are representative snapshots,
not full cranking/idle/running state models: no assumption is made
about starting flag, throttle/limiter state, sensor values or history.
Intervals use the stock nominal RPM_HB scaling of 32 rpm/count:
0..12 (0 to <416), 20..35 (640 to <1152), 47..171 (1504 to
<5504), 173..206 (5536 to <6624). Gaps intentional; not exhaustive
partition of real operating states. For stock-cal-only all RPM
and MAP values are admitted. Unknown predicates remain both-way.

## Results, vector body through RTI
All prior conditional loop caps retained. Reproduced baseline
2813/1479/1484/8080 cycles exactly before applying pruning.
No interrupt-entry latency, arbitration, peripheral wait states,
other interrupts or main-loop timing included.

| Profile | P0 cycles | P1 cycles | P2 cycles | P3 cycles | P3 at assumed 2 MHz (us) |
|---|---:|---:|---:|---:|---:|
| Baseline | 2813 | 1479 | 1484 | 8080 | 4040 |
| Fixed calibration only | 2813 | 1479 | 1484 | 7926 | 3963 |
| Cranking RPM snapshot, MAP<=254 | 2684 | 1479 | 1484 | 7424 | 3712 |
| Idle RPM snapshot, MAP<=254 | 2684 | 1479 | 1484 | 7424 | 3712 |
| Running RPM snapshot, MAP<=254 | 2684 | 1479 | 1484 | 7395 | 3697.5 |
| High RPM snapshot, MAP<=254 | 2795 | 1479 | 1484 | 7290 | 3645 |

P3 graph shrinks from 2310 contextual states to 2267 with ROM
constraints alone, 2095 in high-RPM snapshot. P3 high-RPM envelope
decreases by 790 E cycles (395 us at assumed 2 MHz), but still
exceeds nominal P3 next-edge interval ~3030 us at 6600 RPM.
Likewise P0/P1/P2 envelopes exceed nominal ~505 us intervals.
This is NOT a concrete deadline miss or maximum safe RPM calculation.
No use for live-engine/road approval.

## Why P1/P2 remain unchanged; next refinement
The expensive shared path from $7F73 checks CCDFlags5.5 and
BitFlags69.2, then state-specific branches through $7F81..
$7FE9. P3 also checks these flags at $8BD8 and $8BDC.
Original ControlEngineCutout_MM and related routines can set
BitFlags69.2 for multiple reasons (not only high RPM), clear it
at $71BF, and change .3. Thus below REVLMT6 does not prove
limiter/cutout state is inactive; retain both possibilities.
CCD flags can also be set/cleared by original CCD logic.
Do not equate ordinary RPM snapshot with no cutout, no service
or no theft-alarm state. Next qualify explicit state combinations
from actual producer code, then concrete opcode traces for phase
1/2 shared paths and P3. Separate real capture/compare deadlines,
full interrupt entry and other ISR scheduling from path envelopes.
Full main-loop gaps, complete executable regression and stack
high water remain open. No change to separate AIS overlay.

Reproducer: verify_tic1_mode_timing.mjs (both current exact image
identities, baseline assertion, manual loop caps and byte signatures).
