# FCC Enhanced — engine-validation preparation (not released for engine use)

Initial target proposed: B4CC 5007033 Mopar Performance SOHC manual. Confirm the physical FCC hardware, existing original calibration and drivetrain before using this target; SBEC3 and automatic-transmission ECUs are not covered. The published 255-kPa images remain isolated-bench-only, unchanged. No hardware tests have been performed.

## Current status: no recommended image

Rev C, C1, C2 and C3 are **withdrawn** (2026-12-23): their closed-loop code can return with interrupts masked. See
[the report](rev-c4-experiment/o2-branch-targets-repair.md). The BIN, XDF and manifest files stay as evidence. Development continues in
the source-only [C4 experiment](rev-c4-experiment/README.md); build it with `build_o2_targets_experiment.py`, the only layer
that contains the repair. No new BIN has been published.

## Phase A — stock-scale ABI baseline

A separate build option keeps the original MAP conversion arithmetic and its A/B/CCR return contract, and mirrors the result into the candidate MAP16 word only on the live path. Original BARO calculation, fuel, spark, WOT, transient, protection and diagnostic algorithms remain stock. This is a stock-scale instrumentation baseline, not a turbo image.

    python3 tools/build.py 5007033
    python3 enhanced/build_map16.py --base B4CC 5007033 --stock-abi --bench-only
    python3 enhanced/tools/stock_abi_verify.py build/5007033.bin build/enhanced-stock-abi/B4CC/5007033-stock-abi-stock-BENCH-ONLY.bin

The differential interpreter compares A, B, X, Y, modeled CCR, SP and live/BARO memory effects for all 256 ADC inputs and nine initial CCR patterns. It does not model interrupt delivery or timing. Check actual CPU/stack/interrupt margins and the complete original vs candidate output traces on an isolated ECU bench before considering an engine run. Do not flash an installed vehicle based on this test alone.

## Phase B — calibrated 255-kPa candidate

Required measured/verified inputs:
- Exact MAP sensor part number, transfer function referenced to actual ECU ADC/reference voltage, wiring, valid range, measured engine-off atmospheric reading.
- Exact engine and ECU part number, transmission, fuel type, injector part number and flow/dead-time data at actual differential pressure, regulator configuration and fuel pressure; compression and mechanical configuration.
- Independent wideband lambda, actual fuel pressure, intake temperature and ignition timing reference; known-good original data logs.
- Hardware boost limiting appropriate to the installation, verified on a separate system. Do not use the firmware's synthetic cutoff as an operating control or sole protective mechanism.

Derive a measured MAP profile; do not use example-255 for an engine. Determine whether the installed sensor spans the full nominal range without saturating. Validate OEM load axis and vacuum behavior, fuel delivery, injector saturation, enrichment, open/closed-loop state and knock operation, especially on the transition above legacy 255 internal counts (~104.6 kPa). Develop calibrated fuel/spark/WOT/MAPFAC/knock tables from actual measurements, with an independent protective threshold below verified sensor and hardware limits. The original Racing DOHC knock curves are not a suitable SOHC calibration. No guessed engine calibration is supplied.

## Phase C — supervised engine validation gates

1. Compare complete ECU bench traces against the original under identical electrical inputs, including reset/crank/run transitions, sensor faults, scheduler output, RPM, all cut/recovery paths, actual ISR latency and maximum stack usage.
2. Only after the bench gate, qualified operator on a stationary controlled test installation with ventilation, appropriate fire precautions, emergency shutdown and verified fuel/ignition instrumentation. First validate stock-scale candidate with no boost; compare start, idle, warm-up and light-load behavior against original.
3. Only after stock-equivalence and verified sensor calibration, develop a separate engine-test candidate for 255 kPa diagnostics. Verify fueling/ignition on controlled equipment with a qualified tuner. Stop for loss of instrumentation, mismatch of MAP/pressure, unexpected lean condition, knock, unstable timing, abnormal fuel pressure, overheating, unexpected cut or resets. Do not road-test an experimental calibration.
4. Release only the exact tested hashes after the above gates; do not relabel the existing bench binaries as engine-ready.

Current status: [CI run 46322297339](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46322297339) passed: stock SHA-256 matched, candidate assembled and checksum verified, 4,608 differential ABI comparisons passed, isolated peak stack use 7 bytes (not full ECU stack). Candidate SHA-256 f0b4b7220ae9ddaf02c3690d54fc99d96d6286c4c3abd154e69485bd6a9286a3. The image was generated in CI, not retained as an artifact or published. The workflow was restored to manual-only. No engine-tested binary released. The 255-kPa diagnostic maximum is not a recommended boost pressure.
