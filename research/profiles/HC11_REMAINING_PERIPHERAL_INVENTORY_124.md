# HC11-124 — remaining peripheral inventory and missing-only routing

2026-12-06. Preflight dbd265913656f2cac831c0737a0b00f9cf4fdcaa. Documentary review following HC11-123 and additional cross-repository content and commit search. No new execution, no changes to models or ECU firmware.

| Domain | Reusable evidence | Disposition |
|---|---|---|
| Ordinary CPU, instruction timing and modeled low power | HC11-90/96/100, CORE-QUALIFICATION-13 | PASS scoped; no new matrix |
| CPU reset epochs and host lifecycle | CORE-QUALIFICATION-14 (111616 assertions, already included in HC11-96); RESET-CONTRACT-55, RESET-INTEGRATION-56, HC11-101/102/119/120; selected stock RESET-ADMISSION-10 separate | PASS scoped; actual device reset and physical retention separate |
| SCI | SCI-NATIVE-48/51, SCI-WORD-52, SCI-SCOPE-53, RESET-CONFORMANCE-54 (native scope replay), HC11-92–95/105/107 | Ordinary baseline and isolated clean-word reference PASS scoped. Optional integration requirement-driven |
| SPI / companion link | [FCC Stage 7 documentation](https://github.com/DDex89/neon-fcc-firmware/blob/aec1d40c662ff128043b8644f35c449b344e1ad3/docs/en/ccd_and_link.md), HC11-123 | Application description reusable; standalone generic SPI conformance not established. No new SPI implementation assumed necessary; physical transport deferred per worklist |
| Nominal timer divisor/rollover composition | HC11-103/113/116/118 | PASS scoped. Do not repeat |
| Settled ADC sequences and ordinary composition | HC11-106/108/109/110/112/113/116, replays 115/118 | PASS scoped. Independent continuous-scan contract not established by these finite sequence reports |
| ADC consumer mathematics | [FCC ADC reference suite](../validation/nominal_2026-12-06/fcc_adc_reference_suite/README.md) | Parallel existing mathematical evidence, 69307478 core replay assertions and 45 historical summary assertions. CLI wrapper not independently executed at source report; do not add to HC11 totals |
| Physical analog/transport/timing and full device behavior | STOCK_S01_WORKLIST, HC11-100/122 | Separate physical or requirement-dependent backlog; not proof of implementation or lack of need |

## ADC terminology reconciliation

[Existing ADC sequence reconciliation](../validation/nominal_2026-12-05/adc_sequence_reconciliation/README.md) states that the timed model conversion counter represents a completed four-result sequence, not an individual sample. Apply this meaning to the same model's recorded counters, not to independent CPU16 ADC models. In owner direct results HC11-110/112/113/116, 12+24+16+4=56 completed sequence records, corresponding to 224 result slots. Historical output field names and values unchanged; 224 slots are not 224 new assertions or unique physical measurements. Replay excluded from increment. The separate stock observation recorded 12608 completed sequences, 20 restarts and zero early reads; those are existing evidence, not new results.

## Next missing-only action

Prioritize an independently documented ordinary HC11 ADC continuous-scan requirement and check for an already-qualified corresponding model before preparing a new nominal fixture. CPU16 B04 continuous-scan evidence belongs to a different architecture. If no HC11-specific requirement is established, defer this feature rather than creating redundant tests. Earlier proposal for a new SPI reference is not an active unconditional task. Preserve the existing physical/HIL gates and all parallel research.

G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. 77 distinct recorded leaf paths / 513371415 recorded assertions unchanged. No new runtime coverage, no changes to core, firmware, calibration, CI or hardware.
