# FCC Enhanced Alpha Rev C3 — coherent vacuum snapshot bench candidate

> **DO NOT RUN — live branch targets overwritten (confirmed 2026-12-23).** The Rev C hooks at $4C66 and $4D2D
> replaced two instructions that the original code still branches to: the RTS at $4C68 and the CLI at $4D2F.
> In closed loop the adaptive-fuel routine takes $4D06 -> $4D2F on every pass before its timer expires, skips the
> CLI and returns with interrupts masked, which stops crank, spark and fuel service until some later CLI. Rejected
> O2 updates ($4C43, $4C64) also run a JMP operand instead of returning. Affects Rev C, C1, C2, C3 and the lower
> C4 layers; not the original firmware, the first Alpha or the two 255 kPa images. The repair is source only:
> [builder](../rev-c4-experiment/build_o2_targets_experiment.py), [report](../rev-c4-experiment/o2-branch-targets-repair.md).
> The BIN and XDF below stay unchanged as evidence.

> **CRITICAL CONTROL-FLOW DEFECT (2026-12-01): do not execute this published image, even for normal connected bench operation.** The C2 command-site overlay replaced live OEM shared return instructions at $8058 and $8D03 with NOP. Existing conditional and absolute jumps still reach those addresses; paths can fall into a main-loop routine or data. The historical BIN/XDF remain byte-for-byte unchanged for forensic reproduction. The source-only [C4 experiment](../rev-c4-experiment/README.md) restores the returns; it is not an engine-ready release. See [extended audit](../rev-c4-experiment/control-flow-audit.md). Earlier command-site test counts did not cover these alternate exits.


**Isolated-bench experiment only. Positive-gauge injector command lockout from C2 remains in place. Not an engine-ready release, not a replacement for the theoretical boost-capable C1 image.** C3 is the preferred candidate for the vacuum snapshot/concurrency bench experiments; C1 and C2 remain available with their documented defects/limitations.

## Verified package

- [BIN](5007033-FCC-Enhanced-Alpha-RevC3-BENCH.bin), 60,928 bytes, SHA-256 `3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b`.
- [Matched XDF](FCC-Enhanced-5007033-Alpha-RevC3.xdf), 145 parameters; [manifest](calibration-manifest-RevC3.json). Calibration bytes unchanged. Actual TunerPro GUI remains untested.
- [Build report](build-report.txt), [state report](state-report.txt), [numerical report](numeric-report.txt), [RAM report](ram-report.txt).
- [CI verification 46448816255](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46448816255) and [publication 46449097348](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46449097348) both succeeded. Exact artifact published at commit 4bd4508. 158 ROM bytes differ from C2.

## Implementation

At entry to the main-loop modifier calculation, capture clipped MAP in provisional RAM byte $046A with IRQ masked. Cold load, barometric enrichment, intake-air enrichment, pumping correction and MAPFAC selection use that same MAP sample when the transaction is valid and in vacuum. MAPFAC reverts to live diagnostic arithmetic if invalid/dirty, in which case publication is prohibited. The clipped snapshot is sufficient for the eligible vacuum domain (MAP <= valid byte BARO); it is NOT a 16-bit boost snapshot.

Ordinary vacuum-to-vacuum crank updates no longer invalidate the previously published coherent generation or cancel a pending transaction. The actual crank delta remains stored at $01AB. MAP fault or excursion above BARO marks dirty and clears readiness, including a transient excursion that returns to vacuum before commit. Feedback latch also marks dirty. C2 atomic commit, two normal command-site guards, reset containment, initialized knock threshold, reordered main calls and fault helper I-mask preservation are inherited. No positive-gauge publication is allowed. No new calibration or assumed knock threshold.

## Regression results

| Test | Result |
|---|---:|
| Inherited selected numerical opcode cases (sampled MAPFAC ABI) | 56,303 PASS |
| Additional stateful C3 cases | 6,906 PASS |
| Stable vacuum numeric equivalence against C2 (four BARO values, RPM, trims, pumping) | 720 |
| Actual vacuum MAP conversion in synthetic IRQ at each unmasked boundary | 5,292 placements, 0 mixed generation, both tested command sites permitted |
| Actual boost excursion and return during synthetic IRQ | 840 placements, 838 dirty after pass, 0 positive-gauge command writes; fresh vacuum pass recovers |
| C2 reference with same vacuum change | six representative fixtures blocked |
| XDF finalizer unchanged roundtrip | PASS |

Maximum selected/synthetic stack remains 40 bytes; maximum isolated numerical test stack 17 bytes. These tests run actual machine code with synthetic inputs and selected IRQ consumers, not actual ECU peripherals or full asynchronous scheduling. The sampled MAP is coherent, not an atomic snapshot of all RPM, temperature, timers, feedback and other inputs. The prior coherent generation can still be old between commits; a bounded real-time age guarantee is not proven.

## Provisional RAM allocation

Capstone seed/vector/pointer inventory: 20,766 decoded instructions for C2, no direct or locally resolved indexed access to $046A. C3: 20,798 decoded instructions, six expected direct accesses, no locally resolved indexed alias. 1,097 indexed accesses remain unresolved in C3. Reset's external RAM clear is expected. This is not a collision-free proof; do not promote before indirect access and hardware RAM checks. $046A allocation is a deliberate provisional design choice.

## Build

```sh
python3 enhanced/engine-test/rev-c3/build.py --vasm /path/to/vasm6800_mot --out build/rev-c3 --bench-only
python3 enhanced/engine-test/rev-c3/verify_state.py build/rev-c3
python3 enhanced/engine-test/rev-c3/verify_numeric.py build/rev-c3
python3 -m pip install capstone==5.0.6
python3 enhanced/engine-test/rev-c3/audit_ram.py build/rev-c3/5007033-FCC-Enhanced-Alpha-RevC3-BENCH.bin
```

## Outstanding release blockers

The command-site guards are not a proof of physical output inhibition or coverage of all diagnostic/actuator paths. Initial/retained-reset BARO confidence, actual knock detection/background, complete nested interrupt stack and real timing, other asynchronous fuel inputs, indirect RAM accesses, complete ignition/fuel delivery and actual hardware testing remain open. No engine approval. Manual-only CI restored.
