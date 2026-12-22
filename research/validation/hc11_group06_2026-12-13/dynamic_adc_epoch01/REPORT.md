# HC11-G06-DYNAMIC-ADC-EPOCH01 — scoped synthetic CPU reset HOST PASS

Baseline eab1460ca3805b0ed9db9ea21c7304cc20fadabc; group 06 only. Prior CPU and OPTION/ADPU Node reproductions already admitted; no rerun. New opt-in lifecycle wrapper binds a single memory object to a fresh dynamic ADC/OPTION/COP/timer epoch, retires at committed boundaries, and rejects access to retired or foreign memory. Five ADC backing bytes are explicitly zero-seeded on initialization as a test convention, not a claim about device reset values. CPU reset uses the existing synthetic external reset vector and explicit register seed; no actual stock ROM, asynchronous reset, automatic COP reset, or physical measurement.

Executed exact pinned source function bodies in V8 with import/CLI wrappers omitted; full Node invocation not yet performed. 288 cases = three modeled E-clock frequencies x two CONFIG seeds x four mux values x two finite controls x six reset cuts. Actual emulated HC11 instructions and resetCPU('external') used. 100752 instruction steps, 288 resets, 211584 modeled cumulative E cycles including modeled 3-cycle reset events. 240 interrupted first conversions retired, 48 completed before reset; 288 fresh sequences complete after reset. 1440 retired-object guard rejections with old state, new state and full memory unchanged. 864 additional fresh power/freshness/foreign-memory guard checks. 9216 state + 203520 clock + 2304 guard + 576 provenance = 215616 checks PASS. All 288 unique rows independently reviewed with 3466 documentary predicates PASS; no additional runtime count. No prior capture/history carried into next epoch, old results frozen, independent raw-byte rows, no stale reads, modeled local/absolute time and PC/SP verified. Unrelated RAM sentinel preserved, not full physical retention proof.

Pinned source identities:
- tools/verify_fcc_binary_isr.mjs ab66b128d0b6ef3e836623676fa70b05c731e812
- tools/probe_fcc_audited_timing.mjs a30cabead19ac4fc55d1756657acc53db28f42d8
- tools/hc11e_dynamic_adc_fixture_20261213.mjs 0976556dd7b69f65e592e94c47fc45649957e7c4
- tools/hc11e_option_config_fixture.mjs 7e3a9c40dfcf911928bcbed2184f6ed3c1fa7573
- tools/hc11e_cop_service_fixture.mjs 9ea4db0831f20651c9cbd6f9e00541979c271623
- tools/hc11e_dynamic_adc_option_20261213.mjs de00bfea409561b322c632746abbe2995236fde2
- tools/hc11e_dynamic_adc_epoch_20261213.mjs bc4d522cb5ced9bc00c23388e5686305073f6258
- tools/test_hc11e_dynamic_adc_epoch_20261213.mjs 7d493859a7e074af0cdf90904588bb34549e03f9
- host.stdout.json 1df0c2fadb79f1a3156ba69d6996fd7d235e1ac6
- review.json 4ba61a905fd220b60f5c786a9e3f7e50b9a05c0a

Full-module reproduction pending. Local git ls-remote failed DNS. WSL launcher 06_RUN_DYNAMIC_ADC_EPOCH01_WSL.sh, SHA-256 76acb44acb7c80777e84c9156ee95b28e73f8b3360aaa77f046f19a7afad1626, bash -n PASS; pinned revision 61507101d4c762926e621331e7a38bf6a288e0d8; local checkout or bounded remote fetch, blob checks, source SHA-256 manifest, Node stdout byte comparison, result ZIP. Launcher not executed end-to-end in this cycle. Prior CPU01/OPTION01 binary ZIP containers still pending separate publication; no new archive claimed for this host run. No continuous SCAN, RC ADC, full SPI/SCI/storage composition, actual FCC ROM, silicon timing or physical retention qualification. Next after Node reproduction: integrate optional provider into existing unified peripheral epoch or qualify automatic COP-driven reset within its established scheduler scope. G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED. No shared core, firmware, main, CI, central registry, or other group edits.
