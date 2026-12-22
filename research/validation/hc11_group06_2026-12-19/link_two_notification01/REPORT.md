# Group06 — bounded second Link notification and steady-state witness

2026-12-19. Parent d3f640f103647ee2914a4ffa3347c861b3a0c514, exact PPROG/retry-state candidate. Separate opt-in candidate; stable/main unchanged. One model delta (Unified), four added diagnostic/test entries. G00 D03 closure remains unrelated.

## Model contract

`linkRequestPulsePolicy='latch-two-timeout'` admits at most two isolated pre-frame latch pulses, never a Link byte. Defaults reject and existing first-only latch-only unchanged. First pulse uses exact old ordered latch admission. Second requires: one already consumed explicit driver response, no new peer route/transfer/owner/record/pending completion, retained SPI policy and stable retained byte; successful post-fall READY-high latch write; exactly 10 strictly later READY-high reads at distinct modeled E times, SPSR=0, later known retained SPDR read with matching statusAt, request release (0403 bit0 rising only), and subsequent SPCR=0x54 write with cleared statusAt. Physical poll timing or device READY not claimed; no response synthesized. Unqualified recovery invalidates second admission; new framed record invalidates recovery, no successful active Link guard bypass. After one admitted second pulse guard prevents third. No PPROG/storage/COP/SPI router change. Existing no-owner retained statusAt behavior is deliberately unchanged.

## Checks

56 exact source syntax checks. 18 prior suites exact output (8,210,470 declared checks, overlapping); new 25-scenario suite, 768 checks twice exact. Denials include 9/11/same-E polls, absent/wrong READY/status/data/release/SPCR, wrong order/value, selected peer or changed latch, no retained byte or owned policy, third pulse, restart while request staged. Active framed exchange exact vs strict mode.

Four original ROMs, 2 PPROG x 2 SPI read x 3 pulse policies x 3 hypothetical replies: 144 unique combinations/288 A/B executions. 96 original strict/first-only full prior outputs exactly match after dropping the new diagnostic field; 40 new unused opt-in identical to prior first-only projection; 8 advanced cases. Second pulse rises at exact old guard, falls +8 E; then second timeout and third strobe refusal. A/B exact. No EEPROM modification, no COP expiry, three TOC1 IRQs, one actual modeled driver transfer, three reads of the same retained value; no Link frame, READY-high only.

| ROM | second strobe E | third strobe E | advance E |
|---|---:|---:|---:|
| 4874154 | 58480 | 62321 | 3841 |
| 5007033 | 58457 | 62299 | 3842 |
| 5269646 | 58471 | 62310 | 3839 |
| 5269709 | 58457 | 62297 | 3840 |

### Complete 256-value domain

Four ROMs x 256 = 1024 unique sweep cases / 2048 actual A/B executions; all values consumed correctly, exactly three SPDR reads, all 65,536 CPU memory bytes actually compared to reply=0, CPU path/final register/normalized entire recorded result identical per ROM. Normalization only explicit reply label, SPDR read results, driver history value, retained transport byte and recovery retained byte. Compact raw per-case records plus complete zero-reference output. This extends independence through third guard, not physical response or subsequent path. 8 endpoint cases overlap matrix; 1160 distinct combinations overall, 2336 actual CPU runs for matrix+sweep.

### Third barrier — different recovery

Additional 8 cases/16 A/B instrumented CPU runs exactly match candidate matrix absent added witness field. After second pulse, ten READY-high polls, SPSR=0 then retained SPDR at +4 E, release 0403 bit0, but **no SPCR rewrite** before third rise; statusAt stays stale. No selected peer, owner, pending, busy or new transfer. Third denied both by two-pulse bound and stale status. Next step should distinguish steady-state cleanup from startup SPCR reset: scoped consumption of no-owner status after verified SPI SPSR/SPDR timeout cleanup, not unconditional clearing or a blanket pulse-limit increase. Investigate repeated steady-state timeout behavior, bounded model and explicit physical READY caveat. Preserve strict and prior modes. S01 OPEN; G02 owns all-ROM application scope.

[Evidence ZIP](06_HC11_LINK_TWO_NOTIFICATION_EVIDENCE_20261219.zip) 99362 bytes, payload 145 files, SHA-256 67eba212bb5e6e520abd1e5c7fc808436842a2865188f8445d960ebcff4b5b36. Full raw matrix/sweep/steady A/B, checksums, source identities, three data audits and reproduction instructions. No ROM payload duplicated. Total 2352 CPU executions (including 16 overlapping instrumented replays), 1160 distinct ROM/policy/reply conditions, no duplicate credit for prior suite assertions.
