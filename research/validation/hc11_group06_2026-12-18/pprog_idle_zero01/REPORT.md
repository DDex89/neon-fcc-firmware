# Group06 — PPROG idle zero admission (isolated candidate)

2026-12-18. Parent af9214b44df6455fcdc5dcde084011f265194a95. Scope: no programming or physical EEPROM operations, no stable/main adoption. Source change: exactly two existing model files (EEPROM event + Unified), two added test/probe files.

## Source and original ROM evidence

[M68HC11E Family Data Sheet Rev. 5.1](https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf), §2.5.1 and figure 2-17 (p. 53): PPROG at $103B resets to zero; normal read state with the programming/erase and voltage/latch controls clear. The original hash-pinned four ROMs contain identical 5-byte span `4F B7 10 3B 39` = CLRA; STAA $103B; RTS; STAA at PC $6A1E (three ROMs), $69ED (5269646). [ROM witness](rom_static.json).

Explicit `pprogWritePolicy='idle-zero'` accepts exactly zero through EEPROM event fixture only with no pending synthetic storage outcome or pending BPROT transaction. Default reject is byte-for-byte unchanged; PPROG always reads zero, no programming or erase sequence added; nonzero denied by existing read-only fixture. Accepted zero updates only diagnostic count/lastAt; no data or BPROT/CONFIG mutation, no timing or scheduling effect. Policy retained by restart and must match explicit Unified construction, including supplied storage. Existing host-scheduled synthetic outcome lifecycle remains separate and unmodified. Stock BPROT mask is 0 from previously accepted original startup sequence, not from this change; all EEPROM and CONFIG CPU writes still refused.

## Verification

51 syntax checks; 17 prior suites exact, 8,203,843 declared checks (overlap, no unique count claim); new 12-scenario suite 6627 checks per run, repeated twice exactly. Tests cover every nonzero PPROG byte for four explicit CONFIGs in both modes, invalid values, visible EEPROM/CONFIG writes, map snapshot preservation, pending host event and BPROT denial, completed host event unchanged, restart and matching policy, integrated device comparison.

4 original ROMs × 2 PPROG policies × 2 pulse policies × 2 SPI read policies × 3 hypothetical driver replies (none/0/255) = 96 distinct combinations, 192 bounded CPU runs repeated A/B, 8 Node processes and empty stderr. All 48 strict cases exactly match complete prior run objects after dropping two new diagnostic fields; 40 cases not reaching PPROG also match prior, including unchanged storage. 8 advanced cases admit precisely one idle-zero write at old stop; complete MMIO prefix exact except replaced guard with successful zero. Two endpoint values have identical normalized MMIO, CPU path, memory hash and final state per ROM. No physical driver response assumed; no Link transfer/READY fabricated, only original first consumed driver reply, 2 TOC1 IRQs, no COP expiration, unchanged EEPROM.

| ROM | PPROG guard E | second Link strobe guard E | advance E |
|---|---:|---:|---:|
| 4874154 | 56024 | 58480 | 2456 |
| 5007033 | 55963 | 58457 | 2494 |
| 5269646 | 56023 | 58471 | 2448 |
| 5269709 | 56026 | 58457 | 2431 |

All new stops: second pre-frame request pulse at PC $12BD, write $0402 = $8B after second TOC1 IRQ (first-only policy intentionally rejects). Next: distinguish repeated isolated notification from active Link transaction or real peer protocol; retain first-only mode and strict guard; qualify a separately bounded second-pulse opt-in after timeout/cleanup and confirmed no peer state. G02 owns all-ROM applicability, no hardware qualification, S01 OPEN.

[Evidence ZIP](06_HC11_PPROG_IDLE_ZERO_EVIDENCE_20261218.zip) 56175 bytes, 90 payload members, SHA-256 0c015a7baf8ed188f9c76c734dce5fbdc4f8cdd4d417a7d462225561b4dd00e7. Top-level audit, source identities, checksums and lossless raw payload tar.xz. No ROM bytes duplicated. Parent raw A/B evidence is required by audit. [Stock audit](stock_audit.json), [summary](summary.json).
