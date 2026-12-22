# FCC Stock S01 F04 — DTC-READER-35 SCI polling baseline

2026-12-05. Follow-up to [stable response baseline](FCC_STOCK_S01_DTC_READER_STABLE.md) and [DTC-IRQ-34](FCC_STOCK_S01_DTC_IRQ.md). No repeat of the earlier 131 direct response fixtures or concurrent publication experiments.

## Method
Stock B4CC 5007033 / 5269718 restored from the same pinned 60928-byte Enhanced-255 connector blobs (992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac); no fresh SHA256 during session. HC11 core blob 5999dce85a74501bb8c99e82fd85ebedbcf558df. An isolated SCI polling register model implements RX data latch and flags, status-then-data clearing, a basic overrun branch, always-ready transmitter and TX byte capture. No serial interrupt, physical baud timing, line echo, shift-register occupancy or complete hardware register qualification.

Begin with supplied post-handshake ISO state15 and timer227, stable coherent synthetic DTC count/bitmap, no concurrent publication or IRQ. Invoke the actual ROM dispatcher for each poll; positive request input includes one idle poll between bytes. The initial exploratory no-idle-poll cases produced no response; retained as an explicit negative control. Source state16 gates incoming bytes on IsoStep <=9; a received byte resets it to10. This observation is about polling cadence, not a physical inter-byte timing bound. No timer decrement from MainSubLoop, full initialization or elapsed-cycle claim.

## Results
| Case | 5007033 TX bytes | 5269718 TX bytes | Result |
|---|---:|---:|---|
|One code|11|11|PASS|
|Three codes|11|11|PASS|
|Four codes|22|22|PASS|
|Seven codes|33|33|PASS|
|Zero count|0|0|PASS|
|Bad checksum|0|0|PASS|
|RX framing error|0|0|PASS|
|No idle poll between bytes|0|0|PASS|

16/16 selected fixtures, eight positive/eight negative, 14 response frames/154 bytes. All positive cases reached states 15,16,17,14,15, with correct frame headers, checksum, complete ordered code sequence and return to waiting state. No negative case transmitted a byte. The zero-count result is observed stock behavior, not a claim of universal OBD standards conformance. Overrun model branch not independently exercised.

[Polling model](../tools/fcc_sci_polling_model.mjs) commit 3f06f2ed2f2c85274a89178be1b0126c941760aa; [regression runner](../tools/probe_fcc_stock_s01_iso_polling.mjs) commit f624aa5b891c513e9948a885859615c89819d9f5. Equivalent test logic executed in session; saved CLI not independently launched, SHA256 gates and broader regression not executed.

## Remaining
Qualify SCI register behavior against hardware documentation, add elapsed RX/TX timing and integration with existing timer model, qualify normal initialization/session and timeout progression separately. No competing read, response inconsistency, physical diagnostic timing or new firmware defect established by these stable tests. S01 OPEN. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
