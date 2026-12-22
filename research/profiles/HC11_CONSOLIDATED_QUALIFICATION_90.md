# HC11-90 — consolidated architectural qualification evidence

2026-12-05. Independent native replay from owner-supplied ECU-Test-Bench-main.zip. All three regression manifests reference the same core blob ab66b128d0b6ef3e836623676fa70b05c731e812, also confirmed on current main. Git blob SHA-1 independently recomputed from archive bytes: 26/26 architecture inputs, 12/12 recent inputs, 35/35 historical current inputs. 73 references, 71 distinct paths, no identity conflict or mismatch. Archived phase-08 raw native report matches published blob 2d7acd3c26744e2cdc85fa2e2fc823bccbc9b359, 5099 bytes and SHA-256 f8f7b70924ebd84b3cefa7af325b08822b1b91617960b28ae264855ca8181652.

Extracted only the 26 identified inputs into an isolated temporary directory. Original run_hc11_synthetic_regression.mjs executed unmodified with Node v22.16.0, exit 0, elapsed 14.402 seconds, 22/22 suites, 36651399 cases, 136953543 assertions, zero failures. Result is byte-identical to the archived and published phase-08 native report. No production ROM or hardware interaction.

## Reconciled status

| Domain | Evidence | Scope |
|---|---:|---|
| IRQ and CPU reset boundary | 145923 | PASS for synthetic instruction boundary contract |
| Low power | 48964 | PASS for modeled WAIT/STOP |
| Boundary arbitration | 8388613 | PASS for supplied snapshot of pending groups |
| Boundary service | 98688 | PASS for modeled service |
| Logical bus order | 9212 | PASS, not physical bus timing |
| Frame order | 20483 | PASS on architectural mode |
| Timed helper parity | 6403 | PASS for qualified configurations |

Phase-04 callback order discrepancy was corrected in phase 05 for architectural mode; legacy defaults remain intentionally distinct. Static classification: 307 documented normal-mode encodings, 714 reserved positions including special TEST, 3 prefix positions. Phase-01 inventory dynamically exercised 713 reserved positions (TEST and standalone prefixes excluded); recent fail-fast matrix included 714. Timing API rejection count of 717 includes prefix positions. These are different scopes rather than conflicting coverage.

## Consolidated evidence

| Suite | Leaf modules | Recorded assertions |
|---|---:|---:|
| [Architecture phase 08](HC11_CORE_QUALIFICATION_08.md), replayed here | 22 | 136953543 |
| [Recent ISA and addressing HC11-85/89](HC11_NATIVE_REGRESSION_89.md), prior recorded run | 10 | 340799233 |
| Historical synthetic SCI/host compatibility HC11-87/89, prior recorded run | 20 | 659367 |
| Total | 52 | 478412143 |

52 distinct leaf test paths, not 52 mutually independent semantic matrices. Counts overlap and are aggregate assertion executions, not a deduplicated machine-state count. No additional unique coverage claimed. Prior 30 modules not rerun in this pass. [Machine-readable consolidation](HC11_CONSOLIDATED_QUALIFICATION_90.json).

## Remaining qualification gates
- CPU model is instruction-boundary based; physical per-cycle bus timing, oscillator restart and late arbitration remain outside the verified scope.
- Special TEST and hardware illegal-opcode exception behavior remain unqualified. Existing fixture policy not changed.
- Device-specific reset and peripheral behavior and full production ECU integration remain separate from CPU-only and synthetic SCI/host contracts.
- Physical qualification deferred, as previously authorized. RAM-OWNERSHIP-49 remains paused at 30/42 in the architecture campaign; no ROM ownership claim changed.

No changes to core, production firmware, calibration, CI or hardware. Historic records and fixed manifests retained.
