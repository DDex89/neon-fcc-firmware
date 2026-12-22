# Group06 — Second Link notification retry-state witness

2026-12-18. Model unchanged from PPROG candidate b56bdbb615124eebba91f7f302a4b867bc0021a8. Additional instrumentation only. 4 ROMs, two explicit hypothetical driver reply endpoints, 8 distinct cases and 16 A/B bounded executions, exact complete prior object projection (only new retryWitness removed), zero stderr. The trace preserves original first pulse, timeout and second barrier. No Link response synthesized.

All eight cases observe ten READY-high polls at the original polling PC, SPSR=0 then retained SPDR at +4 E; the Unified statusAt is not consumed on that no-owner read. This is a bookkeeping observation, not another hardware SPI event. Original firmware raises request latch (0403 bit0), then writes SPCR=0x54; this already clears statusAt in Unified. No owner, selected peer, pending transfer, or statusAt remain when second request rises. PPROG zero accepted after SPCR rewrite. Second strobe still deliberately denied by first-only pulse policy, not by stale status or programming. Do not globally relax retained read or Link byte rules based on this result.

| ROM | SPSR E | retained read E | request release E | SPCR rewrite E | second pulse E |
|---|---:|---:|---:|---:|---:|
| 4874154 | 55140 | 55144 | 55171 | 55284 | 58480 |
| 5007033 | 55114 | 55118 | 55145 | 55286 | 58457 |
| 5269646 | 55127 | 55131 | 55158 | 55285 | 58471 |
| 5269709 | 55114 | 55118 | 55145 | 55286 | 58457 |

Next design: distinct bounded second-notification opt-in, require observable first timeout (READY high polls), retained cleanup status+data, request release, accepted SPCR rewrite with statusAt null, no new transfer/selection/record, correct isolated ordered latch edges. Keep reject and first-only unchanged. Reject third pulse, active framed Link and missing/inconsistent recovery. No stable promotion or physical Link claim.

[Evidence ZIP](06_HC11_LINK_RETRY_STATE_EVIDENCE_20261218.zip) SHA-256 b2b8a98e9c404c27430df808f213f7e7550524527eda843b69e1324b4f68e9ae; 17155 bytes. Lossless raw payload tar.xz, checksums, exact new probe identity, audit and summary. To reproduce audit unpack both this and PPROG payloads and run audit_retry_state.py <retry-payload-dir> <pprog-payload-dir>. No ROM payload duplicated. S01 OPEN.
