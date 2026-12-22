# FCC ADC nominal calibration reference suite

2026-12-06. Offline mathematical regression for ordinary calibration data, not a firmware emulator, live ECU test or native CPU qualification. No dependencies, network access, device access or Git writes in the test runner. Node.js 20 or newer. From any directory inside the ECU-Test-Bench Git checkout, resolve the package root automatically (PowerShell):

```powershell
$root = git rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0) { throw "Run inside the ECU-Test-Bench Git checkout" }
$matches = @(git -C "$root" ls-files -- ':(glob)**/fcc_adc_reference_suite/run_all.cjs')
if ($LASTEXITCODE -ne 0 -or $matches.Count -ne 1) { throw "Expected exactly one tracked FCC ADC reference suite" }
$package = Split-Path -Parent (Join-Path $root $matches[0])
$report = Join-Path $package 'fcc_adc_reference_result.json'

node (Join-Path $package 'verify_report.cjs') --self-test
if ($LASTEXITCODE -ne 0) { throw "Report verifier self-test failed" }
node (Join-Path $package 'run_all.cjs') | Set-Content -Encoding utf8 $report
if ($LASTEXITCODE -ne 0) { throw "Reference suite failed" }
node (Join-Path $package 'verify_report.cjs') $report
if ($LASTEXITCODE -ne 0) { throw "Report verification failed" }
```

For quick mode, add `--quick` after the `run_all.cjs` argument; the two exhaustive three-coordinate factor sweeps are skipped. The generated report is stored in the discovered package directory. A missing or ambiguous package is an error rather than silently choosing a path. No automatic pull or checkout changes are performed. This path-resolution command is documented but not independently executed in PowerShell here.

## Files

- [run.cjs](run.cjs): two pinned calibration fixtures; 24 one-dimensional curves, four maps, two scalars per variant. Named-span comparison, integer curve reference, bilinear reference, cold-load/after-start coordinates, heat soak, warmup, individual factor sweeps, joint envelope.
- [historical.cjs](historical.cjs): ideal curve/map comparisons, earlier rounding sensitivity counts, adjacent table attribution and 17-map AIS identity inventory.
- [run_all.cjs](run_all.cjs): single entry point; combines outputs and distinguishes full/quick mode.
- [results-session.json](results-session.json): actual in-session mathematical replay evidence and exact script blob identities.

The two function bodies were executed in the session before publication: 69,307,478 core assertions, 45 historical summary assertions, with 524,288 ideal map and 8,192 ideal curve comparisons in the historical pass. All reported expected metrics matched. The Node CLI wrapper itself has not been executed in an independent local Node process. These are replays of existing mathematical evidence; do NOT add the counts to previous unique test coverage.

## Source provenance and reconciliation

