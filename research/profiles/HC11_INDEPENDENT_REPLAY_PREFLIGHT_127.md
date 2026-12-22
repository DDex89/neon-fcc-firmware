# HC11-127 — independent replay preflight and recorded-output verification

2026-12-06. Follows HC11-126. Read current HC11-115/118/120 reports and HC11-121 owner evidence JSON; register preflight 348 researchDeltas, no HC11-127.

## Remote input identity and recorded evidence

Compared current default-branch GitHub blob identities against the HC11-121 canonical pins. All 15 distinct input paths and all three replay runners matched (18/18 unique paths; 29 input pin occurrences across the three manifests). Seven common dependencies are shared, not independent coverage. No fresh local working-tree byte verification is implied.

All five paired recorded result objects match across their two owner rounds; ten recorded child exits zero and stderr lengths zero. Independent summation: 3720412 + 1902700 + 192 = 5623304 assertions per round, 11246608 across the two historical rounds. No new functional coverage.

## Independent Linux metadata verification

Native Node v22.16.0 on Linux x86_64 executed a SHA-256 calculation over compact JSON with the recorded field order and a terminal LF. Reconstructed output digest compared against HC11-121:

| Suite | Result | SHA-256 |
|---|---|---|
| HC11-110 | MATCH | a01ba6fc53e18b6e659e210c101ace63da5e9ce727125e117564ec920c56d470 |
| HC11-112 | MATCH | a8313e2908096e30d346f7596d0bfdb3118b5d14c693314a5459e5834e5ed0d8 |
| HC11-113 | MATCH | c7f8d87b8aea2b3f2be95b06192fcc0a83e89f139e73c58fa55c98c8fdd70b0e |
| HC11-116 | MATCH | cb01ac1448369d428b9fc824181e081b785c27ecd76a979f5b6b16e790d5b0e7 |
| HC11-119 | MATCH | 6b7324e9e9ceec7ec3afcaeb85bb90de5fe908994e49399784ad5e0abede2605 |

This verifies consistency of the recorded counter payload and digest representation, not regenerated emulator outputs or authenticity of the original execution.

## Blocker and disposition

No project checkout found in mounted data. Local GitHub IPv4 DNS lookup returned no addresses; repository connector access works separately. Native independent model execution not performed. The existing runners remain unchanged and may be reused in an authorized second checkout when available.

Remote pin consistency PASS; reconstructed output digest consistency PASS; independent second-host model replay OPEN/BLOCKED by checkout availability. Existing historical 77 leaf paths / 513371415 assertions unchanged. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No changes to core, model, firmware, calibration, CI or hardware.


## HC11-151 — historical revision package availability

2026-12-06. Central MD 13a625e870e6301ad48dffccb7829e1ce94d6742; JSON 6ea712437a6adfb91357cbf12d70a9d1751e671f (461 researchDeltas); worklist 16736a780057ebf78f438e11448534289cb4ae98. FCC/SBEC3/ReCore reference blobs 742d2b3461cbb58d2ad0be1548507bab9fab06c4 / a6125134755a12aee6c0dc48aeaf8add2e544b38 / 635623402ccf3ed740cc4a9a176ba9a64cd89ced. Owner evidence JSON blob 101446f034b67026deb82f60adc28584d4f9afad remains the manifest authority.

New read-only comparison of declared manifest paths and Git blob identities against the full, untruncated remote trees at their three original replay revisions (not a repeat of HC11-127 current-branch comparison):

| Replay | Original revision | Matched path/blob occurrences | Declared file bytes |
|---|---|---:|---:|
| HC11-115 | 6200fa9e072f9524e589276f9c0922c2390e941e | 11/11 | 70813 |
| HC11-118 | 75a9adb167f685ec4d45a142df460688580ce8bd | 9/9 | 64369 |
| HC11-120 | e3f7363d23ede68944696ab1720bb1cfacf99cd3 | 12/12 | 68195 |
| Total | Three revisions | 32/32 | 203377 |

Zero missing paths, zero differing blob identities. Totals include shared dependencies, not independent files: 29 input occurrences and three runner occurrences, 18 unique paths as established by HC11-127. The byte total is the sum of remote tree size metadata, not a downloaded archive. This is a new historical-revision provenance check, not independent recomputation of blob hashes, transitive dependency closure, local checkout or functional replay. Local DNS/checkout status was not retested. No execution, source recovery, package construction, new runtime coverage or count increment. Declared manifest availability PASS; independent local replay OPEN, G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No firmware, emulator, calibration, XDF, CI or hardware changes. Reference-only extension of HC11-127.


## HC11-151 follow-up — combined nominal source-content preflight — 2026-12-07

