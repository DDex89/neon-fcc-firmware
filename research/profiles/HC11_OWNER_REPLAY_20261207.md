# HC11-OWNER-REPLAY-20261207

Fresh owner archive HC11_REPLAY_20261207_001638.zip, timestamp 2026-12-07T00:16:38.8216334+02:00. Archive SHA-256 e3dc93fa258634096c98a1fbc10ced390a9b77314fd13c8cf26cbe5f21fd8774; all seven members readable, CRC PASS. Sanitized summary; source archive retained in conversation, not uploaded here. Historical authority: [HC11-121](HC11_OWNER_RUN_EVIDENCE_121.json), blob 101446f034b67026deb82f60adc28584d4f9afad; [HC11-127/151](HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md).

Windows, Node v24.22.1, Git 2.55.0.windows.5, reported HEAD e3f7363d23ede68944696ab1720bb1cfacf99cd3. One unrelated untracked file reported; no tracked modifications shown. Same reported OS/runtime as prior owner execution, not established independent second-host replay.

| Runner | Assertions per round | Two rounds | Exit | stderr bytes | Seconds |
|---|---:|---:|---:|---:|---:|
| HC11-115 | 3720412 | 7440824 | 0 | 0 | 2.0309386 |
| HC11-118 | 1902700 | 3805400 | 0 | 0 | 2.032548 |
| HC11-120 | 192 | 384 | 0 | 0 | 1.0308253 |
| Total | 5623304 | 11246608 | | 0 | 5.0943119 |

Five paired child result objects match between rounds and historical HC11-121 data. Ten child exits zero; ten empty stderr reports. 29 declared input hash records (15 unique names) match historical canonical/raw identities and CRLF normalization. Outer stdout SHA-256 independently recomputed and matched REPORT.txt:
- HC11-115 e449a0869dae301dcdad8db0bd381158ed1c36b60cb5f2971d1c5952b78e784e
- HC11-118 902aca12bb4b0613ac74c553ad57ea14ca9b868d1f04a71365f8a38abfb2c26a
- HC11-120 eb42602869fdcce1f65caa4d673288fb06d0d7420d5591ac411b6ed6a469c4ec

Mixed UTF-8/UTF-16LE REPORT.txt encoding is a logging-format issue. Original child stdout bytes and source/runner files absent, so reported child digests and source identities are compared, not independently recomputed from those bytes.

Owner replay PASS; 11246608 repeated assertions, zero new functional assertions. Historical 77 leaf paths / 513371415 assertions unchanged. Independent second-host replay OPEN; G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No executable components, firmware, calibration, XDF, CI or hardware changes.
