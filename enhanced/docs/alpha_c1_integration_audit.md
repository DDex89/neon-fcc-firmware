# FCC Enhanced Alpha C1 — integration and concurrency audit (2026-11-30)

Target: published 60,928-byte Rev C1, SHA-256 `79c7e9148e3ccb7804221b7b0f62943baf2e2c5234d18a06dc834f123c83ca6d`. No changes to ROM, calibration or original stock source. Two read-only integration CI runs completed successfully: [46370119793](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46370119793) and [46370915656](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46370915656). A passing test job includes tests that deliberately reproduce defects; it is not an engine release decision.

## Executable test infrastructure

- [integration_verify.py](../tools/integration_verify.py): stateful instruction interpreter extension; running fuel calculation through pre-latency pulse storage, latency/cylinder register handoff, final spark scheduling; retained RAM and synthetic IRQ frame around selected crank consumer.
- [integration_state_verify.py](../tools/integration_state_verify.py): reset/BARO helper chain, actual TOC4 vector and RTI, threshold calculation, first-pass threshold ordering, mixed-generation factor publication, actual crank MAP-conversion hook.
- [integration_static_audit.py](../tools/integration_static_audit.py): Capstone-based actual-ROM seed/pointer/vector inventory and bounded abstract byte-stack control-flow exploration. Capstone 5.0.6 for this CI test only; not a firmware runtime dependency.

Reproduce from the repo root:

```sh
p=enhanced/engine-test/rev-c1/5007033-FCC-Enhanced-Alpha-RevC1-BENCH.bin
python3 enhanced/tools/integration_verify.py "$p"
python3 enhanced/tools/integration_state_verify.py "$p"
python3 -m pip install capstone==5.0.6
python3 enhanced/tools/integration_static_audit.py "$p" --out static-report.json
```

## 1. Selected full fuel and ignition paths

| Test | Count | Result |
|---|---:|---|
| $8A95 -> $8B5C, through base fuel map, published factors, MAPFAC and diagnostic override to actual pre-latency PW RAM store | 10,800 | PASS |
| $8CBE -> RTS, latency, saturation, 16 cylinder masks, four injector-register writes and command condition | 384 | PASS |
| $7B7A -> $7CE8, final ceiling/angle, synthetic timer inputs and output-compare register writes | 84 | PASS |
| Total above | 11,268 | PASS |
| Pressure transition at unmasked instruction boundaries during slow modifier calculation, synthetic IRQ frame + actual selected consumer | 801 | executed |
| Current boost with previous vacuum modifiers, every unmasked boundary of next main modifier calculation | 744 | executed |
| Selected key-on/BARO/reset helpers over all ADC codes | 256 | PASS |
| Actual TOC4 vector with synthetic ADC register and actual RTI, running/stopped | 512 | PASS |
| Actual knock-threshold calculation across all background bytes | 256 | PASS |

Fuel fixture disables start-to-run decay, knock enrichment and debug override; these branches are not exhaustively validated. Selected I/O handoff begins at $8CBE and is separate from the full running arithmetic path. Spark test starts with the computed angle, not the entire main-loop spark calculation; verifies final angle clamp and timer target arithmetic, not real pin timing. The simulated register byte array does not model timer progression, ADC conversion time, I/O-device side effects or interrupt priorities.

## 2. Confirmed stale fuel factor — blocker

Main loop publishes BaseFuelModifier ($009C-$009D), FuelPressureFactor ($0452) / BoostFuelPressureMode ($0467), and SumOfFuelModifiers ($0098-$0099) at distinct points. Crank fuel code consumes them as already published values. The Rev C1 O2 and adaptive guards do not invalidate the already published slow factor.

Synthetic vacuum sample, MAP16=220, BARO=244, O2 correction -64:

- Clean vacuum factors: (288,305,251,0).
- Negative correction vacuum factors: (288,267,251,0).
- Raise MAP16 to 256, set throttle enrichment raw=100: pre-latency PW=3921 with previous factors.
- Execute actual O2 open-loop entry: O2 counter zero and closed-loop flag clear, but PW still 3921.
- Execute complete main-loop modifier calculation: new factors (284,307,254,3), PW=4569.

The stale result is 14.18% below republished result for this fixture. Not a measured AFR or engine pulse. Both the stale correction and other pressure-dependent factors contribute; do not attribute the full difference to O2 alone.

First sweep at 801 unmasked boundaries of a vacuum main pass with a pressure jump inside synthetic IRQ confirmed old published values can remain visible. Second sweep starts with current boost already sampled and previous vacuum factors retained, so it specifically tests mixed publication.

| Observed (base, slow, legacy pressure byte, extended mode) | Number of 744 placements | Representative PW | First representative PC |
|---|---:|---:|---|
| (288,267,251,0) — all old | 418 | 3921 | 76A1 |
| (284,267,251,0) — mixed | 321 | 3864 | 7756 |
| (284,267,254,3) — mixed | 4 | 3972 | DCB1 |
| (284,307,254,3) — all new | 1 | 4569 | 7831 |

