# HC11-100 — software readiness decision and remaining acceptance gates

2026-12-05. Documentary decision at immutable preflight da647765c522858a4264fb4dade2acdc7a6c098b. No new runtime test, firmware execution, physical activity or deployment authorization.

## Qualified baseline

Current core blob ab66b128d0b6ef3e836623676fa70b05c731e812. Reconciled [HC11-96 inventory](HC11_PERIPHERAL_RECONCILIATION_96.json) (8c1f2187ad8d55699164913439e72e72b37b64c9), [HC11-98](HC11_NOMINAL_TIMER_SCI_ISOLATION_98.md) (718b66ca60f8821d6257a945f0ea4a43ca62d108), [HC11-99](HC11_NOMINAL_CPU_TIMER_SCI_99.md) (093aeb3b753469bfea2ea9b20b98cddd008bdd15). Reconstructed 64 distinct leaf test paths, 507734765 recorded assertion executions; no duplicate paths, common core identity. These counts derive from existing reports, not a new combined invocation, independent reproduction or unique-state metric. HC11-97 identity audit applies to its earlier snapshot; this pass does not repeat that 95-file audit.

Decision: existing evidence supports use of the generic emulator as an offline research baseline within its documented ordinary instruction and nominal peripheral contracts. It does not establish full HC11 silicon conformance, complete stock ECU compatibility, or readiness for physical connection or deployment.

| Gate | Status | Basis and acceptance boundary |
|---|---|---|
| G1 Normal ISA and aggregate instruction timing | PASS scoped | 307 ordinary encodings; HC11-85/89 and CORE-QUALIFICATION-13. Do not extrapolate to special TEST or physical bus slots. |
| G2 Modeled reset, wait, and CPU boundary behavior | PASS scoped | CORE-QUALIFICATION-13/14. Actual reset delivery and electrical behavior not established. |
| G3 Nominal SCI character, clock and register composition | PASS scoped | HC11-92–95; existing nominal model subset only. |
| G4 Nominal CPU/timer/SCI composition | PASS scoped | HC11-98/99, default timer divider and selected options; no active interrupt service or general device integration claim. |
| G5 Reproducible historical nominal integration | PASS recorded | COMPATIBILITY-52 separate pinned current-core launcher. Keep older historical manifests unchanged. |
| G6 Persistent-state and restart behavior | PARTIAL | STORAGE-EVIDENCE-58, HOST-SNAPSHOT-59 and reset fixture evidence; no physical persistence or full-system equivalence. |
| G7 Other architectural/peripheral capabilities | OPEN / requirement-driven | SCI-SCOPE-53: optional modes deferred pending a documented requirement; physical timing and remaining integration not qualified. |
| G8 Stock S01/F04 | OPEN | Live STOCK_S01_WORKLIST is authoritative; synthetic emulator evidence is reusable but not sufficient for stock closure. |
| G9 Physical bench / reference HIL | DEFERRED | Rev A readiness P1–P8 retained; P2 partial, others open. No new physical PASS. |

## Separate historical evidence blocker

Owner-supplied report RAM-OWNERSHIP-43_archive_inventory_final(1).md dated 2026-12-05 records 13754 unique Git objects including 7040 blobs, no blob of the required 60928-byte size, six verified pack/index pairs and zero read errors in the examined archives. The report does not establish absence outside the inspected material. Prior accounting remains 20 individually classified, 10 group-only, 12 unclassified. No new primary rows recovered. RAM-OWNERSHIP-49 remains BLOCKED_PRIMARY_EVIDENCE; move to parked evidence-dependent backlog, reopen only if genuinely new primary evidence becomes available. Do not repeat searches of the same archive set or replay nominal CPU suites for that historical recovery. No new ownership classification or resource admission. This blocker is separate from the ordinary generic emulator baseline.

## Residual priorities and stop rule

1. Use the scoped baseline for offline research; retain exact versions, raw evidence and limitations. No blanket full-system readiness label.
2. For independent remaining software requirements, identify a concrete unsupported ordinary functional contract or a reproducible discrepancy first. Add only a directed synthetic test for that delta; do not inflate nominal matrices or duplicate parallel work.
3. Preserve optional modes and physical-dependent behavior in a separate backlog until a requirement or independent reference is available. Keep full device integration open.
4. Keep the S01 stock worklist and physical qualification statuses unchanged. Hardware work resumes only under the separately authorized lab qualification plan and existing P1–P8 acceptance criteria.

No new test executions or model/firmware/calibration/XDF/CI/hardware changes. This report closes only the readiness-documentation milestone, not S01 or full emulator qualification.
