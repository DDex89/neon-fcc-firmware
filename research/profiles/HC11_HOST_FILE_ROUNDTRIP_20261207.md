# HC11-HOST-FILE-ROUNDTRIP-20261207 — generic host file roundtrip

2026-12-07. Directed G6 extension of HC11-101/102/119. Existing fixture remains in-memory; this new test uses a test-local JSON representation, real temporary files and separate Node processes. It is not a production persistence codec, ECU RAM/EEPROM model or physical reset implementation.

Source fixture tools/host_snapshot_fixture.mjs independently reconstructed in an isolated Linux directory and verified by git hash-object: dfcf1a1de3306bde85a0338381dcfc67544f137e, matching GitHub. Test source Git blob 05e7dbd86d150249726361246521aba10fb00e2f.

Node v22.16.0, Git 2.47.3. Node syntax check exit 0; two native invocations exit 0, stdout byte-identical by cmp:
```json
{"cases":24,"childProcesses":48,"checks":384}
```
Stdout SHA-256 69f542e947d0ac105cd9b57286a354274041e9d2454157802d1663e8f7feea23. Command: node tools/test_hc11_host_file_roundtrip_20261207.mjs.

Four independent length tuples (including empty regions and 256-byte regions), three seeds, two explicit session policies; two child process restorations per case. Check file contents, unchanged input and parent, restored values and clear/retain conventions, and second-generation output stability. 384 new recorded grouped assertions, 384 repeat assertions not recounted. 96 successful child process invocations across two rounds. Prior 77 leaf paths / 513371415 assertions remain historical; provisional new aggregate 78 paths / 513371799 recorded assertions if admitted, not unique machine states or a combined execution.

PASS for this test-local serialization and process restoration contract. Crash durability, production format, complete device restart, actual retention and physical qualification remain unestablished. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No model, firmware, calibration, XDF, CI or hardware changes.
