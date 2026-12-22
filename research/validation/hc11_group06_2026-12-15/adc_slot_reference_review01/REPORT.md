# HC11-G06-ADC-SLOT-REFERENCE-REVIEW01 — primary reference identity and scoped read classification PASS

2026-12-15. Group06 pin 0d88dcdfbe04079f0e3bf02045aa235b0b4c8846; group02 pin c353f844fad0bfe38a4f3079d7635ee459458630. Read the updated group02 report (blob 4c7a9b37826f7a38e60d5c3529c672dd67262081) and fetched its exact original archive through authorized GitHub API base64 file retrieval. No local Git transport, stock ROM execution or archived program execution.

## Primary evidence

Outer archive Git blob 64bd9c51d94fcb8f65f610afef7f6b97661c56ba, 5442182 bytes; nested cadence archive 487681 bytes. Recomputed outer/nested SHA-256, independently checked selected member sizes and CRC-32, parsed the final B4F3 JSON and saved audit JSON, read final exit file as 0. Recomputed both final and first B4F3 observer SHA-256: 2/2 match group02 historical declarations exactly. The first observer was hashed but not semantically audited. See reference-review.json for full digests and counts. SHA-256 implementation checked against empty and abc known-answer vectors. This is not a full archive manifest audit or proof of independent hardware measurements.

## Independent final-record analysis

The 1900 request IDs are unique. All 878 result-read records reference matching entries in the recorded request list, no missing or conflicting request fields. Classify the saved modeled read ages relative to the recorded request start using the existing fixture's 32 modeled E-unit slot spacing and 128-unit completion threshold. This arithmetic is a review of saved observer data, not a new timing measurement. Zero reads precede their individual slot's nominal ready threshold. 322 reads occur before whole-packet completion and 556 at/after completion.

| Slot | Ready before packet complete | At/after packet completion | Before own ready threshold |
|---|---:|---:|---:|
| 1 | 22 | 139 | 0 |
| 2 | 161 | 139 | 0 |
| 3 | 139 | 139 | 0 |
| 4 | 0 | 139 | 0 |
| Total | 322 | 556 | 0 |

The independently derived 322 matches the sum of the saved audit's partial-packet counts; 878 total, 1900 requests, 139 subentries, 1163 IRQ returns agree with group02's reported counts. The acquisition journal contains 572 rows, distinct from the saved audit's 560 selected publications; selection was not independently reproduced here. The archived audit reports 4727/4727 across families, not new assertions from this cycle. Original conditional status preserved. Exact ROM bytes were not retrieved or rehashed.

## Interface disposition

Compare group06 ADC-SLOT-READ-CONTRACT01 (report blob 3ad2e9f34916f55ddc295bafaf0084e9f345d74c): 48 already-published-slot reads rejected in four synthetic host histories by the existing whole-sequence read contract. The historical reference now supplies a concrete ordinary observation requirement for individual completed result slots. These are different datasets and their counts are not additive. Do not extrapolate the reference to physical timing or assert a stock integration failure from a run that has not occurred. Preserve default behavior, fresh-sequence provenance and rejection of unavailable data. The compatibility acceptance should distinguish individual result availability from packet completion and identify generation explicitly, including abort/restart boundaries, before any optional generic interface change is qualified. No model change in this cycle.

Group02 can use these aggregate readback results and exact archived identities without repeating the historical run. Group01 may register primary reference verification and scoped documentary compatibility finding only. Actual integration, exact ROM identity verification, and native replay of the generic slot observation remain OPEN. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Zero new emulator executions; no changes to existing core/models, firmware, main, CI, registry or other groups.
