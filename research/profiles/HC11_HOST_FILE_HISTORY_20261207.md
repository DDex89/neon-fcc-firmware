# HC11-HOST-FILE-HISTORY-20261207 — generic persisted snapshot history

2026-12-07. Directed G6 follow-up to HC11-HOST-FILE-ROUNDTRIP-20261207. Previous test restores a single snapshot and a stable second-generation result; this test persists three changing generations and restores them in both forward and reverse order after the live fixture advances to a fourth state. S02 Studio semantic persistence is a separate measurement-data contract and is not counted here.

Exact fixture Git blob dfcf1a1de3306bde85a0338381dcfc67544f137e verified locally with git hash-object against GitHub. New test Git blob 8fd9fc1c71e68ead9e36fcbda9f04815d0c449b4. Linux Node v22.16.0, Git 2.47.3. Syntax check PASS. Two native runs exit 0; cmp exit 0; stderr 0 bytes each.

```json
{"cases":9,"snapshots":27,"childProcesses":54,"checks":378}
```

Both stdout SHA-256: 1a18840b68dfa6f32ad2b8e27b6d78d8ff6998328bb8b719ef20c6ad49cf4e42. Command: node tools/test_hc11_host_file_history_20261207.mjs.

Three unequal length tuples and three seeds; three distinct persisted states per case. Check exact serialized values, independent fresh reader processes, unchanged files and unchanged fourth live state. Six grouped checks per read and six file checks per case. 378 new grouped assertions; second 378 not recounted; 108 successful child processes over both runs. Provisional aggregate 79 leaf paths / 513372177 recorded assertions, based on preceding 78 / 513371799; not a combined run or unique-state measure.

PASS for the generic test-local snapshot history contract only. Does not qualify a production persistence codec, crash durability, complete device restart, ECU retention or physical behavior. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No changes to existing fixtures, emulator core, firmware, calibration, XDF, CI configuration or hardware.
