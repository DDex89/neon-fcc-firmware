# FCC Stock S01 — F04 follow-up evidence reconciliation

2026-12-15 | Group 02 | DOCUMENTARY REVIEW PASS (report-level comparison only); F04/S01 OPEN.

## Scope and repository identity

Stock report only. Firmware main / initial owner branch base: 0b7958ef4356380294ff70af3cd4e54b306e02f4. The owner branch did not exist in the firmware repository at preflight; created from that exact main commit for this separate report. Bench owner HEAD: 8c74d62ab71ff709710ff6c17e810f28fb30b183; Bench main: a4c99e614dd7d69fbaa5a2050acb9d56919884c7; compare: 48 ahead / 1 behind.

Read back the Bench unseeded runtime reconciliation (blob c465a15313307bae6f3835a7d7c754751e8619) and intermediate rekey reconciliation (blob 393c1418540edb30c43623820fec729c391e5ec9). Located and compared historical project-library reports FCC_F04_HEATER_DISABLE_PROVENANCE_20261211.md and FCC_F04_INPUT_BASELINE_OBSERVATION_20261211.md. The latter reports use the same three ROM representatives B559/4874154, B4F3/5269709, B4C2/5269646 (historical supplied filename 5289646.bin), same historical Bench main 3b99f5f425b9411e88bb3e600c5d5d3f66eb78ff and firmware main 0b7958ef4356380294ff70af3cd4e54b306e02f4, Linux Node v22.16.0. These identities are reported by historical authors, not independently rehashed here.

## Reconciled claims

| Historical evidence | Result reported in source | Current disposition |
|---|---|---|
| Unseeded runtime 112 | 436 observations, 326 unique; extended B559 12/13, exit not captured | Runtime accumulation conditional; other families bounded; no shutdown qualification |
| Heater disable provenance | Three targeted repeat prefixes; 276/276 prior-prefix comparisons; corrected saved-journal audit 351/351 (initial 345/351) | Follow-up exists; historical conditional result for observed disable causality in the synthetic fixture, not physical failure |
| Input baseline observation | 24/24 runner checks, 66/66 audit checks, 98 observed diagnostic port reads; three short prefixes | Historical observation PASS, not a qualified normal-sensor or feedback fixture |
| Intermediate rekey | 18 selected scenarios, 558/558 runner and 414/414 audit predicates reported | Historical conditional result for seeded synthetic scope, not an unseeded composition |

The earlier unseeded recovery report correctly states that its own selected journals did not establish exact cause. The subsequent historical reports narrow that gap at report level; they must not be treated as new execution or an independently reproduced result. The synthetic input limitations remain material. Do not infer a production defect or physical sensor failure.

## Remaining and handoff

Natural normal-operation runtime-to-heater admission and actual shutdown in one continuous unseeded run remain OPEN on the evidence reviewed. The next documentary candidate is the historical synthetic input contract and any later runtime/shutdown result already present in the intake archive. Require primary evidence identity, original results and explicit scope before upgrading status. Physical qualification remains deferred. No bypass or changes to diagnostic behavior are proposed.

No primary archive extraction, CRC/SHA recomputation, runner execution, new native coverage or physical test in this pass. No firmware, calibration, core, device, CI, main, Bench owner branch or central registry modifications. Report published via isolated branch API rather than a local worktree. Group 01 intake: link this review as documentary only; new execution credit zero.
