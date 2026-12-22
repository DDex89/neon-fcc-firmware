# FCC C4 Spark RAM reference reconciliation — 2026-12-05
ID FCC-C4/5007033/O2-SPARK-RAM-OWNERSHIP-42. Continuation RAM-OWNERSHIP-41 d80c0899f52f1e16271330965522b814e53cc3ca. Preflight register MD 1be9e914685fb87767d8a180492e464aced38cbd. Heads FCC c45cfb07d7ca40809e36932f56ba4aa61ee75411, Bench e52c742590dac379a49337e2e943009d5d95d3c5, SBEC3 4548bf14727d681d7fd0c95b4ccf11338314a2c4, ReCore main 1975dd0ef88b43f1c7d457f83590c8f5127e2a5c, DinoFuel ce54f4806472c6677e3f2e8a4868436e4fbe3031, wiki f0bd33444b6e159f0e78d4b7d3893692dcfbb5cd; active ReCore dinofuel-128k TODO afcf7bfaeba887b906811cd7ef1ceee1677bec2f. SCI-LIFECYCLE-45, CAL-DISCOVERY-31 and RING-MAIN-34 independent.
## Method
Reconstructed C3 with 22/3/8/2 old-byte-checked C4/DTC/sentinel/ISO-Y overlay tuples and checksum 33 hex, reused the selected no-cave/neutral compaction analysis from tools/audit_fcc_c4_indexed_ab_domains.mjs blob 420950d406c274ee56323f0dc60482e01838c8a7. Executed existing structural core and new session-only read-only operand summary. Reproduced 20838 graph nodes,1433 indexed operands,590 conditional finite envelopes. Direct screen counts recognized direct-page/extended byte and word memory operands plus bit accesses, excluding immediate literals and transfer operands; uses existing decoder, not independent opcode proof. Indexed screen checks prior address envelopes including width and wrap; counts are site/address incidences, not unique accesses over all rows or naturally admitted paths. No new runner saved, standalone CLI or SHA256 recomputation. No diagnostic service executed.
## Results
54 distinct decoded direct operand sites overlapping 11 inspected bytes. R/W/M = read/write/read-modify-write; indexed columns are finite and partial envelope site incidences respectively.
| RAM | Direct R/W/M | Wide direct | Indexed finite R/W | Indexed partial R/W |
|---|---|---:|---|---|
| 00C7 |2/1/0|0|12/2|5/0|
| 00C8 |3/1/0|0|12/2|5/0|
| 00C9 |8/2/0|0|12/2|5/0|
| 00CA |1/1/0|0|12/2|5/0|
| 00CB |2/2/0|0|12/2|5/0|
| 018B |3/3/1|0|3/0|3/1|
| 018C |0/2/0|0|3/0|3/1|
| 018D |0/2/0|0|3/0|3/1|
| 018E |7/1/0|0|3/0|3/1|
| 018F |5/1/0|0|5/1|3/3|
| 0190 |5/1/0|0|5/1|3/3|
C8 direct references exactly match named source screen in RAM-OWNERSHIP-41: three reads and one write, no further recognized numeric or overlapping direct word reference in selected graph. Absence of wide direct operands is not proof of independent storage. Indexed envelope incidences include broad ranges, overlap does not establish actual access. 843 indexed sites still not fully resolved; no global ownership or diagnostic exclusivity claim. No new defect inferred. 018C/018D lack recognized direct reads but have two writers each and possible indexed consumers, so cannot be treated as free. Existing stock semantics and reset ownership retained. Additional-state information count remains conditional, no physical resource selected.
## Next
Separate ordinary bulk initialization and other known shared owners from unresolved indexed envelope incidences using existing evidence; keep external diagnostic domains opaque and do not execute services. Qualify semantics and state ownership before any publication implementation. No production ASM/ROM/FLASH/firmware/calibration/XDF/EEPROM/CI/hardware changes; no new RAM/ROM reservation, emulator or hardware execution.
