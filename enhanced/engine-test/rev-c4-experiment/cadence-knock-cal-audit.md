# Continuous IRQ cadence and OEM 5007033 knock calibration — 2026-12-01

## Scope
No ROM or calibration changes in this step. C4 remains source-only
SHA-256 40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e,
183 changed bytes relative to C3. OEM src/ and historical images unchanged.
No engine approval, no CI. All durations below are synthetic sensitivity
fixtures, not measured full-ROM WCET. Core JS functions executed separately;
Node CLI wrappers not independently launched.

## Cadence model
The documented four IC1 slots per 180 crank degrees are 69,49,29,9 BTDC.
Source confirms phase 0 writes the reference $61 at $7B5F; phase 3 uses
$FB-$61 to calculate TOC4. For a synchronized constant-speed engine,
the period p therefore represents approximately 60 degrees, not 20.
Nominal compare delay is 60*2*170/256 = 79.6875 crank degrees after
phase 3, or about 70.6875 ATDC. Until next phase 0 nominal margin is
40.3125 degrees. Pin polarity/analog window and exact phase timing
remain unverified. At 6600 rpm the compare delay is about 2.012 ms;
the margin until next phase 0 is about 1.018 ms. These are geometric
estimates at constant RPM, not measured IRQ deadline margins.

model_irq_cadence.mjs tracks queued PAI, IC1, OC1, OC4 and main-mask
events; priority, nonpreemptive service, capture overwrite, compare
generation, W1C, repeating compare after counter wrap, and sample age.
PAI spacings 210/150/150/210 crank degrees with swept starting offset;
no PAI resync side effects. IC3/TOF/coil IRQs and ADC conversion state
not fully modeled; selected OC4 sample-store offset is assumed 65 cycles.
12 RPM points 100..6600; 7 cam offsets; -10/0/+10% speed change;
2 counter starting phases; 12 cylinder groups per scenario.
Three explicit timing fixtures, 504 scenarios each. Phase labels
preassigned; a capture loss is counted but decoder resynchronization
is not emulated. All phase-3 consumer observations are conditional
on reaching the sample-read branch; actual calibration gates below
must be applied before claiming a knock-detection event.

| Metric | Short | Long | Overload |
|---|---:|---:|---:|
| Phase3 duration (E cycles) | 1000 | 2400 | 6500 |
| Programmed compares | 6048 | 6048 | 6048 |
| Conditional consumers after first group | 5544 | 5544 | 5474 |
| Previous generation | 5544 | 5544 | 4448 |
| Older generation | 0 | 0 | 110 |
| Missing sample | 0 | 0 | 916 |
| Old pending compare erased | 0 | 0 | 660 |
| New compare lost in write-clear window | 0 | 0 | 0 |
| Late compare programming | 0 | 0 | 0 |
| IC1 capture overwrite | 0 | 0 | 514 |
| Phase0 reference from wrong group | 0 | 0 | 502 |
| Repeat OC4 sample after full wrap | 952 | 952 | 952 |
| Previous-generation repeat consumed | 798 | 798 | 798 |

These results supersede the initial simplified PAI fixture (one event
per two groups). The overload profile is intentionally pessimistic,
not measured production behavior. Counts are synthetic, not real-world
probabilities. At 100 and 150 rpm in the selected short scenario,
12 programs generated 24 OC4 samples; 11 of 11 conditional consumers
used a repeated sample. At 200 rpm selected scenario no repetitions.
Cranking sync and stopped-engine gate not established by this model.
Normal default KNKRPM threshold excludes these low speeds from actual
retard processing. The repeat finding is about event provenance,
not an observed knock-induced timing change.

## OEM calibration has no usable background RPM window
Cross-checked raw C3 ROM and original src/cal/5007033.asm:

| Calibration | Address | Raw |
|---|---|---:|
| KNKMAP | BB86 | FE |
| KNARPM | BB89 | FD |
| KNARPX | BB8A | FE |
| DLTKNK single point | BB93..BB95 | 01 1F FE |
| KNAMAX | BB8F | 42 |
| KNAMIN | BB90 | 14 |
| KNKRPM | BBB4 | 26 |

CalculateAverageKnockVolts_SM ($AD7F) requires the SAME A RPM code
to be strictly greater than FD and strictly less than FE. No uint8
satisfies both: all 256 codes checked, zero eligible. This is an
inherited calibration setting, not a branch implementation defect.
It remains impossible even if a crank IRQ changes RAM between compares,
because A is preserved across the hardware interrupt frame.

Lookup4ByteTable ($FA9D) returns FE for every input for the one-point
DLTKNK table. Threshold construction at $AD09..$AD18 adds the
background high byte $06 with saturation to FF.
All 65,536 background/sample pairs: only background=0, sample=255
passes strict sample>threshold. For any nonzero background no pass.
The stock cold default is 51, stock normal background clamp 20..66,
and C3 reset guard initializes threshold FF. Thus no meaningful
knock detection is established by the default calibration.
No claim about deliberately edited calibration or corrupted RAM.

The actual crank gate at $8932 requires clipped MAP > FE, i.e. 255,
and RPM high byte > 38, i.e. >=39 (nominal >=1248 rpm), plus off-idle
and other flags. For default accepted cold BARO 130..253, every
permitted MAP<=BARO pair (23,870 count pairs, conservative superset
of actual converted counts) is below the knock gate. Existing
positive-gauge fresh-command lockout must stay unchanged.
This establishes why event scheduling alone cannot qualify the
knock controller. Do not confuse inherited calibration restrictions
with the previously fixed OEM concurrency and ADC ownership bugs.
Do not choose physical thresholds without measurements.

## Next qualification steps
Measure actual phase latencies and sample/window waveform on isolated
bench, including the external knock front-end. Complete actual
interrupt execution and ADC ownership model with real phase decoder,
IC3/TOF and coil timers; exercise loss of sync/reset. Establish
compare generation contract and timing before changing TOC4.
Calibrate sensor/background with controlled non-destructive tests,
not by guessing threshold values. No release or engine use.
Reproducers: model_irq_cadence.mjs and verify_knock_cal_gates.mjs.
