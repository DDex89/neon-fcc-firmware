# HC11-WSL-REPLAY-20261207 — Windows to Linux runtime reproduction

Owner archive HC11_LINUX_REPLAY_20261207_002943.zip, 2026-12-07T00:29:43.8176579+02:00. SHA-256 936d82dbf5bfa5a6b6ed63687281de468a89bc0890bba752577920d8d9db9600. Seven ZIP members readable, CRC PASS. Raw archive retained in conversation, not published. Prior [owner replay](HC11_OWNER_REPLAY_20261207.md) and [HC11-127/151](HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md) are the comparison references.

Reported HEAD e3f7363d23ede68944696ab1720bb1cfacf99cd3; Linux WSL2 kernel 6.18.58.1-microsoft-standard-WSL2 x86_64, Node v22.22.1, all three runner JSON platform fields linux. Prior Windows Node v24.22.1. 

| Runner | Two-round assertions | Exit | stderr bytes | Seconds |
|---|---:|---:|---:|---:|
| HC11-115 | 7440824 | 0 | 0 | 6.0703622 |
| HC11-118 | 3805400 | 0 | 0 | 3.0394158 |
| HC11-120 | 384 | 0 | 0 | 1.0362242 |
| Total | 11246608 | | 0 | 10.1460022 |

All five paired child outcomes match HC11-121/127 reference digests and counters, ten child exits zero and reported stderr sizes zero. Outer stdout hashes independently recomputed from archive and matched REPORT.txt:
- HC11-115 88e7f79ed4effd627ce5f5902181fe4f2c540c6571b3352f232ea34663f23c3c
- HC11-118 9f9733891b4be70fb3de90b60727edadcd853ad24e513009d8726002a80df058
- HC11-120 6206772a8c45593dbe8c07f552c48ee39929109cb30cfeb7c4aa2ca06d604ba5

29 input hash records are reported by runners. Original child stdout and source bytes absent; no independent recomputation of these identities. REPORT.txt still mixes UTF-8 and UTF-16LE; decoded report fields were readable. Cross-platform runtime reproduction PASS for these three pinned suites; WSL on owner's machine does not establish physically independent host or silicon accuracy. 11246608 repeated assertions, zero new functional assertions; historical 77 leaf paths / 513371415 recorded assertions unchanged. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No firmware, model, calibration, XDF, CI or hardware changes.
