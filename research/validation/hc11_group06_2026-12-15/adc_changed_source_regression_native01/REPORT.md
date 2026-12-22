# HC11-G06-ADC-CHANGED-SOURCE-REGRESSION-NATIVE01 — SCOPED OWNER NATIVE PASS

2026-12-15. Intake of owner archive 06_HC11_NATIVE_ADC_REGRESSION_20261215_074657_049386.zip. Group06 preflight 253dce7d475c63898e0286bd897ae019aab6d561; executed source revision 487c6bf1aeed79cc43b95ad738164d92866ef5d8. Scope: nine previously qualified offline synthetic default-model suites after the three optional ADC source changes. No new execution by the reviewing assistant.

## Independent evidence audit

Actual uploaded ZIP read locally, 49027 bytes, SHA-256 dbc1fe68c0066662f515ee48760be8629305f510e377409bbf3d2490a1752e21, Git blob digest 2583b9703cf7e340055d4246a3afa7e666e6c668. 60 distinct members, all CRC checks pass; all 59 listed SHA-256 values independently recomputed and match, with exact member coverage except SHA256SUMS itself. Original ZIP is not uploaded in this commit; digest is a local identity, not an assertion that the binary exists in GitHub. Preserve the owner original.

Archive regression-plan.json independently recomputed Git blob a4f6ad65d5f78f0bba282780dc6c8e9b78f45522 equals the repository plan. All 37 archive path/blob declarations match the plan and the nontruncated repository tree at the executed revision. All nine expected output blob identities exist at the same revision. The archive contains 37 source SHA-256 declarations and 37 syntax-log paths but not source payloads; source SHA-256 declarations were not independently rehashed against all 37 source files in this intake. Archive source-sha256.txt SHA-256 1a5efb64957fb90a1fd4a2a57aa77b5837638b7919073a4bf8ef3f190a456a5c.

## Owner execution result

Windows AMD64 / Node v24.22.1 / Python 3.14.3. Parsed top-level result.json and nine per-suite result.json objects; exact consistency. All 18 recorded exits zero; all 18 actual archived stderr streams empty. Independently compared A/B/expected stdout bytes and recomputed each expected Git blob and output SHA-256; 9/9 exact matches against pinned historical reference identities. All nine saved assertion-count category sums independently reconcile to reported total.

| Suite | Predicates per pass | Expected and actual stdout Git blob |
|---|---:|---|
| CPU | 62336 | 51024260d01436165742eb76a337b0f5090ae970 |
| Epoch | 215616 | 1df0c2fadb79f1a3156ba69d6996fd7d235e1ac6 |
| Input | 11864 | bbfed0f6aad7bfa3edf52f435854f05a5b538752 |
| OPTION | 91872 | c9ac30b91ef60c581cf849d2b53362f88c4eec20 |
| Unified | 25892 | 67d4109dfcc76ca5c35bb45eba83a769b70c6852 |
| COP running | 5507551 | f03e9943592ea2dc1108b6d313d2516b9aede5f6 |
| COP absent | 35137 | 0bc807c7a1357883e8fa58655a208b31448522f1 |
| COP tie0 | 295144 | 048be99e6ee35f9306773df32cd1a41ab1dc16c1 |
| COP tie123 | 1943902 | a3871198cbca3656dd562d02659fcffb5ffd361e |
| Total | 8189314 | 9/9 exact |

16378628 reported predicates across the two repeated passes. Sum of explicit instruction counters 2776485 per pass. These are repeated historical suites and reported counts, not new unique coverage. No regression detected within the nine admitted suites; no proof of complete model correctness.

## Coordination disposition

Group02 read-only pin 43baa2bc4775105a947dc49662ea4ce37e64c301, report FCC_STOCK_F04_ADC_REGRESSION_SOURCE_CLOSURE_20261215.md (blob 1b9384615c27d198f1a53b63d9a8e32f8af6af30) independently reconciled 144 historical source entries, 37 paths and nine reference objects before receiving this execution result. Its pending nine-suite native evidence prerequisite is now satisfied at the declared synthetic scope. Group01 can record this once without new unique execution credit. Group02's separate stock acceptance remains OPEN. Group06 optional synthetic qualification and nine-suite default regression are complete at their pinned scopes. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No changes to models, firmware, diagnostics, shared core, other groups, main, CI or registry. No new physical qualification or stock ROM execution.
