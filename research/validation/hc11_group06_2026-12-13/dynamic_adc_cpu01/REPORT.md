# HC11-G06-DYNAMIC-ADC-CPU01 — scoped synthetic CPU integration HOST PASS

Baseline e257a9b9efb2537c9e4107308217390f30be213d, group 06 only. Executed the exact pinned machine/divideHC11/instructionCycles and irqDevice/timedPeripheral function bodies, plus the published opt-in ADC adapter, in a JavaScript V8 host. Module import/CLI entry wrappers excluded for host transport; no Node process execution in this cycle. No stock ROM; CPU-only generated instruction chunks, normal-mode register coordinates, synthetic raw-byte inputs, no device I/O. No previous isolated or nominal suite rerun.

448 cases: four mux values, 16 finite ADCTL controls, seven restart delays. 53376 actual emulated instruction steps, 121088 modeled E cycles, 320 aborted first sequences, 128 completed first sequences, 448 completed second sequences. 55168 clock + 5824 state + 1344 provenance = 62336 checks PASS. CPU executes actual immediate load, extended store and read, and NOP instructions. Input row captured on ADCTL write callback, pending conversion starts at write-retirement clock + 1; completion modeled after 128 E cycles, not silicon timing. Verified CPU reads, immutable captures, mux changes, partial ADR retention, exact restart boundary, CCF, timer/CPU clock agreement and PC/SP. IRQ delivery, OPTION/ADPU, full unified device epoch, continuous SCAN, physical timing and actual FCC ROM are not qualified. No new stock firmware claims.

Independent readback review of all 448 rows: 4934 documentary predicates PASS, exact domain and count checks; not additional execution. Source pins:
- tools/verify_fcc_binary_isr.mjs ab66b128d0b6ef3e836623676fa70b05c731e812
- tools/probe_fcc_audited_timing.mjs a30cabead19ac4fc55d1756657acc53db28f42d8
- tools/hc11e_dynamic_adc_fixture_20261213.mjs 0976556dd7b69f65e592e94c47fc45649957e7c4
- tools/test_hc11e_dynamic_adc_cpu_20261213.mjs a83dc769b2fb2af87747a2d6d00e985733b67042
- host.stdout.json 51024260d01436165742eb76a337b0f5090ae970

Direct Git access from local container failed DNS; no local Node module checkout. Full Node CLI reproduction with the intact modules and exact comparison against host stdout is the remaining gate. Host result is not labeled NATIVE PASS. No shared core, firmware, other group, central register, main or CI changes. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Next after full-module reproduction: connect optional provider to the group06 reset/OPTION/epoch interface under explicit readiness and lifecycle boundaries.
