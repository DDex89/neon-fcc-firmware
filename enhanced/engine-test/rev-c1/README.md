# FCC Enhanced Alpha Rev C1 — withdrawn 5007033 bench candidate

> **DO NOT RUN — live branch targets overwritten (confirmed 2026-12-23).** The Rev C hooks at $4C66 and $4D2D
> replaced two instructions that the original code still branches to: the RTS at $4C68 and the CLI at $4D2F.
> In closed loop the adaptive-fuel routine takes $4D06 -> $4D2F on every pass before its timer expires, skips the
> CLI and returns with interrupts masked, which stops crank, spark and fuel service until some later CLI. Rejected
> O2 updates ($4C43, $4C64) also run a JMP operand instead of returning. Affects Rev C, C1, C2, C3 and the lower
> C4 layers; not the original firmware, the first Alpha or the two 255 kPa images. The repair is source only:
> [builder](../rev-c4-experiment/build_o2_targets_experiment.py), [report](../rev-c4-experiment/o2-branch-targets-repair.md).
> The BIN and XDF below stay unchanged as evidence.

**Withdrawn 2026-12-23; the text below describes it as published. Mopar Performance 5007033 (B4CC, SOHC, manual). Not engine-validated or approved for use in a running vehicle.** The historical images remain available solely for reproducibility and comparison. This does not change the stock source tree or general Enhanced builder.

## Current package

- [BIN](5007033-FCC-Enhanced-Alpha-RevC1-BENCH.bin), 60,928 bytes; SHA-256: `79c7e9148e3ccb7804221b7b0f62943baf2e2c5234d18a06dc834f123c83ca6d`.
- [Matched TunerPro XDF](FCC-Enhanced-5007033-Alpha-RevC1.xdf), 145 editable entries, 1,639 bytes, 20 point-slope curves.
- [Matched calibration manifest](calibration-manifest-RevC1.json). Use only with this exact BIN. Original theoretical calibration tables and pressure protection thresholds are unchanged from the first Alpha; the pressure-aware algorithms and transitions are revised.
- [Build report](build-report.txt), [verification report](verification-report.txt), [symbols](symbols.json).
- [CI run 46367202391](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46367202391): build, reference/candidate instruction tests (56,303 selected cases), XDF finalization with a real edit and rejected invalid seam edits, publication. 724 bytes differ from the first Alpha.

## Changes from Rev C

- Replaces redundant second 3D map lookup in the spark/WOT transition with equivalent direct first-row 17-column interpolation using the original signed/unsigned interpolation helpers. Verified every normalized RPM coordinate including edited extreme adjacent-cell values.
- Pressure-aware feedback hold: bit 7 of existing BARO validity byte $0466 is used as a main-loop latch, bit 0 retains validity. Existing readers test for nonzero; reset writes 0/1. Enter inhibition at MAP > BARO; release only at MAP <= BARO-4 counts (1.64 kPa). Invalid BARO or MAP fault inhibits feedback while running. No new RAM allocation.
- PTE: in the seam band, interpolate from existing non-WOT factor toward the boost row if greater; in the extended region retain the greater of existing PTE and extended WOT factor. No forced WOT flag, no reduction of the existing factor. This is a numerical bench design choice, not a measured fuel map.
- Reuse $01AB as a signed saturated previous-minus-current MAP16 delta at the crank live and TPS-simulated MAP paths. Preserve A/B/X/Y outputs and full live pressure result; $8665 uses the delta directly, limited to +/-127 to avoid signed-byte negation overflow. The original source inventory showed one direct writer and one reader; indirect-address proof remains open.
- Retains Rev C pressure-aware O2 and adaptive gates, spark/WOT/MAPFAC transition, and saturated knock-threshold fuel-cut guard. The guard intentionally prevents positive gauge pressure when the computed knock threshold is $FF. No guessed knock sensor calibration or bypass.

## Selected path timings

| Path | Rev C max E cycles | C1 max E cycles |
|---|---:|---:|
| Spark dispatch | 856 | 566 |
| WOT dispatch | 971 | 706 |
| MAPFAC update | 440 | 440 |
| Pressure gate | 172 | 172 |

The new crank wrappers increased the observed live conversion route from 147 to 265 cycles and the TPS-simulated route from 215 to 328 cycles against the first Alpha. Max isolated stack was 17 bytes (Rev C 16); the longest observed pressure-gate mask interval was 146 cycles. At an assumed 2 MHz E-clock the live conversion path costs up to 132.5 us. These are selected test maxima, not a whole-controller WCET or total stack proof. The interpreter does not deliver interrupts, model all hardware, or prove actual scheduler deadlines.

## TunerPro

Open the matching BIN/XDF only; keep the reference unchanged and save edited calibration to a separate file. Use the [finalizer](../../tools/finalize_xdf_bin.py):

```sh
python3 enhanced/tools/finalize_xdf_bin.py REFERENCE.bin EDITED.bin calibration-manifest-RevC1.json FINAL.bin
```

C1-specific structural checks enforce the minimum cap needed for the zero-row transition (512 internal counts), a boost spark first row no greater than either legacy seam lookup, and a boost WOT first row no lower than the original WOT seam. These checks do not validate physical fuel or ignition settings. Actual TunerPro GUI import/edit remains untested.

## Reproducible build

```sh
python3 enhanced/engine-test/rev-c1/build.py --vasm /path/to/vasm6800_mot --out build/rev-c1 --bench-only
python3 enhanced/engine-test/rev-c1/verify.py build/rev-c1
```

The historical first Alpha exact hash is a required build input. Do not overwrite it with this image. The source overlay and generated artifacts are independent of the byte-identical stock reconstruction. See the previous [Rev C documentation](../rev-c/README.md) and [original Alpha technical overview](../alpha-5007033/TECHNICAL_OVERVIEW.md) for initial assumptions, which are not measurements.

## Outstanding blockers

- Real knock detection/background calibration and sensor validation. Original DLTKNK=254 remains unchanged; the saturation guard is not restored knock detectability. Do not assume boost can be sustained.
- Full ECU bench measurements of fuel/ignition, reset/recovery, transient state and scanner; whole-controller ISR timing and nested stack use.
- Potential stale already-published slow fuel modifiers between main-loop publication and the next crank event; selected entry and write tests do not establish full concurrent behavior.
- Resolve remaining indirect and derived 8-bit MAP consumers. Validate actual final pulsewidth, ignition timing, and AFR with verified sensor/fuel-system data on suitable equipment only after hardware bench validation.
- TunerPro GUI verification.

No engine approval. Manual CI restored after successful one-time publication.


## Integration audit update (2026-11-30)

[Stateful integration and concurrency audit](../../docs/alpha_c1_integration_audit.md): full selected fuel arithmetic, register handoff, spark scheduling, reset helpers, TOC4 IRQ/RTI and bounded stack analysis executed on this exact image. **New release blockers:** stale/mixed fuel modifiers, initial knock-threshold ordering and warm-reset BARO ambiguity. C1 is unchanged and remains isolated-bench-only. A passing CI job means these experiments ran, including deliberate defect reproduction; it does not establish engine readiness.


## Separate C2 transaction experiment

[Rev C2](../rev-c2/README.md) verifies atomic fuel-factor publication, dirty-generation discard, initialization and fault-helper I-mask changes. C2 intentionally locks the normal injector command sites during stale load state and positive gauge, so it is a separate isolated-bench experiment, not a replacement for C1 or an engine release.


[Rev C3](../rev-c3/README.md) is now available for coherent vacuum snapshot bench experiments. C1 retains its documented concurrency defects and must not be considered engine-ready. C3 is not a boost-capable replacement.
