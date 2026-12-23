# FCC Enhanced Alpha Rev C2 — transactional isolated-bench candidate

> **DO NOT RUN — live branch targets overwritten (confirmed 2026-12-23).** The Rev C hooks at $4C66 and $4D2D
> replaced two instructions that the original code still branches to: the RTS at $4C68 and the CLI at $4D2F.
> In closed loop the adaptive-fuel routine takes $4D06 -> $4D2F on every pass before its timer expires, skips the
> CLI and returns with interrupts masked, which stops crank, spark and fuel service until some later CLI. Rejected
> O2 updates ($4C43, $4C64) also run a JMP operand instead of returning. Affects Rev C, C1, C2, C3 and the lower
> C4 layers; not the original firmware, the first Alpha or the two 255 kPa images. The repair is source only:
> [builder](../rev-c4-experiment/build_o2_targets_experiment.py), [report](../rev-c4-experiment/o2-branch-targets-repair.md).
> The BIN and XDF below stay unchanged as evidence.

> **CRITICAL CONTROL-FLOW DEFECT (2026-12-01): do not execute this published image, even for normal connected bench operation.** The C2 command-site overlay replaced live OEM shared return instructions at $8058 and $8D03 with NOP. Existing conditional and absolute jumps still reach those addresses; paths can fall into a main-loop routine or data. The historical BIN/XDF remain byte-for-byte unchanged for forensic reproduction. The source-only [C4 experiment](../rev-c4-experiment/README.md) restores the returns; it is not an engine-ready release. See [extended audit](../rev-c4-experiment/control-flow-audit.md). Earlier command-site test counts did not cover these alternate exits.


**Separate regression-tested bench experiment. Not a replacement for current C1 or a running-engine firmware.** C2 deliberately suppresses the two normal crank-path injector command sites when the load snapshot is not ready/clean, BARO is invalid, MAP fault is present, or gauge pressure is positive. It may suppress commands during ordinary vacuum transients as well as after a retained/warm reset. Do not use it on a running vehicle. This is a diagnostic containment policy, not an approved fuel-control strategy.

## Package

- [BIN](5007033-FCC-Enhanced-Alpha-RevC2-BENCH.bin), 60,928 bytes. SHA-256 `0cc2ebec1765cc4853b27691b418f35dd059990ba2c7a351f172a06f242c341b`.
- [Matched XDF](FCC-Enhanced-5007033-Alpha-RevC2.xdf), 145 entries; [manifest](calibration-manifest-RevC2.json) retains C1 structural calibration constraints. No calibration bytes changed. TunerPro GUI untested.
- [Build report](build-report.txt), [stateful report](state-report.txt), [numerical report](numeric-report.txt), [symbols](symbols.json).
- [Verification CI 46410573225](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46410573225) and [exact-artifact publication 46410787597](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46410787597), both success. Publication commit 98d6ed1. Earlier build attempts rejected an oversized block and a zero-filled gap mistaken for FF padding; the exact verified C1 padding is now checked separately.

## What changed

1. At $76A1 begin a transaction; clear dirty bit. At $7754 stage BaseFuelModifier on main stack rather than writing published RAM. Both MAPFAC return paths now return A/B instead of publishing. At $7828 commit base, slow factor, legacy pressure byte and extended mode together with IRQ masked, or discard both staged bytes if BARO invalid or input marked dirty. No new RAM addresses: $0466 bit 5 is dirty and bit 6 ready; bit 0 validity and bit 7 feedback hold preserved. Feedback latch writes are bit operations, not whole-byte replacement. Actual crank conversion hooks mark a nonzero MAP16 delta dirty and clear ready. Exact same stable numerical result as C1 in 135 fixtures.
2. At the two identified normal injector command sites ($8050/$8CFB), reject stale/dirty/unready state, invalid BARO, MAP fault or positive gauge pressure. The code can still calculate theoretical boosted pulse width, and width registers can still be written; the guard suppresses the command write at these sites. This is **not** proof of full physical output inhibition or all diagnostic/actuator paths. No existing pulses are cancelled. No arbitrary knock threshold, no bypass.
3. Initialize KnockSensorThreshold=$FF in selected reset chain and reorder MainSubLoop so CalculateKnockRetard_MM precedes ControlEngineCutout_MM. Current OEM DLTKNK=254 remains unchanged; real knock sensor/background validation still necessary.
4. Treat retained signature $AAA5 or recorded trap cause as insufficient evidence for valid BARO. Clear validity and use existing fallback. A cold-looking reset can still occur with engine moving; the new guard is containment, not a definitive proof of atmospheric conditions or reset reason. A normal key cycle with retained signature may also stay locked out. Independent stopped-engine/atmospheric validation remains necessary.
5. Replace the shared fault-bit clear helper at $5FDF so incoming I mask is saved with TPA and respected. The original special $80 behavior keeps IRQ masked. This removes the identified conditional unmask from the selected ISR call path when entered masked; not a proof of no other nesting or total stack depth.

## Regressions

| Test | Result |
|---|---:|
| Inherited numerical opcode regression (adjusted MAPFAC return ABI) | 56,303 PASS |
| Additional selected stateful cases | 9,983 PASS |
| Stable publication equivalence | 135 |
| Synthetic IRQ at unmasked boundaries, current boost with old vacuum generation | 752; 0 mixed (751 old, 1 new) |
| Actual crank MAP conversion in synthetic IRQ | 807; 805 dirty transactions discarded; 0 positive-gauge command writes |
| Both identified normal command-site guards | 1,120 |
| Selected reset and threshold init | 3,072 |
| Fault helper mask preservation | 4,096 |
| Exact BIN / XDF finalizer unchanged roundtrip | PASS |

The 752 placements are not a probability sample; C1 had 325 mixed states in 744 placements in the previous fixture. The synthetic IRQ frame runs a selected consumer, not the entire asynchronous ECU. Changes to load via unmodeled or indirect writers are not exhaustively resolved. A clean snapshot only tracks the specified live MAP change, not every changing fuel input (RPM, temperatures, timers, faults, WOT and other state). Max selected/synthetic stack 40 bytes vs 35 in C1 integration; nominal stack region 59 bytes. No full timing or nested IRQ upper bound.

## Build

```sh
python3 enhanced/engine-test/rev-c2/build.py --vasm /path/to/vasm6800_mot --out build/rev-c2 --bench-only
python3 enhanced/engine-test/rev-c2/verify_state.py build/rev-c2
python3 enhanced/engine-test/rev-c2/verify_numeric.py build/rev-c2
```

The builder requires exact C1 hash and verifies every original hook signature and padding span, checksum, and unchanged calibration addresses/bytes. 311 bytes differ from C1. Manual-only CI restored.

## Next step before promotion

Atomic transaction works in tested paths, but strict invalidation on every MAP change can suppress injection on ordinary transients. Do not promote C2 as an engine-ready Alpha. Design a non-disruptive coherent snapshot with a separately validated untrimmed factor and explicit regime/freshness semantics; evaluate realistic event cadence, complete command paths and latency. Resolve actual reset/atmosphere validity, knock calibration, full timing/stack, remaining indirect memory accesses and physical ECU behavior. C1 remains the current isolated-bench Alpha and its integration blockers remain documented.


## Follow-up C3

[Rev C3](../rev-c3/README.md) is the newer isolated-bench experiment for vacuum continuity: sampled MAP, atomic publication and no routine vacuum-update command suppression in 5,292 synthetic placements. C2 is retained as the strict-invalidation comparison. C3 retains the positive-gauge lockout.