FCC immutable baseline: [69cebe5](https://github.com/DDex89/neon-fcc-firmware/tree/69cebe5d65e113567a6f4571d387de5dc44c3cce). Current main calibration blobs checked on 2026-12-06 and match the pinned 5007033 and 5269718 files (5350e098bdc446bac4be744a656431bd654d4e51 and e57ec8e4e7d16e15c44d218b1077f9995866ba1a). Embedded fixtures are deliberately fixed; a future source revision requires explicit identity/diff review, not silent expected-value replacement. The extraction was bounded by the next named declaration/section, including literal padding, to avoid grouping BARAIS with adjacent maps.

Cross-repository preflight: central JSON/MD register, FCC and SBEC3 research references, ReCore reconciliation ledger on dinofuel-128k branch, DinoFuel README, wiki research register and SBEC3 calibration index. Use each architecture's own expected results.

| Repository | Reused reference or role |
|---|---|
| ECU-Test-Bench | [Central register](https://github.com/DDex89/ECU-Test-Bench/blob/de384a0f42a68e70b8b201516dc3386949d81500/RESEARCH_REGISTER.md) (private bench repository), earlier mathematical evidence |
| neon-fcc-firmware | [Research references](https://github.com/DDex89/neon-fcc-firmware/blob/main/RESEARCH_REFERENCES.md), pinned ordinary calibration data |
| neon-sbec3-firmware | [Research references](https://github.com/DDex89/neon-sbec3-firmware/blob/main/RESEARCH_REFERENCES.md); CPU16 methods only |
| recore-sbec3 | [Reconciliation ledger](https://github.com/DDex89/recore-sbec3/blob/dinofuel-128k/DOC_RECONCILIATION.md); distinct patch scope |
| dinofuel | [README](https://github.com/DDex89/dinofuel/blob/master/README.md); CPU16 16-bit interpolation distinct from HC11 |
| turbonator-wiki | [Research index](https://github.com/DDex89/turbonator-wiki/blob/main/wiki/data/pages/ecu_research_register.txt); cross-reference only |

Before adding tests, refresh the central register and relevant adjacent repository references, check existing evidence and immutable input identities; after publication update the JSON and MD register and verify readback. Never count an existing replay as a new unique case or transfer raw units/address/rounding semantics between architectures.

## Coverage limits

The suite consolidates the principal completed mathematical checks, not every historic assertion or source citation. It does not replay the separate historical 11/19 catalogue selection, physical bench sensor transfer, native ADC trajectories, individual chain single-rounding sensitivity totals, full starting/running fuel calculations or actual HC11 execution. Supplemental curves are evaluated, but not every previous per-table metric is asserted individually. No CI enabled, no firmware, calibration, emulator or hardware changes. S01 remains OPEN.

## Evidence integrity and replay accounting

[verify_evidence.cjs](verify_evidence.cjs) ([publication commit](https://github.com/DDex89/ECU-Test-Bench/commit/69e2a0555c77af91349e7c114b89d8a9e92f67b1)) checks exact Git blob identities of the three original scripts and session JSON, pinned historical totals, zero native coverage increment, and the unique central JSON/MD registration. It does not import or execute the mathematical runner. After resolving `$package` as above:

```powershell
node (Join-Path $package 'verify_evidence.cjs')
if ($LASTEXITCODE -ne 0) { throw "Evidence identity check failed" }
```

The check uses exact file bytes; checkout line-ending conversion can produce an intentional identity mismatch. Verify canonical LF checkout before treating a mismatch as substantive. On 2026-12-06 the shared verification function was evaluated against current GitHub metadata and both central registers: 15/15 conditions PASS. Five synthetic metadata negative cases (script identity, native counter, missing JSON entry, missing MD entry, and 638/595 span confusion) correctly returned FAIL. The standalone Node wrapper, local byte-hash implementation and original full mathematical CLI were not independently executed in this session. No new mathematical, native or physical coverage counted. Original inputs, scripts, session JSON, firmware, CI and hardware unchanged.

## Independent report verification (2026-12-06)

[verify_report.cjs](verify_report.cjs) checks the three runner Git blob identities and compares the saved output with the published session manifest. It distinguishes full and quick modes, rejects unexpected counts and validates selected result fields. After resolving `$package` and `$report` as above:

```powershell
node (Join-Path $package 'verify_report.cjs') --self-test
node (Join-Path $package 'verify_report.cjs') $report
```

Full core: 69,307,478 assertions; quick core: 2,198,613 (derived by excluding 67,108,865 factor assertions). Historical counters are separately reported: 45 summary assertions, 524,288 ideal map comparisons, 8,192 ideal curve comparisons. None increments prior mathematical/native coverage. The earlier 70,366,097 cumulative figure and replay counts have different scopes and must not be treated as interchangeable.

Published verifier commit 8966206a6dd0639476928c06c173d99f25668c2a, blob 984f32966cc098eaa9d0de254e97065b759cbd89. Exact validation and self-test function bodies exercised in-session: two synthetic positives and ten negative controls rejected, including incorrect blob, span length 638, incorrect joint bound, and incorrect mode. The three published runner blob identities independently matched the session manifest via GitHub readback. No independent Node process execution of the wrapper or verifier, no fresh numerical calibration replay. The verifier checks consistency with the manifest, not the authenticity of the report or physical correctness. S01 remains OPEN.

## Owner full Node replay — 2026-12-06

[Owner report](results-owner-full.json) ([commit](https://github.com/DDex89/ECU-Test-Bench/commit/409a2f23cba10c3d9fff24fc5faff8ff7a1f737a)) preserves the owner-supplied JSON as a structured transcription. Full mode PASS; 69,307,478 core assertions, 45 historical summary assertions, 524,288 ideal map comparisons and 8,192 ideal curve comparisons. All 24 checked field groups match the published manifest or internal subtotal. Owner-host full CLI replay reported complete; local exact script identities and verifier output remain pending. Prior statements about unexecuted CLI refer to original publication, not this subsequent owner replay. No new mathematical/native coverage; historical cumulative count 70,366,097 unchanged. Quick CLI and independent native HC11/physical qualification remain open.

## Owner full replay verification — 2026-12-06

[Owner verification evidence](results-owner-verification.json) ([commit](https://github.com/DDex89/ECU-Test-Bench/commit/9050b24fb52a343880a2050ca4d9ba85ddcb0108)): owner-reported exact runner file checks 3/3 PASS, full report verification 28/28 PASS, process exit 0. Owner-host full replay and report verification complete for this package scope. Earlier pending statements are historical. The original session manifest and mathematical results are unchanged; no new mathematical/native coverage. Quick CLI and independent native/physical qualification remain open. Evidence is transcribed from owner console output, not a separate agent-run local process.

## Residual historical metrics — 2026-12-06

[Residual runner](run_residual.cjs), [span and rounding metrics](residual_metrics.cjs), [curve metrics](curve_metrics.cjs), [session evidence](results-residual-session.json) ([commit](https://github.com/DDex89/ECU-Test-Bench/commit/40d15ef11d0cd66a272e03999826aeda6ca041ca)). Additive extension; the three original runner blobs and owner full replay remain unchanged.

```powershell
node (Join-Path $package 'run_residual.cjs')
if ($LASTEXITCODE -ne 0) { throw "Residual metrics failed" }
```

95 span/rounding plus 61 curve summary assertions PASS in-session. All 19 named spans (595 bytes per variant, 281 differing bytes), 16 primary curve metrics, six additional historical curve metrics, 69 segments, 37 half-fraction products, and both individual factor chains' single-rounding sensitivity totals reproduced. Weighted histograms evaluate 70,753 distinct output triples representing 67,108,864 previously studied coordinate triples; not a new exhaustive coordinate sweep. Max rounding difference one raw unit; signed difference counts preserved. Historical source reports: [named spans](../../nominal_2026-12-05/adc_consumer_bytes/README.md), [integer curves](../../nominal_2026-12-05/adc_consumer_integer_reference/README.md), [factor composition](../../nominal_2026-12-05/adc_consumer_factor_composition/README.md), [thermal reference](../../nominal_2026-12-05/adc_consumer_thermal_start_reference/README.md). Separate unidentified 11/19 catalogue selection not reconstructed. Standalone Node wrapper not executed in session. No new mathematical/native coverage; 70,366,097 historical count unchanged. Full start/run composition, native and physical qualification remain open.

## New thermal producer/after-start composition — 2026-12-06

[Script](thermal_composition.cjs), [result histograms](results-thermal-composition.json), evidence commit [a19cb0a](https://github.com/DDex89/ECU-Test-Bench/commit/a19cb0ad64581c4fb685cbc0f5d0875f90ea6b51). This is a new joint mathematical scope, not a replay of independent heat-soak and coordinate tests. Reuses the pinned fixture and the documented producer-to-consumer edge in [cold-load coordinates](../../nominal_2026-12-05/adc_consumer_coldload_coordinates/README.md) and [thermal reference](../../nominal_2026-12-05/adc_consumer_thermal_start_reference/README.md). Two independent enumeration strategies (direct raw-coordinate traversal and weighted grouping by raw/effective temperature and transformed time) compare output and signed difference histograms. 33,554,432 composed model outputs, 419,118 weighted groups, 1,542/1,542 aggregate assertions PASS. Both enumeration strategies share the previously qualified lookup model; not an independent target oracle. Compared to the same reference with uncorrected temperature, 6,086,104 of 16,777,216 outputs differ for 5007033, and 7,885,454 for 5269718. No inferred physical trajectories or final fuel delivery. These are new composed outputs and aggregate assertions, recorded separately from the historical 70,366,097 mathematical-comparison count. No new native coverage.

```powershell
node (Join-Path $package 'thermal_composition.cjs')
```

Exact function body executed in-session; standalone Node CLI not yet run. Original runner blobs unchanged. Full start/run composition, native comparison and physical qualification remain open.

### Historical catalogue provenance correction

The previously described unidentified 11/19 selection is already identified by [SENSOR-CATALOG-RECON-20261205](../../nominal_2026-12-05/sensor_consumer_catalog/README.md) and its [summary.json](../../nominal_2026-12-05/sensor_consumer_catalog/summary.json), blob 54012437b95d0210bc162441d6d0f118f81dc805. 19 named entries, 11 listed changes, 8 not listed, 176 documented changed bytes, 76 documentary checks. This is distinct from the 13/19 grouped catalogue and 12/19 named-byte selections; the BARAIS attribution refinement remains applicable. Provenance gap closed by retrieval, no repeat experiment or added historical coverage.

## Conditional joint warmup reference — 2026-12-06

[Script](joint_warmup_reference.cjs), [result](results-joint-warmup.json), [evidence commit](https://github.com/DDex89/ECU-Test-Bench/commit/6ef9bc58f8a993b88eabeb41182fc3c9dc9acf0a). New joint mathematical scope: condition cold-load and heat-soak/after-start distributions on the same raw coolant coordinate; remaining MAP, previous running-time and after-start time coordinates treated as independent abstract byte inputs. Reuses the documented coordinate attribution and thermal reference; does not infer actual physical trajectories or complete fuel output. Both variants and idle/off-idle reference maps evaluated separately. 2,197,598 weighted output groups representing 17,179,869,184 abstract coordinate tuples; 5,664/5,664 mass, extrema and first-moment assertions PASS. Conditional and separate-marginal extrema coincide for all four modeled cases; this does not establish statistical independence. Histogram values are the variable contribution only, excluding the fixed baseline of the earlier warmup reference. New counts kept separate from historical 70,366,097 comparisons and preceding thermal composition outputs. Shared lookup model; no independent native oracle. In-session function executed, standalone CLI pending.

```powershell
node (Join-Path $package 'joint_warmup_reference.cjs')
```

Full starting/running composition, native HC11 and physical qualification remain OPEN. Original scripts, calibration, firmware, emulator, CI and hardware unchanged.

## Shared-temperature dependence — 2026-12-06

[Script](warmup_dependence.cjs), [results](results-warmup-dependence.json), [evidence commit](https://github.com/DDex89/ECU-Test-Bench/commit/333580d512af5ca0e85f3da776c16bfce6702e2f). New statistical comparison, reusing the saved joint histogram without repeating its joint enumeration. Compare that histogram with the convolution of unconditional marginals; covariance computed independently through the conditional means. 1,590/1,590 statistical assertions PASS and 49,965 new convolution groups. Correlation positive in all four model rows (0.2420–0.3056). Equal means and extrema do not imply equal distributions: independent-model standard deviation underestimates the joint-model deviation by about 10.2–12.0%; total variation distance 0.1086–0.1250. The variance identity with twice the covariance agrees in all four cases. These are statistics under the abstract coordinate weighting, not observed physical operating probabilities. Historical arithmetic count and previous joint model coverage unchanged; new statistical checks counted separately. Exact function body evaluated in session; standalone Node CLI pending. No native or physical coverage.

```powershell
node (Join-Path $package 'warmup_dependence.cjs')
```

## Starting temperature coordinate reference — 2026-12-06

[Script](starting_temperature_reference.cjs), [results](results-starting-temperature.json), [evidence commit](https://github.com/DDex89/ECU-Test-Bench/commit/d84afc873649aff1b50d9cdfc6f41e71d215856a). New ordinary calibration-coordinate scope, not a full starting pulse model. Four pinned source families reviewed (B4CC/B4C2/B4F3/B559): STRTFL consumes the effective temperature with the documented closed-throttle lower temperature limit; STFTMP and STFTM2 consume the original coolant coordinate. Two fixture variants, idle/off-idle separately, 262,144 composed reference outputs and 12,288 weighted groups. Direct and grouped output and signed-difference histograms agree; 3,092/3,092 aggregate assertions PASS. Substituting effective coolant for the original coordinate in the STFTMP reference changes 31,970 of 65,536 abstract pairs per variant; STFTM2 is constant in these fixtures, so no difference. Counts for these repeated raw-temperature factor comparisons across modes are not independent. Existing heat-soak and individual curve evidence reused, historical count unchanged. No physical or native execution claim; other starting factors and full starting/running composition remain open. Exact function body executed in session; standalone Node CLI pending.

```powershell
node (Join-Path $package 'starting_temperature_reference.cjs')
```

## Starting coefficient reference — 2026-12-06

[Script](starting_coefficients.cjs), [results](results-starting-coefficients.json), [evidence commit](https://github.com/DDex89/ECU-Test-Bench/commit/82683d394b0c43ffea16612b6ec7fea0f8ba4e86). New offline ordinary coefficient arithmetic scope. The pinned B4CC starting source (blob 3b75a07fc2ede18c2369fea0eb4f953710ef5e0f) pairs EPPMUL/STFTMP and STFBAR/STFTM2. Model only the rounded complementary coefficients, not the subsequent pulse-width arithmetic. 262,144 direct coefficient expression comparisons and 23,178 aggregate/distribution assertions, all PASS (285,322 total). 259,284 weighted groups represent 33,554,432 abstract joint tuples, not individually executed tests. First coefficient ranges 141–256 and 138–256; second 179–256 in both fixtures. The joint coefficient distributions exactly factorize under the chosen uniform independent EPP/BARO/temperature coordinate model because STFTM2 is constant here. No general independence, native execution, or physical claim. Original fixture and runner identities unchanged; historical arithmetic count retained separately. Exact function body evaluated in session; standalone Node CLI pending. Complete starting/running composition remains open.

```powershell
node (Join-Path $package 'starting_coefficients.cjs')
```

## Start-to-run nominal selection reference — 2026-12-06

[Script](start_run_selection_reference.cjs), [results](results-start-run-selection.json), [evidence commit](https://github.com/DDex89/ECU-Test-Bench/commit/c6c72473a5b01928a7b0938ca6e8010ded3a78db). New single-step offline arithmetic scope. Four pinned source families B4CC/B4C2/B4F3/B559 have the same ordinary selection sequence. The source compares the high bytes, so the documentation's simplified maximum-of-two-full-words description is not exact at equal high bytes; the running reference is selected at equality. 393,216 high-byte pairs across six distinct nominal decay values, 54,324 selected low-byte controls, 895,112/895,112 assertions PASS. SFDCAY table evaluation reused solely to identify the distinct nominal decay values, not counted as new individual table coverage. Both selected fixtures have positive decay. The source subsequently passes the selected quantity through the pressure-factor stage and republishes the stored quantity; no claim of a simple multi-event recurrence, actual output, time-to-transition, or native execution. Full lifecycle and independent HC11/physical qualification remain OPEN. Exact mathematical function body evaluated in session; standalone Node CLI pending. Historical arithmetic count unchanged.

```powershell
node (Join-Path $package 'start_run_selection_reference.cjs')
```

## Owner six-module independent CLI replay — 2026-12-06

[Owner report](results-owner-new-cli.json), [evidence commit](https://github.com/DDex89/ECU-Test-Bench/commit/174b81b08a64fd9853e7317441db0daf1b720bcc). Owner-uploaded report and separately reported process exit 0 confirm the published six-module batch under Node v24.22.1: 13/13 runner-reported input file identities, six modules PASS, 1,192,322 mathematical assertions and 45,470 compared report fields. All six saved reference reports independently checked for matching assertion and leaf-field counts. The bootstrap runner hash is not a field of the uploaded report; original upload byte identity not asserted. Independent CLI replay closed for these six modules; earlier pending statements refer to publication-time status. Zero new mathematical/native coverage; historical counters unchanged. No claim of full start/run composition or native/physical qualification. Firmware, calibration, emulator, CI and hardware unchanged.

## Fixed-input nominal convergence — 2026-12-06

[Script](fixed_input_convergence.cjs), [results](results-fixed-input-convergence.json), [evidence commit](https://github.com/DDex89/ECU-Test-Bench/commit/c13f2d24365ab199e4c5087d316d28c75c4b1a19). New offline scalar recurrence scope following the single-step selection reference. The stored scalar is modeled with the ordinary rounded pressure-factor stage, under fixed nominal coefficients and supplied reference level. The source-derived MAPFAC and SFDCAY fixture outputs are used only to select the 198 distinct coefficient pairs, not counted as new table coverage. 12,697,344 scalar comparisons and 15,642 supporting assertions, total 12,712,986 PASS; 77,856,768 dynamic-programming states across six selected reference levels and 11,880 direct trajectory controls. Strict descent holds in the retained domain; dynamic and direct counts agree. Counts are abstract model selection calls, not measured elapsed time, crank events, actuator outputs or native execution. Changing input trajectories, complete start/run composition and physical qualification remain OPEN. Existing CLI replay not repeated. Exact function body evaluated in session; standalone CLI pending. Historical coverage retained separately.

```powershell
node (Join-Path $package 'fixed_input_convergence.cjs')
```

## Bounded varying-input scalar reference — 2026-12-06

[Script](variable_input_reference.cjs), [results](results-variable-input-reference.json), [evidence commit](https://github.com/DDex89/ECU-Test-Bench/commit/ed03fc0f38b7c280c8783a5bfd814baa855f3b0b). New offline varying-input scope, reusing the published fixed-input upper envelopes and nominal decay inventory without repeating the fixed-input sweep. Two fixture variants, six selected reference floors, ten scalar seeds and 64 deterministic input patterns per combination: 7,680 abstract scenarios, 6,195 retained steps and 7,680 terminal observations; 61,736/61,736 assertions PASS. For positive decay and bounded pressure factors, the retained scalar update is monotone in the prior scalar and pressure factor and antitone in decay; a fixed extremal trajectory therefore bounds the selected varying-input sequences while the reference floor is maintained. This reasoning assumes no external state replacement or reactivation. Each sampled scenario completed within its published fixed envelope. The synthetic patterns are selected coverage, not an exhaustive trajectory enumeration or measured physical behavior. No elapsed time, native execution, final actuator output or full system lifecycle claim. Standalone Node CLI pending. Existing historical and owner replay counters retained separately.

```powershell
node (Join-Path $package 'variable_input_reference.cjs')
```

## Start-to-run composition boundary reconciliation — 2026-12-06

Research ID: `FCC-stock/S01/ADC-CONSUMER-START-RUN-COMPOSITION-BOUNDARY-20261206`. Documentary inventory, not new mathematical or target execution. The selection, fixed-input and varying-input script blobs read from main match their corresponding published report identities (3/3). The fixed-input and selection report fixture identifiers agree; the varying-input source evidence identifiers match the fixed and selection reports. These identity observations supplement, do not recount, the earlier 484 report consistency checks.

| Existing evidence | Reusable scope | Missing integration evidence |
|---|---|---|
| [Thermal composition](results-thermal-composition.json), [starting temperature](results-starting-temperature.json) | Conditional abstract coordinate composition; owner six-module replay | Actual producer-to-consumer lifecycle |
| [Starting coefficients](results-starting-coefficients.json) | Selected nominal coefficient expressions; owner replay | Complete starting/running composition |
| [Selection](results-start-run-selection.json) | Single-step nominal selection; owner replay | Full state lifecycle |
| [Fixed input](results-fixed-input-convergence.json) | Conditional rounded scalar recurrence | Independent standalone replay, actual system composition |
| [Varying input](results-variable-input-reference.json) | Selected bounded trajectories; maintained reference floor and no external replacement/reactivation assumptions | Evidence that system operation satisfies assumptions; standalone replay |

The owner [six-module replay](results-owner-new-cli.json) does not include the two convergence modules. No full system, native, physical, or elapsed-time conclusion follows from combining these reports. Treat the scalar pressure stage as already covered in its abstract scope, not an untested scalar operation; the open question is its system-level composition. Historical counts unchanged. No executable, calibration, CI or hardware changes. S01 OPEN.

### Lifecycle observation inventory

Six published mathematical reports (thermal composition, starting temperature, starting coefficients, selection, fixed convergence and varying convergence) were read and their report objects recursively inspected. None contains named fields for an identified operating episode, event or sample timestamp, engine/transition state, native trace or measured actuator observation. This is a report-schema observation, not proof that no separate trace exists elsewhere. The report scopes explicitly exclude complete lifecycle or native execution. The existing boundary therefore remains OPEN: a separate nominal, end-to-end observation record is needed to establish initial state, ordinary progression and completion within the same identified episode, with an independent reference comparison. Do not combine aggregate model counters into a device trace, infer time from abstract call counts, or repeat the six existing model sweeps. Both convergence CLI replays are registered in subsequent sections; their original process logs were not independently retrieved during this inventory. No new execution or coverage; no new research ID.

### Existing S02 evidence-format reuse

Reuse the existing [V1 record contract](https://github.com/DDex89/ECU-Test-Bench/blob/de384a0f42a68e70b8b201516dc3386949d81500/validation/nominal_2026-12-06/measurement_evidence_v1/README.md) (private bench repository), [V2 envelope](https://github.com/DDex89/ECU-Test-Bench/blob/de384a0f42a68e70b8b201516dc3386949d81500/validation/nominal_2026-12-06/measurement_evidence_v2/README.md) (private bench repository) and [Bundle](https://github.com/DDex89/ECU-Test-Bench/blob/de384a0f42a68e70b8b201516dc3386949d81500/validation/nominal_2026-12-06/measurement_evidence_bundle/README.md) (private bench repository). V1 already provides session ID, explicit source revision, channel identity, distinct observation and reference roles, raw file references and separate nullable time fields. V2 provides optional declared conditions and explicit clock alignment; no automatic inference. Bundle preserves original archives and distinct sessions, not proof of a shared operating episode. Its seven existing adapters do not establish a new FCC lifecycle trace importer. The V1 calibration group rule is not a lifecycle acceptance rule. Do not manufacture records from aggregate arithmetic reports, infer timestamps or merge sessions. The [CPU16 nominal projection precedent](https://github.com/DDex89/ECU-Test-Bench/blob/ae3d6560c5fb91ac2c3b2bb50f12c0b77762ea0f/profiles/CPU16_S02_NOMINAL_FIXTURE_NATIVE_REPLAY_2026-12-06.md) is a format-reuse precedent only, not FCC evidence. The [scoped original-archive inventory](https://github.com/DDex89/ECU-Test-Bench/blob/ebaace34dec453758ee8a00bec98be4b3f4e8740/validation/nominal_2026-12-06/measurement_evidence_bundle/REAL_ARCHIVE_INVENTORY.md) did not identify verified original measurement exports in its inspected scope; no global absence claim. Original nominal episode records are still required for FCC lifecycle qualification. No new schema, importer, tests, execution or technical status change. Existing composition-boundary ID retained.

## Independent projected-input CLI convergence replay — 2026-12-06

Research ID: `FCC-stock/S01/ADC-CONSUMER-CONVERGENCE-PROJECTED-CLI-20261206`. Actual isolated Node v22.16.0 CLI execution; both processes exit 0. Direct raw.githubusercontent.com access failed DNS resolution. Exact runner files reconstructed from connector reads and independently checked with git hash-object: fixed `2b0bff022a7f669f9a6a15d03c82b47c96e47c61`, varying `4c7671ca58ac9ef4d2c414d4d9c314435192449f`. Dependencies were local projections, NOT original complete files: two consumed SFDCAY/MAPFAC arrays extracted from run.cjs blob 6b8a5efae660a7286f5e40919160266de9caf229; selection controls from report blob dc03c2cf9d7cd851c824df556686377344681561; varying runner used regenerated fixed report. Original dependencies not executed or locally hash-verified. Compact JSON.stringify(report) comparisons against connector-read published reports used length and independently calculated FNV-1a 64-bit (noncryptographic).

| Runner | Replayed assertions | Compact length | FNV-1a 64 | Status |
|---|---:|---:|---|---|
| fixed | 12712986 | 70628 | 170706986f57fc63 | PASS |
| varying | 61736 | 2551 | 710e2d462cfb8fde | PASS |

Total 12774722 reproduced assertions; 7680 varying scenarios. Local compact output SHA-256 fixed 48e3051eee473e8ea4a6b7fc7e7671209632e3df04b55ea94b5167184a39008b; varying 8481dfa14df505fcea0e6a947af1d23a62b24edb064dc16384aa50057a00a119. These SHA-256 values describe local outputs only, not independently verified remote digests. No new unique mathematical/native/physical coverage. Exact module CLI reproduction with projected dependencies PASS; original complete package CLI replay remains OPEN, as do system composition and native qualification; physical deferred. No executable/calibration/CI/hardware changes.

## Full-dependency varying-input CLI replay — 2026-12-06

Research ID: `FCC-stock/S01/ADC-CONSUMER-VARIABLE-FULL-DEPENDENCY-CLI-20261206`. Local Node v22.16.0 process exit 0, 61,736/61,736 assertions and 7,680 scenarios reproduced; 6,195 retained and 7,680 terminal observations. Exact original varying runner Git blob 4c7671ca58ac9ef4d2c414d4d9c314435192449f. Both complete original JSON dependencies were reconstructed from connector-read metadata and previous fixed output, and independently verified byte-identical by git hash-object before execution: fixed f32967cb8234e3dec627708ced8ba4826b062a10 and selection dc03c2cf9d7cd851c824df556686377344681561. New varying output combined with original report metadata reproduces the complete published report Git blob 383e086bec120e18848caa1136e98ed560f30745. All 4/4 Git identity checks PASS. Local full JSON SHA-256: fixed 41af9a02a31c6b5a1cda8a5560c4d4b5e87d415b9ab37a75ab0aa1886fe1795f; selection c909f655c06c69ad1b37145265b0e8636cfb3602043a91efb45c7513d2d4c03a; varying 810854a820a4cd67c64581aa9a3982995e6f92fdcb6f048fff9e325ec8e311cb. These are local digests of Git-identity-matched files. Varying module full-dependency CLI gate CLOSED. Fixed module full original run.cjs dependency execution remains OPEN; raw GitHub DNS failure reconfirmed. Fixed output identity verified, not a new fixed execution. Reuses prior projected CLI results; no new unique mathematical/native/physical coverage, no historical count increment. System composition and S01 OPEN; physical deferred. No executable, calibration, CI or hardware changes.

## Full-dependency fixed-input CLI replay — 2026-12-06

Research ID: `FCC-stock/S01/ADC-CONSUMER-FIXED-FULL-DEPENDENCY-CLI-20261206`. Complete original run.cjs (29,205 bytes) recovered from connector-read content and verified against Git blob 6b8a5efae660a7286f5e40919160266de9caf229 before local execution. Exact fixed runner blob 2b0bff022a7f669f9a6a15d03c82b47c96e47c61 and published fixed report blob f32967cb8234e3dec627708ced8ba4826b062a10 also matched locally before and after execution. Independent Node v22.16.0 process exit 0; 12,712,986 assertions PASS (12,697,344 scalar cases, 198 coefficient pairs, 11,880 trajectory controls). Full parsed output deep equality against published report; reconstruction with unchanged original metadata reproduces Git blob f32967cb8234e3dec627708ced8ba4826b062a10. Local SHA-256 of run.cjs 54b17127ec513db600a264c16f5175efced3fc67faa03fad2d3bd513e34394ad and reconstructed report 41af9a02a31c6b5a1cda8a5560c4d4b5e87d415b9ab37a75ab0aa1886fe1795f. Original complete dependency CLI gate CLOSED for fixed module; with prior full-dependency varying replay both convergence modules CLOSED within offline mathematical scope. No new unique mathematical, native or physical coverage; prior counts not incremented. System-level composition and assumption applicability, native HC11 and S01 remain OPEN; physical deferred. Direct raw GitHub DNS remains unavailable; no executable, calibration, CI or hardware changes.

## Conservative reference-floor interval boundary — 2026-12-06

Research ID: `FCC-stock/S01/ADC-CONSUMER-REFERENCE-FLOOR-BOUNDARY-20261206`. Derived documentary/mathematical scope, not another trajectory sweep. Reuse [fixed report](results-fixed-input-convergence.json) blob f32967cb8234e3dec627708ced8ba4826b062a10, [selection report](results-start-run-selection.json) blob dc03c2cf9d7cd851c824df556686377344681561 and [varying report](results-variable-input-reference.json) blob 383e086bec120e18848caa1136e98ed560f30745. Filtering the published fixed-pair summaries by the documented nominal decay sets gives 198 eligible pairs for 5007033 and 33 for 5269718 (33 shared, not 231 unique). Both have identical six anchor maxima. For a maintained abstract reference floor between two tested anchors, reuse the lower anchor's conservative bound by domain inclusion; this does not establish the exact maximum at intermediate levels.

| Maintained abstract floor | Conservative selection-call bound, both variants |
|---|---:|
| 0–31 | 89 |
| 32–63 | 74 |
| 64–127 | 61 |
| 128–191 | 37 |
| 192–254 | 18 |
| 255 | 1 |

All 256 floor values are covered by the derived intervals. Twelve summary consistency checks across the two variants PASS; these include reused anchor checks and are not counted as new unique model coverage. For an abstract nonnegative reference, zero is automatically a lower bound, so the coarse 89-call envelope does not require a positive maintained floor. The other original scalar assumptions remain mandatory, including the absence of external state replacement/reactivation. This is a bound on an uninterrupted modeled episode, not total calls across a whole operating lifecycle, elapsed time or actual output. Applicability of those assumptions to real system operation remains OPEN. Both convergence CLI closures are recorded separately above. No new model/ECU execution or historical count increment; S01 OPEN, physical deferred. No firmware, calibration, XDF, emulator, CI or hardware changes.

## Owner primary mathematical CLI evidence recovery — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-PRIMARY-CLI-RECOVERY-20261207`. Owner-supplied ZIP SHA-256 `cb31d55e853b0b3cfd92ff54f91dd3d161d79255301431043fccf494a030bd36`. Independently checked ZIP CRC, 41/41 manifest SHA-256 entries, 28 unique nonempty content hashes. Six original stdout JSON objects exactly equal their respective local structured report objects; all six stderr files empty. Owner summary reports Node v24.22.1, PASS, 13 verified files and 45,470 compared fields. The six LF-normalized structured reports match the published Git blob identities (joint eb4cdb15ffb122c809d3822acf74bd81d9ab43f8; selection dc03c2cf9d7cd851c824df556686377344681561; starting coefficients f511a437056ee422d65135d8e6f6d6a8b43f90f2; starting temperature aa2f31f5528ac150ffb3e8cd0495856302a1dec7; thermal 9545281844e2c947d9724fa14c1098cc38540418; warmup dependence 15496056aec6ee96e6b3babd3fa501ece4b94800). Recovered main JSON equals the report object in published owner-full blob 6e9323d29191501b2c34f0cd08b264f509f99803.

| Module | Recovered reported assertions |
|---|---:|
| Thermal composition | 1542 |
| Joint warmup | 5664 |
| Warmup dependence | 1590 |
| Starting temperature | 3092 |
| Starting coefficients | 285322 |
| Start/run selection | 895112 |
| Total | 1192322 |

Main report: 69,307,478 core assertions and 45 historical checks, previously counted. Primary mathematical output recovery only; no new execution or unique coverage. Original convergence process logs and an independently identified continuous ordinary Start/Run episode are not supplied by this archive. System applicability, native integration and S01 remain OPEN; physical DEFERRED. No firmware, calibration, emulator, XDF, CI or hardware changes. Original local paths omitted from publication.

## Owner nominal observation export — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-NOMINAL-OBSERVATION-OWNER-20261207`. Owner ZIP FCC_S01_NATIVE_V2_20261207_084652.zip, SHA-256 68253f4e0680070444b94eea40f1f86c01bdeec288ec7a190bb86ba5eda9a3df. Independent ZIP CRC, 5/5 manifest size and SHA-256 checks PASS. Archive contains runner, result JSON (SHA-256 8b549a083bd55d43faba7f10c3ac2aeb8b12e190cf3a5f8631ae82c8adc16bb8), dependency report, stderr and summary. Owner-reported pinned revision 677cfc6fd3cdcd6f2d5881db71835e096e718ab1, Node v24.22.1, five dependency identities PASS after recovery; binaries not present for independent rehash. Both result rows contain null model error and complete observation windows. Summary process ExitCode is null and Status is PARTIAL_OR_FAILED; OS exit success cannot be verified. Stderr contains only two progress lines.

| Variant | First Main (model cycles) | Main count | Phase events | RPM samples | ADC conversions | ADC early reads | ADC aborts |
|---|---:|---:|---:|---:|---:|---:|---:|
| 5007033 | 55254 | 312 | 381 | 309 | 3880 | 0 | 7 |
| 5269718 | 55250 | 312 | 381 | 309 | 3878 | 0 | 11 |

Both rows report zero synchronization losses and zero wrong phases. Independent archive analysis: all 616 consecutive RPM observation time differences agree exactly with the recorded Main interval arrays; all strictly positive. This checks internal timeline consistency, not physical timing or independent model correctness. The two owner executions repeat the previously recorded nominal operating profile; no new unique firmware coverage credited. No complete temperature/pressure/coefficient progression or independent reference comparison present. Nominal observations RECOVERED; process exit unverified; integrated Start/Run qualification and S01 OPEN, physical DEFERRED. No firmware, calibration, emulator, XDF, CI or hardware changes.

## Owner nominal observation replay V4 — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-NOMINAL-OBSERVATION-REPLAY-20261207`. Owner archive FCC_S01_NATIVE_V4_20261207_100510.zip SHA-256 555fddb286d3ae0122e0c90aa67bdf77cc8307fc016790b345a2e787d48768df. ZIP CRC and 5/5 manifest size/hash pairs independently verified. Five dependency identities reported matching, revision 677cfc6fd3cdcd6f2d5881db71835e096e718ab1. V4 summary explicitly records ExitCode 0 and REPLAY_COMPLETE. V4 runner SHA-256 a3c0995a04a70bd94f04472fca9299cf3f4f1951f1053c1f0c09e21524b08cbb matches V2. V4 results.json SHA-256 2255b758de59002b8b4aae95b5a0b681fde17d10e5ef500e34e134d5c16514f3. Independent parsed full JSON deep equality with original V2 archive PASS (UTF-16LE vs UTF-8 representation). Both model rows and all 616 interval checks reproduce exactly. Windows PowerShell stderr wraps the first progress line as NativeCommandError; both progress lines present, no model error in JSON. This closes repeat-execution process-status and output reproducibility gates for the existing nominal observation export; the original V2 process exit remains historically unknown. No new unique coverage. Full temperature/pressure/coefficient history, independent system reference comparison and S01 remain OPEN; physical DEFERRED. No executable or hardware changes.

## Owner extended nominal observation V5 — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-EXTENDED-OBSERVATION-V5-20261207`. Owner ZIP FCC_S01_NATIVE_V5_20261207_102559.zip SHA-256 2cf54373745777097ebbc50686818667b714d8d3c97950db90a03b12d1b94198. Independently verified ZIP CRC and all 6/6 manifest sizes and SHA-256 values. Dependency CSV reports 5/5 original identities matching at revision 677cfc6fd3cdcd6f2d5881db71835e096e718ab1. Summary ExitCode 0, two rows, no model errors. Full parsed V5 output projected onto V4 fields equals V4 exactly, including top-level metadata. Runner SHA-256 a885eed654ae7dd76b63d33bcfe5e85b17a0e2e5a9ea1a112fae26ffac4d307c; results SHA-256 6d55daf0754681ce065091aa44e9614654b509971a1183bdae9a3108bbb3438b. Modified temporary observer SHA-256 is reported as b36960fe56277ff5b5bdcf5ad6a8d4945d3d8224343e6c2976295a34c5663176; observer bytes absent from archive, identity not independently rehashed. PowerShell stderr contains progress lines and its NativeCommandError wrapper, as in V4.

| Variant | Complete ADC records | ADC values | Abort records | Phase records |
|---|---:|---:|---:|---:|
| 5007033 | 3880 | 15520 | 7 | 381 |
| 5269718 | 3878 | 15512 | 11 | 381 |
| Total | 7758 | 31032 | 18 | 762 |

Independent parsed data checks: every ADC record has four values, all recorded durations agree with the model, all observed completion times are at or after scheduled completion, successive complete ADC records do not overlap; phase histories chronological and all 762 phase labels agree with expected labels. No early reads or model errors reported. This is newly exported evidence for existing nominal trajectories, not new unique firmware test coverage. ADC values are synthetic model inputs, not calibrated physical measurements or processed ECT/IAT/MAP. Abort classification, processed sensor and starting coefficient histories, independent system reference comparison and full Start/Run qualification remain OPEN. S01 OPEN; physical DEFERRED. No repository executable, calibration, CI or hardware changes made by this registration.

## V5 archived ADC outcome classification — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-V5-ABORT-CLASSIFICATION-20261207`. Reopened owner V5 ZIP SHA-256 2cf54373745777097ebbc50686818667b714d8d3c97950db90a03b12d1b94198; CRC and 6/6 manifest size/hash checks PASS. Offline classification of existing observations only; no new ECU/model execution.

| Variant | Complete groups | Aborted groups | Aborted after 2 slots | Aborted after 3 slots | Reported early reads |
|---|---:|---:|---:|---:|---:|
| 5007033 | 3880 | 7 | 2 | 5 | 0 |
| 5269718 | 3878 | 11 | 7 | 4 | 0 |
| Total | 7758 | 18 | 9 | 9 | 0 |

All abort records occur after first Main; 45 of 72 slots in those groups had completed. Abort fraction among recorded complete or aborted outcomes: 18/7776 = 0.2315%; no claim about unrecorded terminal pending groups. Pinned original observer blob a30cabead19ac4fc55d1756657acc53db28f42d8 distinguishes completion, replacement of a pending conversion by a new request, and early-read observation. Thus archive records classify as modeled pending-group replacement, with no reported early reads; this does not establish physical ADC behavior, caller attribution, validity of partially acquired data or consumer impact. The temporary V5 observer bytes are still absent from the archive. Model-level descriptive classification complete; functional classification and processed sensor/coefficient histories remain OPEN. S01 OPEN; physical DEFERRED. No new unique firmware coverage and no executable, calibration, CI or hardware changes.

## V7 input observability boundary — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-V5-INPUT-OBSERVABILITY-20261207`. Reopened owner V5 archive, SHA-256 2cf54373745777097ebbc50686818667b714d8d3c97950db90a03b12d1b94198; CRC and 6/6 manifest size/hash pairs verified. New offline analysis of existing complete ADC records: each variant has eight recorded completions before first Main and 41 before first recorded RPM sample (strict comparison of observed completion time to the respective milestone). Distinct (mux, ordered four-code tuple) combinations: 16 for 5007033 and 17 for 5269718, intersection 15, union 18. These are observed input patterns, not distinct test cases or independently varied sensor stimuli. The result rows contain no processed ECT/IAT/MAP or starting coefficient time series. Existing FCC/SBEC3 temperature crosswalk and F02 representation reports distinguish input, working temperature, pressure count and displayed units; do not transfer SBEC3 results to FCC. Existing mathematical suites retained without rerun. No independent acquisition-to-publication or consumer comparison can be inferred from V5. Next: recover exact temporary observer source if still available and obtain supported nominal processed parameter observations tied to a single episode. S01 OPEN; physical DEFERRED. No new execution, new unique firmware coverage or executable changes.

## V5 observer source recovery — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-V5-OBSERVER-RECOVERY-20261207`. Owner archive FCC_S01_V5_OBSERVER_RECOVERY_20261207_105230.zip independently read; ZIP SHA-256 719bcd4763e3f77988a355fe6bf595d584ea09a1de0ddb93b623822e4cfd0a77, CRC PASS. Recovered probe_fcc_audited_timing.mjs is 21596 bytes; independently calculated SHA-256 b36960fe56277ff5b5bdcf5ad6a8d4945d3d8224343e6c2976295a34c5663176 agrees with both supplied SHA256.txt and previously registered V5 observer identity. The missing-source availability and byte-identity evidence gap is closed; this is not a semantic equivalence audit or fresh execution. Source remains in owner-supplied archive, not uploaded to the repository by this registration. V5/V6/V7 historical coverage unchanged. Processed ECT/IAT/MAP and coefficient histories, functional consumer impact, independent system comparison and S01 remain OPEN; physical DEFERRED. No executable, calibration, CI or hardware changes.

## V8 observer source comparison and processed observation boundary — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-V5-OBSERVER-SOURCE-COMPARISON-20261207`. Actual offline byte comparison of the recovered V5 observer and V2/V5 runners, not a new ECU execution. The recovered observer SHA-256 b36960fe56277ff5b5bdcf5ad6a8d4945d3d8224343e6c2976295a34c5663176 matches the previously registered identity. Reversing exactly two observation/export additions (each matched once) yields 21377 bytes from 21596, with computed Git blob a30cabead19ac4fc55d1756657acc53db28f42d8 matching the pinned original and SHA-256 3ad1cd74cad1245e1c53b813fe50894a848dcada4f63dd680e41ca6ac5566be1. Removing the single additional export expression from V5 runner recovers V2 runner byte-for-byte. Both actual archived result objects agree when projected on V2 row fields. Source changes are confined to copying observed data and additional return/export fields; this establishes source delta scope, not universal behavioral equivalence or physical timing. No changes to execution policy. Studio README blob d4f0fb42af3de76e3cd930a24c0fd2844ba531a0 documents external bench ADC snapshot/voltage telemetry rather than processed internal ECU parameters. Prior real archive inventory e2a7c0a4ac67076081a5132a3e5fe1a4f60a59d2 remains scoped; neither it nor earlier FCC_START_RUN archives provides a verified continuous processed parameter record. No new firmware coverage. Processed ECT/IAT/MAP, starting coefficient history, functional impact and system comparison remain OPEN; physical DEFERRED. No executable, calibration, CI or hardware changes.

## V9 processed sensor observations — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-PROCESSED-SENSOR-OBSERVATION-V9-20261207`. Owner archive fcc_s01_native_v9_20261207_113215.zip SHA-256 85bfa9672d7435d1be1307926cf2fbe201a043d3498f5fb39704f0af14b4cedd. Independently verified ZIP CRC and 7/7 manifest sizes and SHA-256 values; summary exit 0, two complete rows, Node v24.22.1, reported source revision 677cfc6fd3cdcd6f2d5881db71835e096e718ab1. Both V5 source file hashes match prior identities. Byte comparison shows three insertions (207 bytes) in observer and one insertion (30 bytes) in runner. Independently parsed V9 result projection excluding sensorSamples exactly equals V5 in both rows and top-level metadata. Underlying ROM and dependency bytes not supplied in V9 archive; local checks reported by supplied command, not independently repeated.

Both variants have 312 snapshots, seven values each, total 624 snapshots and 4368 values. Each starts at recorded first Main, timestamps strictly increasing and all recorded RPM sample timestamps included. No missing values. All seven-value sequences equal between variants by snapshot ordinal, not by absolute time. Unfiltered and working ECT constant 255; unfiltered and working IAT constant 177. MAP input code 212 to 81, processed MAP code 223 to 99; BARO 240 to 223, three distinct values (222, 223, 240). These are model observations, not physical measurements. Constant temperature observations do not establish filter dynamics, acquisition freshness or first-use timing; Main snapshots are not continuous instruction-level histories. Starting coefficients, independent reference comparison, consumer impact and full Start/Run qualification remain OPEN; physical DEFERRED. No new unique firmware scenario coverage; additional observation fields only. No executable, calibration, CI or hardware changes by registration.

## V10 archived MAP reference comparison — 2026-12-07

Research ID: `FCC-stock/S01/ADC-CONSUMER-V9-MAP-REFERENCE-COMPARISON-20261207`. Independently reopened original V9 ZIP SHA-256 85bfa9672d7435d1be1307926cf2fbe201a043d3498f5fb39704f0af14b4cedd, CRC and 7/7 manifest sizes/hashes PASS. Published [MAP16 reference](https://github.com/DDex89/neon-fcc-firmware/blob/main/enhanced/docs/map16.md) blob 0fe366cac0d246d0edf742061ec08a76d965ab2b explicitly describes a stock-profile numerical conversion; independent offline Python calculation against archived observations gives ADC 212 -> 223 and ADC 81 -> 99. Per variant: 6 snapshots (212,223), 1 (81,223), 305 (81,99). Same-snapshot reference equality 311/312 per variant, 622/624 total; two remaining snapshots (ordinal 7) equal the previous input's reference result, and ordinal 8 matches the new input. This is consistent with separate acquisition and processed publication; exact intra-loop update timing and causal attribution remain unproven. Only two distinct ADC coordinates tested, no exhaustive conversion or new scenario coverage. BARO code sequence by ordinal is 240,222,223 (223 retained for 310 snapshots) in both rows. Nominal pressure-scale projection using 105/256 kPa/count: 99=40.60546875, 222=91.0546875, 223=91.46484375, 240=98.4375. This is representational arithmetic, not a BARO update-algorithm or physical calibration test. All 624 snapshots have working ECT equal to unfiltered ECT and working IAT equal to unfiltered IAT under the constant observed conditions; no dynamic filter qualification. No new execution; historical scenario counts unchanged. Starting coefficient history, dynamic temperature processing, BARO update correctness, functional consumer impact and full Start/Run remain OPEN; physical DEFERRED. No executable or hardware changes.