Common readback revision 9efa96cc831abdc801e3241995a40d253ae90bcb. Recovered source text of all 18 unique historical replay paths and three additional nominal SPI integration paths via GitHub connector. Independently recomputed Git blob SHA-1 over ASCII source bytes and standard Git blob header using isolated connector JavaScript (SHA-1 abc known-answer control PASS). All 21/21 calculated values equal pinned and reported remote identities; 97214 total source bytes. No source edits. Static relative import scan of all 21 files: all discovered relative imports are within the selected set; this is not a general dynamic dependency audit.

| Scope | Unique files | Content SHA-1 matches |
|---|---:|---:|
| Common CPU/Timer/ADC/SCI model dependencies | 7 | 7/7 |
| Historical tests and host lifecycle dependencies | 8 | 8/8 |
| HC11-115/118/120 replay runners | 3 | 3/3 |
| Nominal shared-clock SPI test and two additional SPI dependencies | 3 | 3/3 |
| Total | 21 | 21/21 |

New integration pins: test_hc11_nominal_cpu_adc_sci_spi_20261207.mjs c3b996e4ef319c878ebdf5b945914f806d81eb0c; generic_spi_controller.mjs b040e9329e52f7a011d71ecfdec49902e57c0493; generic_spi_clock_bridge.mjs 68c50af2d75ce75e8102614b0fde180dd163bee1. Native Linux SHA-256 of reconstructed previously owner-reported integration counter JSON plus LF: 2f9759a12eb6aa0b6f756dbcdaadd0419cb3d2e19b497787cade51c5e113a366. This is an expected output digest, not a new execution digest.

Historical nominal replay 5623304 assertions per round, nominal shared-clock integration 1060608 per round, combined expected 6683912 per round / 13367824 for two rounds. New runtime assertions: 0. Existing runner results and owner WSL integration evidence retained; no additive coverage. Current container Node v22.16.0, Git 2.47.3 available; GitHub IPv4 lookup returned no addresses and mounted data has no checkout. Connector content verification does not establish a native local checkout or actual integrated replay. Independent integrated execution remains OPEN/BLOCKED by availability of native source checkout in this session. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Reference-only follow-up to HC11-151, no new researchDelta, no core, model, firmware, calibration, XDF, CI or hardware changes.


## Independent native combined nominal replay — 2026-12-07

Owner supplied HC11_G7_NOMINAL_9efa96c.zip, 43215 bytes, SHA-256 5e01dc7c31379e4c4c70a9b363b591d478aedeee17b1620e119637edd90263da. ZIP CRC check PASS; embedded commit 9efa96cc831abdc801e3241995a40d253ae90bcb. Exactly 21 source files (97214 bytes) and one directory entry. Extracted only the declared files into an isolated temporary directory. Independent Git blob SHA-1 21/21 before and after execution, node --check 21/21. Native Linux x86_64 Node v22.16.0, Git 2.47.3. Existing pinned replay runners HC11-115/118/120 executed unchanged, followed by two direct runs of the existing nominal shared-clock SPI test. All three runner processes and twelve underlying test invocations exited zero, zero stderr bytes. All five historical output digests match the prior owner evidence; SPI output digest matches the previously reconstructed expected digest.

| Suite | Checks per round | stdout SHA-256 (both rounds) |
|---|---:|---|
| HC11-110 | 3584676 | a01ba6fc53e18b6e659e210c101ace63da5e9ce727125e117564ec920c56d470 |
| HC11-112 | 96616 | a8313e2908096e30d346f7596d0bfdb3118b5d14c693314a5459e5834e5ed0d8 |
| HC11-113 | 39120 | c7f8d87b8aea2b3f2be95b06192fcc0a83e89f139e73c58fa55c98c8fdd70b0e |
| HC11-116 | 1902700 | cb01ac1448369d428b9fc824181e081b785c27ecd76a979f5b6b16e790d5b0e7 |
| HC11-119 | 192 | 6b7324e9e9ceec7ec3afcaeb85bb90de5fe908994e49399784ad5e0abede2605 |
| Nominal shared-clock SPI | 1060608 | 2f9759a12eb6aa0b6f756dbcdaadd0419cb3d2e19b497787cade51c5e113a366 |

SPI direct stdout per round: {"cases":256,"instructions":207360,"conversions":256,"spiFrames":512,"checks":1060608}. Total 6683912 checks per round, 13367824 repeated checks, zero new functional assertions. Independent native combined nominal replay PASS/CLOSED within scope. The previously missing native source package blocker is resolved for this selected set. This is not a full-device, silicon-specific register/reset, exhaustive firmware or physical qualification. G6/G7 remain PARTIAL, G8 OPEN, G9 DEFERRED. No new researchDelta and no existing model, core, firmware, calibration, XDF, CI or hardware changes.