325 of 744 explored unmasked boundaries (43.68%) exposed mixed generations. This fraction describes deterministic test placements, not an event probability. Actual MAP conversion at ADC=101 produced MAP16=256 and the same old factor generation was still present. All synthetic frame tests returned to the original CPU context and balanced SP; not full hardware ISR delivery.

Next design requirement: publish a coherent fuel-factor snapshot as one transaction, and explicitly handle pressure/sample generation mismatch in the consuming path. Merely masking the final store of the slow factor is insufficient; merely double-buffering still permits a stale complete snapshot. Preserve the independent safety gate and validate latency and transient behavior. No code fix in this audit.

## 3. Knock threshold ordering — blocker

Actual threshold code at $ACD9 yields min(255,254+background), saturating for 255 of 256 possible background byte values. Actual TOC4 interrupt at $AE1D/RTI passed all 512 synthetic sample/run-state cases; hardware ADC timing and signal quality remain untested.

Reproduced with running-state fixture, MAP16=256, BARO=244, valid sensor, old threshold=0, background=51 (OEM reset default), countdown=9:

- First pressure gate $705E reaches normal continuation $7062.
- CalculateKnockRetard_MM writes threshold $FF.
- Next pressure gate takes existing cut path $70B6.
- Common shutoff block $708E sets fuel-cut bit.

This demonstrates a stale/uninitialized threshold dependency in the selected sequence. It is not proof of a physical injection event during startup or of actual complete reset state. Source MainSubLoop calls ControlEngineCutout_MM before CalculateKnockRetard_MM. A valid initialized detection state is required before allowing positive gauge pressure; a non-saturated byte alone does not prove working detection. Do not lower DLTKNK by guess or bypass the protective lockout. Real sensor/background measurements remain essential.

## 4. Selected reset/BARO validation — blocker for warm reset

All 256 ADC codes exercised through key-on check $E864, selected real conversion $E8DF and reset helper chain $DDEA. Previous feedback latch cleared, MAP16/history initialized consistently, MAPFAC extended mode cleared, invalid ADC gets configured BARO fallback.

Actual accepted ADC codes 52–100 correspond to internal counts 130–253, nominal 53.32–103.77 kPa. Fallback BARO=211 counts. The accepted range overlaps running-engine vacuum; this key-on check alone cannot distinguish an atmospheric sample from a warm reset with a manifold still under vacuum. This is a structural risk, not a full reset/engine reproduction. Need full reset reason, stopped-engine confirmation and measured sample conditions; watchdog and brownout behavior not yet modeled. No guessed new limits.

## 5. Stack/interrupt exploration

- Prior isolated regression max: 17 bytes.
- Actual selected running-fuel path in new arithmetic fixture: 14 bytes.
- Simulated IRQ frame + selected consumer while main modifier calculation active: observed 35 bytes.
- Actual TOC4 vector: 9-byte hardware-shaped frame, balanced RTI in all tested cases.
- Static abstract stack exploration, actual bytes, both branch choices: main subloop 18 bytes; TIC1 28 bytes; TOC1 22 bytes; TIC2 11; PAI/PAOV/TOF/TOC3/TOC4/TOC5/TIC3 9. These figures include synthetic root frame or main call and are not additive proven whole-controller bounds.
- TIC1 traversal with actual crank table resolved reaches CLI at $5FED, in SELECT_ERROR_BIT_POSITION_ROUT. The code conditionally enables IRQ after modifying a fault bit. Static reachability is not a proven feasible path with actual sensor states; nested delivery and register/stack preservation still need investigation.
- TOC1 indexed jump $1AC4 unresolved; main indexed calls/jumps, dynamic CCR and reset stack-pointer changes remain explicit blockers. No static exploration cutoff was hit for those selected roots, but unresolved edges and infeasible branches prevent WCET/stack proof.
- Nominal stack RAM $04C5–$04FF is 59 bytes; 35 observed is not a claim of 24 guaranteed spare bytes.

## 6. Actual-ROM RAM inventory

20,688 decoded instructions from vectors, known pointer words and stock seeds with extended code ranges. Direct references to $01AB/$0464-$0467/$046B are inventoried; expected old writer $84CD, new signed-delta writer $DECB and consumer $8668 identified. No alias to these bytes resolved by the straight-line immediate-index-base pass, but 1,092 indexed accesses were not resolved. The reset RAM-clear loop is expected; loops, dynamic index arithmetic, stack-derived and dataflow-dependent addresses are not proven by this pass. Not a claim of collision-free RAM.

## 7. Next release gate

C1 remains current **isolated-bench-only** distribution, unchanged. The newly reproduced defects must be fixed and regression-tested on a separately identified candidate before promotion. Prioritize coherent and fresh fuel-factor consumption, initialization/ordering of pressure and knock protection, warm-reset BARO validity, and nested interrupt analysis. Full real ECU timing/stack, TunerPro GUI, actual sensors and fuel/ignition pin behavior remain unverified. Both temporary CI triggers were restored to manual-only.
