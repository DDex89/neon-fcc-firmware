# Group 06 — SCI equal-rate preamble diagnostic candidate

2026-12-18. Parent `9911ff444339dea4576639207b7f8d70378b8630`, independently verified 15-suite disabled-COP baseline. Scope: character-level model only. Candidate is isolated; strict default is unchanged.

## Finding

All four Group02 ROMs register SCCR2=0x0C at E20028, then BAUD=0x22 at E20032. Reset summary seed BAUD=0x04. Existing `sciBitCycles()` evaluates both encodings as 256 E-cycles per bit (frame 2560 E-cycles); the write changes encoding but not modeled bit period. Active TX preamble starts E20028, ends E22588. The strict model rejects the BAUD register change regardless of equal period.

New explicit `sciBaudWritePolicy='equal-rate-preamble'` admits only same modeled bit-period writes during the first unobserved preamble, with TE set, no holding data, no armed TX/RX status, no queued RX/flags/idle deadline/prior RX events or TX completion/discard. Only the BAUD latch is changed; character state and deadlines are retained, no reinitialization. Different-rate writes and other active states remain guarded. Policy propagates through reset peripheral/route/unified options; default `reject` unchanged. This is an intentionally bounded diagnostic, NOT a silicon divider-phase claim.

## Evidence

- 46 source syntax checks; 41 unchanged source blob identities, three changed modules, two new scripts.
- 15/15 prior suites executed once on candidate Linux (Node v24.24.0); stdout exact owner Windows reference, all exit zero, stderr empty. 8,199,425 declared checks (overlapping).
- New synthetic suite: 2080 cases, 4249 checks per execution; two byte-identical executions. 2048 encoding/policy pairs: 12 same-rate distinct encoding admissions, 12 strict alias denials, 1960 different-rate denials; same-register writes remain idempotent. Includes queued/pending/retired/history/reset restrictions and unified policy propagation.
- Four original 60,928-byte ROMs verified against archive SHA256 cf40e290b74d4948ae3d6fda0ba21e6d18af3f85d95aac9929185666b8909f55 and per-ROM hashes. 32 ROM/config/COP/SCI combinations, 64 CPU prefix runs including repeats, 8 Node processes; A/B bytes exact, all exits zero/empty stderr. 16 strict cases exactly match the recorded Group02 CPU/IO/config/COP outputs. No other group's source or branch changed.

| ROM | strict SCI stop | opt-in SCI stop | next guard PC |
|---|---:|---:|---|
| 4874154 | E20032 | E20301 | 0x9013 |
| 5007033 | E20032 | E20301 | 0x9013 |
| 5269646 | E20032 | E20301 | 0x8FE2 |
| 5269709 | E20032 | E20301 | 0x9013 |

Opt-in reaches +269 E-cycles, +87 iterations (5400 -> 5487) in 12 of 16 opt-in ROM/config/COP cases. The four synthetic NOCOP+strict COP cases remain at E2852. Every advanced path stops on SPDR=0xEB at 0x102A because no peer reply is provisioned (driver CS asserted via 0x0403 write 0x0B at E20293). No reply invented. Enabled COP services extend to E20142, deadline E151214 without reset; disabled service-pairs record three pairs. IRQ count zero, EEPROM unchanged. After admission the before/after SCI snapshot differs only in baud=0x22.

## Artifacts and handoff

[Full evidence ZIP](06_HC11_SCI_EQUAL_RATE_PREAMBLE_EVIDENCE_20261218.zip), SHA-256 `fe4660bb5f89055eaa0a6eb1f25ecf5549ccccf7dae73ea06d64bf9dde9f0f3a`, 78 members; [summary](summary.json); [source identities](candidate_source_identities.json); [stock audit](stock_audit.json). Contains raw outputs and Group02 reference data, not the ROM bytes. Source and tests live in tools/. 
Group02: replay exact candidate with explicit SCI policy, confirm SPI command/driver response against existing peer/device evidence, not fabricated reply; stop if response contract unknown. Group00: admit scoped diagnostic only; keep stable/default source separate pending coordinated decision. Real silicon BAUD-phase semantics, physical CONFIG, SPI peer behavior, end-to-end stock startup and S01 remain OPEN.
