# HC11-G06-DYNAMIC-ADC-OPTION01 — scoped synthetic HOST PASS

Execution baseline 8f4a683a9210b7637d3eb84dfec911bb3a505b1e. Group 06 only. Previous dynamic CPU integration Node reproduction already admitted; not repeated. New opt-in adapter uses the existing OPTION/CONFIG/COP fixture with dynamic finite ADC and timer device. Existing defaults and shared source unchanged. Exact function bodies (CLI/module import wrappers omitted for transport) executed in a JavaScript V8 isolate; no full Node module invocation in this cycle. No stock ROM; generated CPU-only instruction chunks and synthetic raw byte inputs, normal-mode register coordinates.

384 directed device cases = 3 modeled E-clock frequencies (1/2/4 MHz) x 2 CONFIG seeds (COP enabled/disabled) x 4 mux values x 16 finite controls. 48 distinct CPU cases use the same frequency/CONFIG/mux domain, two finite controls. 432 cases, 864 captured input rows and completed sequences, 4992 rejected operations; 4608 of those check no change of modeled state/full memory and no provider invocation (12 per direct case); the remaining 384 check uninitialized rejection. 18784 executed CPU instructions, 40256 modeled E cycles in CPU cases only. 8544 state + 72528 clock + 4992 guard + 5808 provenance = 91872 checks. Checked power-up readiness immediately before and at the fixture boundary, no stale reads, active power/clock change rejection, RC unsupported, immutable input, repower and fresh conversion, CPU reads, PC/SP, and COP service parity. Independent readback review: 4042 documentary predicates PASS, not additional execution. All 432 rows unique.

Source identities:
- tools/verify_fcc_binary_isr.mjs ab66b128d0b6ef3e836623676fa70b05c731e812
- tools/probe_fcc_audited_timing.mjs a30cabead19ac4fc55d1756657acc53db28f42d8
- tools/hc11e_dynamic_adc_fixture_20261213.mjs 0976556dd7b69f65e592e94c47fc45649957e7c4
- tools/hc11e_option_config_fixture.mjs 7e3a9c40dfcf911928bcbed2184f6ed3c1fa7573
- tools/hc11e_cop_service_fixture.mjs 9ea4db0831f20651c9cbd6f9e00541979c271623
- tools/hc11e_dynamic_adc_option_20261213.mjs de00bfea409561b322c632746abbe2995236fde2
- tools/test_hc11e_dynamic_adc_option_20261213.mjs 291a72f4f854ce6e451e287dd83ca9921d06eb4d
- host.stdout.json c9ac30b91ef60c581cf849d2b53362f88c4eec20
- review.json 7ebb076401a9009177b8f5faf04d3daefe839a04

Full Node CLI reproduction remains pending: local git ls-remote failed DNS. The existing fixture convention of ceil(eHz/10000) stabilization and 128 E-cycle finite sequence is retained, not hardware validated. No RC ADC, SCAN, actual reset/restart, unified SPI/SCI epoch, physical I/O, silicon timing or ROM qualification. No G6/G7 global closure; G8 OPEN, G9 DEFERRED. Prior CPU integration original binary ZIP publication is still a separate pending archival action. Next after reproduction: dynamic ADC reset/epoch lifecycle and integration with existing group06 peripheral composition. No other group, central registry, shared core, stock firmware, main or CI edits.
