# HC11_G7_CPU_ADDRESS_TIMER_IRQ_20261209 — NATIVE PASS (scoped)

Group 06, 2026-12-09. One new directed integration: ordinary OC1 timer interrupt accepted and returned by synthetic HC11 CPU while CPU-addressed SPI, nominal ADC and SCI share the same modeled clock. No stock ROM or hardware.

## Provenance

- Upstream main `246a0a8aa927f2cdce9d70451a3419b50165c09f`, remote group branch not found (connector). Local branch `ecu/06-hc11-emulator`, separate clone of reconstructed prior local tree (not a full upstream checkout). Parent `825ea9042c035226c4d42c8c33a9479c0c1e7796`, new local commit `63ae83cfe76dafd610fb9bb9f2583c17cb5d8570`, clean tree, no push.
- Primary baseline: [HC11 core qualification 05](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_CORE_QUALIFICATION_05.md) (4355 scenarios / 20483 historical assertions, logical IRQ frame order, not physical cycles); [HC11-99](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_NOMINAL_CPU_TIMER_SCI_99.md); [nominal SPI adapter core composition](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_G7_SPI_ADAPTER_CORE_COMPOSITION_20261207.md) explicitly excludes active interrupt service; previous local shared address integration archive `HC11_G7_SPI_CPU_ADDRESS_SHARED_20261209.zip` SHA-256 `c332cb3f9b34a1bd552f72f63b7c67e3d0bbad1d02ac88fe02ad10f187b53a15`, CRC PASS. No historical test suite repeated.
- New file `tools/test_hc11_cpu_address_timer_irq_20261209.mjs`, Git blob `659c9987baca4c256d18ddf73a1b5a216744f013`, SHA-256 `2c469dbacfb06ca63969d13631ebf51549abc47ee2e8f108c203b0ab7771d017`. 12/12 upstream source identities matched; 13/13 unchanged dependencies identical to previous archive and parent commit, verified after execution. New test syntax checked before execution; all 14 syntax checks PASS after execution. Original upstream core and models unchanged. Manifest contains exact identities.

## Execution

Linux x86_64; Node v22.16.0; git version 2.47.3. One native ESM run `node tools/test_hc11_cpu_address_timer_irq_20261209.mjs`, exit 0, zero stderr bytes, stdout SHA-256 `03655b82186996d9785b19e85bf3cd412c1d7a8a1750ecdfecab8e4bf2c8a7cc`. Log SHA-256 `4c05616b03512ae32710cdca247fdf162605b7981813c8bd2bcdfaecd774a1d6`.

`{"cases":3,"interrupts":3,"spiFrames":3,"instructions":696,"cycles":1686,"checks":{"integration":774,"reusedContract":2127},"totalChecks":2901}`

| SPI divider | IRQ admit E | RTI return E | SPI complete E | First observed E | Callback kind | Synthetic chunks JSON SHA-256 |
|---:|---:|---:|---:|---:|---|---|
| 2 | 86 | 124 | 80 | 80 | instruction | `246a7359bb2ad1c9064ff91c203905a3cc5eb8f75f6b33ca09e9218b10ffb560` |
| 4 | 86 | 124 | 96 | 98 | irq | `686c3d0c4352a2dd12f061317ac227cfeeed5759db7423f111a241566165c6d5` |
| 16 | 86 | 124 | 192 | 192 | instruction | `c2e58f0b2e96fb5b376e5732aba96a95ff94fdfea7eaa30ed62a1218c2817ad0` |

All three cases use one naturally generated modeled OC1 compare, free-running Timer divide-by-one and `clearWins`, explicit host-side `pendingVector`/`enterInterrupt` dispatch at instruction boundaries, and a synthetic ISR reading and acknowledging the timer flag before RTI. No direct flag injection. Each case has 232 executed instructions, 562 modeled cycles, one accepted/returned IRQ, one completed SPI frame and one ADC sequence. SCI TX preamble and data complete at 192/352 E; ADC at 185 E. SPI completion at 96 E is observed on the IRQ entry callback at 98 E, not a claim of physical bus sampling. IRQ occurs while ADC and SCI are active in each case; SPI is already pending / active with completion during entry / active with completion after return respectively. Context restoration, balanced stack, ordinary ISR acknowledgement, shared clock, final SPI/SCI/ADC CPU observations checked. External SPI select and peer byte, SCI input remain explicit fixture stimuli.

## Accounting and limits

2901 counted assertions (774 integration-labelled, 2127 reused-contract checks in new scenarios). Loop guard checks excluded from this counter. New directed composition; no additive historical unique coverage claim. No full matrix, SPI/SCI interrupt source, COP, actual MCU reset/retention, stock ROM, pin timing, actual FCC part identity, hardware, firmware, calibration, CI, shared registry, TODO or S01 changes. Timer logical boundary and `clearWins` are existing model assumptions. The host explicitly admits the selected IRQ; not autonomous complete MCU arbitration or physical latency. No stock F02–F04 closure.

## Handoff to 01

Scoped ordinary timer IRQ/shared-peripheral integration NATIVE PASS. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Next closest: determine generic COP/reset lifecycle requirements from existing primary reports and exact HC11E applicability before extending model; do not repeat CPU-only reset tests. Exact FCC part, ROM hash and common lifecycle reference depend on group 02; no new ROM needed for synthetic fixture. Remote branch absent; local reconstructed commit only, no publication. Full log and source manifest included.
