# HC11-G06-ADC-GENERATION-CONTRACT-PROBE01 — DIRECT HOST PROBE PASS; integration OPEN

2026-12-15. Group06 only. Baseline d7cdd9c79ba09fc3c56cedcb900398ad70de2e5a; group02 read-only d3b1acf69d8e1b2576894f538942ef96678b2739; main a4c99e614dd7d69fbaa5a2050acb9d56919884c7. Group02 reference-integrity report blob 90fb000727f92e8c358b6b72b78283a39328da2a independently confirms partial-slot requirement and keeps integrated stock compatibility OPEN. No historical counts credited again.

## Direct synthetic fixture feasibility probe
Existing finite dynamic ADC fixture blob 0976556dd7b69f65e592e94c47fc45649957e7c4 retrieved at immutable baseline. Existing epoch wrapper blob 20a9947b8662429d250650b808072b49d04194f0 reviewed statically, not executed or changed. Probe tools/test_hc11e_adc_generation_contract_probe_20261215.mjs blob 062122b2d473e1d4f0640a3fafcca7be0b2aad2e, commit d3409b439a954c5d51387affde67c906d82a5b99. Executed twice in connector V8 using the exact retrieved fixture text with its single export declaration stripped and the probe import/console replaced by direct invocation. Synthetic minimal base clock, backing bytes and finite provider only. No Node module loader, CPU execution, stock ROM, unified wrapper, board or physical timing in these runs.

Twenty histories per run: ten old-sequence restart ages with both equal and distinct old/new rows. Checks include each successive modeled publication boundary, queued replacement, generation invalidation, old completion versus abort on the activation boundary, and fresh completion. Candidate guard evaluated against fixture snapshots; accepted values compared with backing bytes. Not an implementation of the epoch read path.

Exact stdout-equivalent return A and B (identical):
`{"histories":20,"observations":960,"checks":4400,"accepted":440,"rejected":520,"queuedRejected":240,"staleRejected":960}`

960 slot observations per run = 440 candidate accepts + 520 rejects. Additional 240 queued-rejection and 960 stale-generation checks overlap the broader 4400 predicates; do not sum as distinct functional coverage. A/B are repetitions, not independent cases. Scope: direct fixture feasibility only; legacy packet policy checked as candidate predicate, not an execution of the actual legacy wrapper.

## Candidate contract for next integration
Default whole-packet policy must remain unchanged. Any optional slot policy must be explicitly selected for finite dynamic provider only. Distinguish current generation, queued activation and individually published slots from complete packet readiness; old backing bytes alone never prove availability. Invalidate read eligibility immediately on an accepted new command, including equal-valued rows; old completion on the replacement boundary must not admit the new generation. Fresh reset instance must not inherit eligibility or generation identity from a prior epoch. Keep unsupported mode and unavailable-result diagnostics. No physical MCU behavior inferred.

The probe supports feasibility of using existing snapshot information for this finite fixture; it does not establish that the public epoch or unified interface exposes sufficient provenance under all compositions. Next gate: native reproduction of this probe and previous slot-read observation, then separately qualify the optional wrapper behavior against default parity, queued/restart/abort and fresh epoch cases, followed by group02 unchanged-input acceptance when exact prerequisites are available. Do not transfer the four sibling dependencies as a claimed stock compatibility fix before qualification.

Group01 may register one scoped direct host probe; group02 may consume the proposed contract as a candidate, not an accepted integration. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED; stock F04 OPEN. No existing model/core/firmware, main, CI, registry or other group changes. Native Node replay and actual wrapper integration remain OPEN.
