# HC11 Group06 — unified ADC event-replay acceptance boundary

2026-12-16. Read-only peer review at Group06 d3e2559940af2a835d2dafce854cee2ae7bccae8 and Group02 dd6dbb3f9d9d4c26417ef0e530a7c6a1ea418c1e. Group06 has no model change since the native regression pin. Compared both complete Git trees against the published dependency closure and the Group06 regression plan: 21/21 shared source identities and 37/37 current Group06 regression identities match. No drift.

## New peer evidence
Reviewed Group02 report FCC_STOCK_F04_UNIFIED_ADC_EVENT_REPLAY_20261216.md (101bfd922e093af0c051f144ff4e736c57610d6a) and the actual published test source tools/probe_f04_unified_adc_observations.mjs (734e710f85ff18e5507ee220c8e506da2d4e8706). Independently calculated the source SHA-256 f421ba04a7e73b54478c9c9afa64a0fdc4af75f3513b88b645191eb8b7c2cb6d using UTF-8 bytes and empty/abc known-answer checks; matches peer report. The report describes two native processes with identical stdout, four configurations over one historical host-event sequence: fixed/variable finite rows, packet/slot policy. This is a peer-reported execution, not new Group06 execution.

Source review supports the reported scope: the fixture is advanced by saved host events, with no CPU instantiated. It verifies input and reference identities; generation count; each admitted value against a channel/slot oracle; fixed-reference equality; expected rejection counts; exact abort list; conversion count; no early reads; endpoint clock; unchanged EEPROM; and absence of SPI/Link traffic. The variable-input provider and oracle share the declared row-generation formula; this checks capture/routing against the specified synthetic row, not independent analog accuracy. Exact variable changed-value totals (856 and 547) are reported observations; the executable acceptance condition requires only a positive changed count, while checking every admitted value. Configuration snapshot is recorded, not independently asserted by the final predicate. Neither point invalidates the stated scoped result, and neither warrants changing Group02's test without a requirement.

The new evidence ZIP FCC_STOCK_F04_UNIFIED_ADC_EVENT_REPLAY_20261216.zip is not mounted here, and two title searches of Project/Library returned no accessible result. The historical reference intake ZIP is present in the peer repository; its selected JSON bytes were not independently reopened in this cycle. No independent validation of the new ZIP or exact output counts asserted.

## Acceptance separation
- Generic finite synthetic ADC and optional slot contract: scoped native PASS, unchanged.
- Group02 exact-original unchanged-input CPU comparison using historical device/direct wrapper: peer-reported scoped PASS, unchanged.
- Group02 actual unified ADC-only saved-event replay, fixed and variable inputs: peer-reported scoped native PASS, new.
- Full unified stock CPU composition: OPEN. Host replay excludes actual CPU event generation, active SCI/SPI/Link/EEPROM traffic and COP under this synthetic configuration. Existing Group06 synthetic mixed-peripheral, reset and selected IRQ/COP qualification does not establish stock event contracts.
- G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED.

## Next action and stop condition
Group02 owns the stock reference and must establish the required event/initialization contract independently before full application acceptance. Group06 will address a concrete generic model discrepancy once evidenced, rather than duplicate the peer's stock work or add undirected IRQ/WAIT/STOP matrices. Existing HC11-100 requirement-driven stop rule applies. Do not infer an actual hardware CONFIG, physical timing or complete emulator readiness from the host-only test. No new CPU, model, hardware or stock execution by Group06. No changes to source models, firmware, other branches, main, CI or registry. Group01 may reconcile the new peer-reported scoped gate once, without duplicate runtime credit.
