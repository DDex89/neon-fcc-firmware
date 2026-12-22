# HC11_G6_RESET_STORAGE_20261209 — G6 retention integration

2026-12-09. NATIVE PASS scoped. Generic synthetic HC11E fixed register base. No actual FCC ROM (ROM SHA-256 N/A), no external device or physical retention test. Fixture hashes per case in native stdout. Upstream `246a0a8aa927f2cdce9d70451a3419b50165c09f` verified via connector; branch `ecu/06-hc11-emulator` absent remotely at preflight. Local reconstructed history, previous HEAD `8d69b057e7aa7840618affcf4b254b02f343a259`, exact dependency import `86e28bdea2a6da0f7a0e7a5e97d887b4dc9d05b5`, test commit `6cbb074f824d573b54a3847704e94aa747ee0c1c`; no GitHub writes, CI, stock worklist or shared register edits.

## Primary evidence reused (no replay)
- [HC11-117](https://github.com/DDex89/ECU-Test-Bench/blob/246a0a8aa927f2cdce9d70451a3419b50165c09f/profiles/HC11_G6_G7_RECONCILIATION_117.md): host snapshots/epoch scoped PASS; full physical retention remains open.
- [STORAGE-EVIDENCE-58 / HOST-SNAPSHOT-59](https://github.com/DDex89/ECU-Test-Bench/blob/61b5c091ada1963fdb94e9dda0fd469d2f52ff6c/profiles/FCC_STOCK_S01_STORAGE_EVIDENCE.md), HC11-101/102 as indexed in RESEARCH_REGISTER: host array copying, policies and independent instances already tested; not counted again.
- Previous local `HC11_G6_RESET_PERIPHERAL_EPOCH_20261209` report, manifest, archive and native result: 96 directed scenarios, no new physical claim. 15/15 prior manifest identities verified; existing tree unchanged. Imported exact host_snapshot_fixture.mjs Git blob dfcf1a1de3306bde85a0338381dcfc67544f137e from connector; not new upstream code.

## New delta
`tools/hc11e_reset_storage_fixture.mjs` uses existing host snapshot policies with CPU RAM backing and a separate read-only durable overlay. Synthetic addresses: scratch 0200–0207 (8 bytes), session 0300–030F (16 bytes), durable 6000–600B (12 bytes); observation scratch 0350 onward, stack seed 04FF. These are deliberately selected fixture regions, not FCC/HC11E EEPROM memory map or RAM-OWNERSHIP classifications. Explicit clear of scratch, explicit clear/retain for session, copy of seeded durable bytes. No EEPROM programming, timing, erase, endurance, NVM power-loss semantics or physical durability.

`tools/test_hc11e_reset_storage_20261209.mjs`: 4 x 4 ordered host reset-cause pairs x 2 x 2 session policy pairs = 64 scenarios / 128 RESETs. CPU writes actual RAM with synthetic LDAA/STAA, starts SPI via SPCR/SPDR; storage policy applied at instruction boundary, existing peripheral epoch adapter replaced, same CPU resetCPU invoked. After each reset CPU captures all 36 storage bytes and selected SPI reset registers, rewrites RAM, starts new SPI. First two SPI frames active when reset; last one completes normally. Checks include neighboring bytes, backing memory distinct from durable overlay, explicit policy failure without mutation, copy isolation, independent backing arrays, retired device frozen, absolute clock and fresh SPI result. Actual device reset arbitration/EEPROM programming excluded. RAM policy is not inferred from reset cause. Fixed selector 3 and retain BAUD policy isolate storage delta, no repeat of previous full matrix.

## Execution and accounting
Node v22.16.0, git version 2.47.3. Native invocation from package root: `node tools/test_hc11e_reset_storage_20261209.mjs`. Exit 0, stderr empty. All 25 tracked JS modules syntax checked; 15/15 previous manifest identities and imported snapshot hash exact, no existing model modified. One native test run, zero historical suite replays.

| Metric | Value |
|---|---:|
| Scenarios | 64 |
| RESET transitions | 128 |
| CPU instructions | 28288 |
| Absolute modeled E-cycles | 87168 |
| Storage checks | 1602 |
| Composition checks | 768 |
| Reused clock/core contract checks | 57024 |
| Total assertion executions | 59394 |

2370 storage/composition checks include reused isolated copy/retention behaviors in a new context; no claim of 2370 independent new semantic assertions or additive historical aggregate. Independent-instance check is at the storage fixture/backing-array level, not a concurrent multi-CPU simulation. All directed results PASS within synthetic scope. No physical measurements.

## Identity and handoff 01
- Module SHA-256 `be82a458746ddc1d2e706b79b58a60457e273aead7284029ca415258c95c1fe5`
- Test SHA-256 `310ecbc79be89d8e9432698b8d7391cae5eccea6aeca6841cb79047c232cbfae`
- stdout SHA-256 `a7e67fa8e1909bcaedeb56e9a15b22a6063ed8f31c5ad49357f08ca7d381c599`
- stderr SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`
- Full file hashes: manifest; full per-case diagnostics and fixture SHA-256: stdout/log.

G6/G7 PARTIAL; G8 OPEN; G9 DEFERRED. Explicit memory-policy integration CLOSED scoped; physical RAM/EEPROM retention and concrete FCC mapping remain PARTIAL, RAM-OWNERSHIP remains parked. Next: reconcile generic COP/IRQ and reset software residuals against F02–F04 requirements. Group 02 must supply exact FCC MCU variant, original ROM identity and SHA-256, plus one shared scenario and existing primary log for a non-duplicating exact-ROM integration; if unavailable, document blocker and choose independent requirement-driven software delta. Do not publish or alter shared registers without coordination.
