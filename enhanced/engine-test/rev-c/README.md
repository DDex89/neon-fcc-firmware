# FCC Enhanced Alpha Rev C — withdrawn bench candidate

> **DO NOT RUN — live branch targets overwritten (confirmed 2026-12-23).** The Rev C hooks at $4C66 and $4D2D
> replaced two instructions that the original code still branches to: the RTS at $4C68 and the CLI at $4D2F.
> In closed loop the adaptive-fuel routine takes $4D06 -> $4D2F on every pass before its timer expires, skips the
> CLI and returns with interrupts masked, which stops crank, spark and fuel service until some later CLI. Rejected
> O2 updates ($4C43, $4C64) also run a JMP operand instead of returning. Affects Rev C, C1, C2, C3 and the lower
> C4 layers; not the original firmware, the first Alpha or the two 255 kPa images. The repair is source only:
> [builder](../rev-c4-experiment/build_o2_targets_experiment.py), [report](../rev-c4-experiment/o2-branch-targets-repair.md).
> The BIN and XDF below stay unchanged as evidence.

**Superseded by [Alpha Rev C1](../rev-c1/README.md), which is withdrawn for the same defect.** Retained for historical comparison and reproducibility, not the current distribution.

**Experimental bench-only image. Not an engine-validated calibration.** The original Alpha BIN is unchanged. This candidate is an exact-hash post-link overlay for B4CC 5007033 only, not a replacement for the general Enhanced builder or original stock source. No ECU, live engine, real sensor, or TunerPro GUI validation was performed.

## Package

- [Rev C BIN](5007033-FCC-Enhanced-Alpha-RevC-BENCH.bin), 60,928 bytes. SHA-256: `64bd57da2985a469d9e63f1a659ed50f7191ab674f3a332a93f1d8e6c1c1abf3`.
- [Matched XDF](FCC-Enhanced-5007033-Alpha-RevC.xdf), 145 entries, 1,639 writable bytes, 20 curves.
- [Matched manifest](calibration-manifest-RevC.json); all original Alpha calibration spans/bytes and pressure limits preserved. Do not mix manifests from different images.
- [Build report](build-report.txt), [verification report](verification-report.txt), [symbols](symbols.json).
- [CI run 46365842565](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46365842565): successful build, 34,912 selected reference/candidate actual-opcode cases, checksum roundtrip, real DFPART edit and publication. 486 bytes differ from the exact original Alpha. Published at commit 0f40b5d.

## Changes

1. Independent pressure-aware O2 and adaptive guard: positive gauge pressure, invalid BARO or MAP fault in the running state forces open-loop decision and blocks feedback, adaptive writes and consumption. Retains original stopped/cranking decision. Rechecks at actual O2 and adaptive stores; stock WOT flag is not forced. Adaptive cells are retained, not erased. Original behavior is resumed when permitted. No pressure hysteresis or whole-ECU state/interrupt model yet.
2. Retard-only spark transition on the existing legacy/extended absolute load seam, beginning at 224 counts (91.875 kPa) and ending at 255 counts (104.590 kPa). Tapers the separate final spark ceiling toward the existing limit. No increase in the original selected ignition lookup value. All 256 normalized RPM coordinates for HOTMRP and WOTMRP show zero raw lookup step across 255/256. This does not prove the fully corrected/scheduled spark is continuous.
3. WOT enrichment interpolation toward the existing boost row 0, without reducing the original WOT lookup or changing the boost table. MAPFAC taper on the effective Q8 factor, with separate legacy/extended representation and atomic publication. Both show zero raw/effective lookup step across 255/256 for tested coordinates. These are numerical changes to high-load interpolation, not measured AFR or fuel pressure. Non-WOT PTE state transitions and resulting pulsewidth still require work.
4. Saturated knock threshold guard: with valid BARO, positive gauge pressure and KnockSensorThreshold=$FF, select the existing overboost fuel-cut path. This intentionally reuses its fault/cut semantics; no dedicated knock DTC. The original 5007033 DLTKNK=254 and knock-background settings are unchanged. Lockout is not restoration of knock detectability. A lower non-saturated value is not proof of a valid sensor or calibration. Do not bypass the guard. Hardware background and knock data are necessary to establish a valid calibration.

## Timing and stack

Selected same-suite paths (E-clock cycles, not whole ECU WCET), old -> Rev C: pressure gate 129 -> 172; WOT entry to post-lookup 516 -> 971; spark dispatcher 476 -> 856; MAPFAC call 402 -> 440. Final spark override wrapper reached 120 cycles in the candidate. Max isolated stack observed 16 bytes (was 14 in earlier Alpha test suite). Worst observed mask segment in pressure gate 146 cycles. At an assumed 2 MHz E-clock, 971 cycles = 485.5 us and 146 cycles = 73 us. Real E-clock, complete ISR deadlines, nested interrupt stack bound, and hardware timing remain unverified. Extra lookup costs are material. No timing approval.

## Reproducible build

From repository root with the same pinned VASM 6800 Motorola-syntax tool used in CI:

```sh
python3 enhanced/engine-test/rev-c/build.py --vasm /path/to/vasm6800_mot --out build/rev-c --bench-only
python3 enhanced/engine-test/rev-c/verify.py build/rev-c
```

The builder rejects any base hash or hook signature mismatch, requires the reserved regions to be blank, checks permitted diff spans and original calibration bytes, repairs FCC checksum, and emits the matched XDF/manifest. Source overlay regions: feedback $DF00 (147 bytes), spark/knock $FE40 (153 bytes), fuel seam $B530 (171 bytes). Use the matching manifest with the original [finalizer](../../tools/finalize_xdf_bin.py). The Rev C XDF is the original expanded Rev B address set with a distinct identity, not a new set of calibration parameters.

## Remaining engine-validation blockers

- Whole-ECU closed-loop/adaptive state, pressure chatter/hysteresis, ISR interaction and stale published fuel modifiers.
- Independent knock sensor/background characterization and verified detectability, not guessed threshold values.
- Actual final pulsewidth/ignition behavior and PTE state changes across the seam, especially at different BARO; verify regulator/injector assumptions.
- Legacy 8-bit consumers including $8665 previous-MAP delta, indirect RAM references and complete timing/stack proof.
- Physical ECU bench, actual fuel/ignition outputs, scanner, TunerPro GUI and fault/recovery validation.

This is a safer isolated-bench development candidate, not an approved live-engine or road firmware. CI is manual-only.
