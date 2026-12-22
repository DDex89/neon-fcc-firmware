# HC11-G7-SPI-DISABLED-IDLE-20261209 — scoped native fixture PASS

Group 06; 2026-12-09. Upstream `DDex89/ECU-Test-Bench/main` read at `246a0a8aa927f2cdce9d70451a3419b50165c09f`. The designated remote branch was not found by branch search; compare endpoint returned 404. Work used an isolated reconstructed five-file snapshot, not a full upstream checkout, on local branch `ecu/06-hc11-emulator`. Local snapshot commit `c92efb86a78a52d5bb60b88322778fc72393c4ab`; test commit `c9c46617fae1d3de1f656a61450dc9213acfac33`. No remote mutation.

## Primary evidence

- [Named register fixture](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_G7_SPI_REGISTER_FIXTURE_20261207.md): disabled configuration explicitly not separately qualified; 864 previously executed checks per run.
- [G6/G7 reconciliation](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_G6_G7_RECONCILIATION_117.md): nominal replay closed scoped; actual MCU register binding/reset open.
- [Independent native combined replay](https://github.com/DDex89/ECU-Test-Bench/blob/f970ada1a4683bae455c821fb28d602bdeffb820/profiles/HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md): 13,367,824 repeated checks, no new functional assertions. Not repeated.
- [CPU/ADC/SCI/SPI adapter composition](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_G7_SPI_ADAPTER_CORE_COMPOSITION_20261207.md): 66,512 checks per run, previously qualified callback composition; actual CPU SPI accesses absent. Not repeated.

## Native test

`tools/test_hc11e_spi_disabled_idle_20261209.mjs` SHA-256 `5feead810b5069b5443720cdbb86930a751273b51ea5acaebc2f02c56f388609`, Git blob `4da74cf07a0b334ee0df7bf9ed491bf5864364c2`. Linux x86_64, Node 22.16.0, Git 2.47.3. Five upstream source blobs matched the connector identities before and after (see log); 6/6 syntax checks. One native run, exit zero. Four paired SPI modes/dividers (not a Cartesian matrix). Each case has disabled idle before first frame, ordinary enabled transfer and service, disabled idle preserving previously received byte, re-enabled transfer and service. Synthetic absolute clock endpoint/delta passed through existing register fixture/adapter/bridge/controller; no CPU instructions executed. Disabled windows each span 8*divisor+3 modeled cycles. No write while disabled, in-flight disable, interrupt, physical electrical behavior, full reset, address binding, exact FCC part or stock ROM behavior qualified.

`{"cases":4,"disabledWindows":8,"frames":8,"checks":196,"status":"PASS"}`

196 grouped checks in one new directed fixture; some assertions reuse ordinary transfer behavior as local regression. No additive unique historical aggregate claim. Zero historical reruns. No ROM used. Log `HC11_G7_DISABLED_IDLE_20261209.log`, SHA-256 `aae89ba8de2dcb250d384cf21aafad6f7f7d01fd129965eb98ee4789095d9f11`.

## Acceptance and handoff

Disabled idle transition PASS only at existing synthetic named register interface with generic clock bridge. Overall G6/G7 PARTIAL; G8/F02–F04 OPEN; G9 DEFERRED. The integrated CPU-controlled register path remains OPEN; require a native checkout or matching source archive including CPU and peripheral composition plus a documented HC11E device register binding. Group 02 must identify exact FCC ROM and digest and agree one common stock scenario before stock lifecycle qualification. Full MCU reset/retention and physical timing not established. No existing core, model, firmware, calibration, shared MD/JSON registry, S01, root TODO, CI or hardware modified. Local branch is not a published branch; new test only. Suggested registry entry for group 01: HC11-G7-SPI-DISABLED-IDLE-20261209 / NATIVE FIXTURE PASS scoped / 4 cases, 8 disabled windows, 8 ordinary frames, 196 grouped checks; CPU binding and full device behavior OPEN.
