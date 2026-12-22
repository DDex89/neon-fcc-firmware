# FCC Stock S01 — RESET-INTEGRATION-56 / RESET-EVIDENCE-57

2026-12-05. Preflight pin 0de4f66029c54b99abc38c1bee2f73c60c927cc9. Reviewed RESET-CONTRACT-55 and current JSON reconciliation; parallel Spark accounting retained. Repository sources are authoritative. Local existing core/model/contract files matched their earlier recorded Git blob identities; no existing source changed.

## RESET-INTEGRATION-56
Reusable opt-in [synthetic fixture](../tools/fcc_synthetic_reset_fixture.mjs), commit 64b7764770309f1c42cd7feb5885d5870008391a, blob ad198c253093fac82b15a79f4a77a4a819d17386; [test](../tools/test_fcc_synthetic_reset_fixture.mjs), commit 5b76435cc164bb9d2592ee5508b5f5a0712720df, blob 66e9fcd0f4e49da9eb92686935a8a0ddda8f1260. Published readback hashes match actual locally executed files. The factory constructs only a bounded synthetic NOP fixture, no arbitrary firmware loading or external interfaces. Existing CPU/timer/SCI models and callers unchanged. Explicit CCR seed, BAUD alternative, SPI divider seed and backing bytes follow RESET-CONTRACT-55; no new hardware semantics.

Native Node v22.16.0: 65536 contract parameter cases (all 256 CCR seeds x32 BAUD x4 divider seeds x2 policy alternatives), 96 paired fresh-instance scenarios (3 selected BAUD x4 timer configurations x2 policies x4 dividers), 8 invalid input guards; 67176/67176 assertions. Tests compare explicit contract formula, independent instances, local shared clocks, snapshots and bounded fixture exhaustion. Selected native test output SHA256 35e42b5a5c601bef2dee00c0404f0dfaec47397b35834498dce523dca2d4df35. Not full MCU reset or application execution.

Re-ran extended runner (311257,14 modules,25 verified inputs), word (221408), scope (1194), old reset contract (57348), all exit0, stdout hashes identical to previous reports. New fixture test exit0. Total selected native assertions in this pass 658383, of which 67176 new, 591207 repeated. No independent hardware coverage claimed.

## RESET-EVIDENCE-57 — qualification inventory
Classify existing evidence without inferring a physical reset from fresh object creation. Evidence levels: synthetic model behavior, source/documented contract, physical/firmware qualification still open.

| Domain | Existing evidence | Remaining evidence |
|---|---|---|
| CPU local initialization | RESET-CONTRACT-55, RESET-INTEGRATION-56; known CCR bits and explicit seed | physical reset state, reset-cause semantics |
| CPU/timer/SCI shared time | SCI-CPU-42, SCI-LIFECYCLE-45, RESET-INTEGRATION-56 | full system transition, not merely new instance |
| SCI local reset | SCI-RESET-43; selected character-level state | physical reset and line behavior |
| BAUD reset | two explicit host conventions | resolve documented summary vs SCR retention discrepancy |
| INIT/SPCR | known selected backing-byte values | relocation/SPI semantics not implemented |
| RAM/EEPROM | no new evidence in this SCI lane | separate documented storage retention qualification, board evidence |
| Actual ordinary firmware operation | prior evidence remains separate; no new execution in this pass | independent integration qualification on authorized bench |
| Physical reset and electrical operation | not performed | laboratory measurement |

No new nominal SCI matrices needed without changed models. Do not interpret assertion counts as percent of hardware coverage. S01/F04 remain OPEN. Optional SCI modes remain deferred as in SCI-SCOPE-53. Next prioritize missing substantive integration/physical requirements rather than proliferating equivalent synthetic reset matrices. No original ASM, firmware, ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
