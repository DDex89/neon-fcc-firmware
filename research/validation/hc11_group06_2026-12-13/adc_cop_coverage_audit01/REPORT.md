# HC11-G06-ADC-COP-COVERAGE-AUDIT01 — documentary reconciliation COMPLETE

Scope: group06 only. Branch baseline 2c55e6062e3165f31c2e2289ed4a817acbb5c99a, main a4c99e614dd7d69fbaa5a2050acb9d56919884c7, merge base fa9b5a5415a9fcae7c3b07ec84371bb3f1ae2f42; +36/-1 before this report. No merge. Follow HC11-100 stop rule: only a concrete requirement, discrepancy or relevant source change justifies new runtime work.

## Residual decisions

| Scope | Disposition | Evidence boundary |
|---|---|---|
| Finite E-clock ADC, provider, OPTION readiness, reset epochs, unified composition | Scoped NATIVE PASS | CPU01, OPTION01, EPOCH01, UNIFIED01 owner primary reports; does not admit analog accuracy or complete FCC applicability |
| Standalone dynamic ADC input | HOST PASS recorded / native OPEN | dynamic_adc_input01/host.stdout.json blob bbfed0f6aad7bfa3edf52f435854f05a5b538752 records 192 parity, 448 dynamic, 384 abort, 8 guard case categories and 11864 checks; categories may overlap; no native primary report in inspected tree |
| COP service all four modeled rates | Scoped NATIVE PASS | COP_SERVICE 36 isolated + 24 integration histories, explicit host handoff, not unified automatic reset across all rates |
| OPTION/CONFIG and disabled COP | Scoped NATIVE PASS | OPTION_CONFIG 1540 register cases, 48 CPU histories; disabled horizon direct-device only, no disabled-COP WAIT scheduler proof |
| Unified automatic COP reset | Scoped NATIVE PASS | G6-05 rate zero, fixed phase 0/1, running and masked WAIT; other rate/phase and service/deadline ties in unified scheduler remain OPEN |
| Dynamic ADC across automatic COP reset and completion boundary | Scoped NATIVE PASS | COP-EPOCH01 16 histories; COP-BOUNDARY01 36 histories; synthetic event ordering, not physical priority |
| General IRQ arbitration, unmasked WAIT, STOP, clock monitor | OPEN / requirement-driven | prior scoped CPU/reset and OC1 evidence does not qualify integrated combinations; not a blanket claim of absent isolated coverage |
| Continuous ADC SCAN and RC clock | DEFERRED pending concrete target requirement | HC11-125 records family SCAN semantics; ordinary documented FCC commands finite; RC not modeled by OPTION fixture; no exhaustive stock audit or new datasheet review here |
| Exact stock FCC applicability | OPEN, group02 dependency | pinned ROM/part, verified SHA-256, agreed reference scenario and target configuration needed; stock lifecycle remains group02 |
| Physical timing and retention | DEFERRED | G9 separate |

The current S01 worklist (main blob d5fe528044eb8ca539c67a7c1b11d344330835cb) prioritizes actual stock family/lifecycle evidence, not optional generic peripheral matrices. F02/F03/F04 remain with group02. Existing heater/Link/COP study uses assumed intervals and conditional host resets; it does not identify actual watchdog rate or phase of the target. Do not infer the required rate from assumed test intervals. No request to group02 sent from this chat; handoff below.

## Evidence publication debt

Three original binary containers absent from inspected branch, while nine exact primary members per report are already published. Git blob lookup returned HTTP 404 for each known original identity; no claim they are absent outside inspected branch/repository access.

| Original ZIP | SHA-256 | Expected Git blob |
|---|---|---|
| 06_HC11_DYNAMIC_ADC_CPU01_20261213_033353_440422695.zip | fc86f08778fc552b9da78389fb5670f363f100576527128225a3d0ab46af3e06 | a2ec7e0291977acd8bfee01df13863e3e2a72996 |
| 06_HC11_DYNAMIC_ADC_OPTION01_20261213_034810_342993104.zip | f36e076b856a34dae786f9bcb77f47155521d72efe0855053951e87d612406e8 | 629092df5ca3955880868f7ab1fc75e6a595bd89 |
| 06_HC11_DYNAMIC_ADC_EPOCH01_20261213_040910_702347975.zip | 95988cc119cba73e18c1443d8190836d149372f57f3731f1b9340e1f1ebcef40 | a8792b343f397eb6228a93c7c98a996f3adb6b44 |

UNIFIED01, COP-EPOCH01 and COP-BOUNDARY01 originals present in tree. Preserve exact originals when supplied; never recreate ZIPs and label them original.

## Pinned report identities

- profiles/HC11_SOFTWARE_READINESS_100.md 350ed5d51fa4280ea24173e5f7280d46e265f340
- profiles/HC11_CONTINUOUS_ADC_SCOPE_125.md 061c6d152c067a164495d89db17e238c9f78b57b
- profiles/HC11_G7_RESIDUAL_SCOPE_114.md dbd231ad0d0b2bbafa3fb09a3a02b2a6ee874a2d
- profiles/FCC_STOCK_S01_HEATER_LINK_COP.md 8ad1e17c5c5facdd955f34c8a825cd8be994ce3f
- validation/hc11_group06_2026-12-09/cop_service/HC11_G6_COP_SERVICE_20261209.md 57121c929396de68dbe09bc40e2ce2cf59d57830
- validation/hc11_group06_2026-12-09/option_config/HC11_G6_OPTION_CONFIG_20261209.md 3d137a31b190f5967906bc53ea6f8cf1155bf6a3
- validation/hc11_group06_2026-12-12/unified_cop_scheduler/REPORT.md acce3d85fd061043df080dc699374e3028f93e00
- validation/hc11_group06_2026-12-13/dynamic_adc_cpu01/owner_node_033353/NATIVE_RESULT.md 89b7d3e8d62186a7ac65aa8d2ca10fe2c2c5e07b
- validation/hc11_group06_2026-12-13/dynamic_adc_option01/owner_node_034810/NATIVE_RESULT.md 47f0e521ae061d9f5fcfd45cbc6571309533d905
- validation/hc11_group06_2026-12-13/dynamic_adc_epoch01/owner_node_040910/NATIVE_RESULT.md d5fae2d7ea7eea2ab7e4f418daad43b037ac0e21
- validation/hc11_group06_2026-12-13/dynamic_adc_unified01/owner_node_042825/NATIVE_RESULT.md 2bf01f8cab0d06abda3fa7ed3555b9061a6c7b39
- validation/hc11_group06_2026-12-13/dynamic_adc_cop_boundary01/NATIVE_RESULT.md bcef5d19108cfd582a4bd716b0ecd319c71679c0

## Handoff and next gate

Prioritize outstanding isolated dynamic ADC native reproduction (existing test only) and original archive recovery. For group02 request documented target HC11 part/CONFIG/OPTION, ROM identity and hash, a shared ordinary reference scenario and expected observational contract; no duplicate lifecycle tests. For group01 record audit COMPLETE, zero new runtime assertions, no additive coverage, three original ZIP publication debts and isolated native OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No code, firmware, calibration, main, CI, common register or other group edits. No new hardware/datasheet verification.