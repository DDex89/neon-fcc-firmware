# HC11-G06-NATIVE-EVIDENCE-VERIFIER01 — tooling PASS

2026-12-16. Baseline 90a4dcedfc19eb3e9700b54516e4c66755c81d6e; Group02 e0c409965c746760d21932ef75c93c16979b9499 unchanged since the last read-only comparison. This cycle implements reusable read-only evidence intake rather than duplicating previously qualified emulator matrices. HC11-100 requirement-driven stop rule retained.

## Implementation

tools/verify_hc11_native_evidence.py: local and published Git blob f94c0396579156c754e12d357122a33d54db9207, SHA-256 c890e517d043f1fd8873cfe8d07d547789ac667737371bcb38845c9ed65c106a. Standard Python library only; no network, archive extraction, firmware execution or model execution. Checks unique bounded member inventory, safe names, CRC, exact checksum coverage, source declaration and syntax-log path consistency, result records, process exits, stderr, A/B and reference bytes. For the regression-plan format it also checks the declared reference blob identities and source pin map. Optional externally obtained archive SHA-256 pin. Outputs explicit INTERNAL_CONSISTENCY_PASS or FAIL (CLI exit 0/1).

## Actual execution

Python compilation succeeded. Locally ran the verifier against all three actual mounted owner archives, then ran the reproducible control script twice with the previously published archive SHA-256 pins. The second execution produced byte-identical JSON. Positive: 3/3 archives, 87 members, 84 member hashes, 24 historical process records. Negative: 14/14 rejected; includes changed payload, identical changed A/B, changed A/B/reference with unchanged reference pin, nonempty stderr, nonzero exit, suite record disagreement, source inventory mismatch, plan mismatch, unexpected or uncovered member, traversal name, missing member, duplicate name and wrong external digest. Negative fixtures are temporary copies only. No original archive changed. These are verifier tests, not 24 new Node processes or emulator qualification.

Control script tools/test_hc11_native_evidence.py, Git blob 382369cd76fbf752a76cd39f3930ba1b4671976e, SHA-256 86b67e8dc0f537dafd6ee8d1130f29b5fe06859e4c9ee4c5b5aeb67d9b0129d0. Output results.json exact local blob 4307a431891dfa614798bc902331b9b62a71f981, SHA-256 9ea89a5499ab13ebb0c5d4b5ebb4626c7048d7d6e5ba5059104e4d3d1c7ab384. Reproduce with python tools/test_hc11_native_evidence.py <directory containing three original archives>.

## Boundaries

A self-consistent archive is not proof of independent execution; an externally trusted digest or reference is necessary to establish identity. This verifier does not independently acquire or rehash source payloads or verify actual hardware behavior. It is scoped to the three existing ADC replay archive layouts, not an all-project evidence standard. No new functional scenarios, no change to models, firmware, diagnostics, main, CI, registry or other groups. Direct Git DNS remains unavailable (actual ls-remote exit 128); GitHub API publication works. Original regression ZIP container still not published; extracted evidence remains verified in the preceding publication. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Group01 may consider the read-only verifier as an evidence intake aid; no central policy change made.
