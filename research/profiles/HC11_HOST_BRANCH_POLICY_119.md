# HC11-119 — divergent host restart policies

2026-12-05. Directed generic offline bounded host lifecycle fixture test; no production ECU image, device I/O, physical reset or persistence. Preflight 3351ffd74b127cd28cb86f669935b3a28ff0ae7a. HC11-101/102 and HOST-LIFECYCLE-60 cover equal-policy sibling forks and successive epochs. The new directed contract compares different explicit session, BAUD and initialization seeds on siblings from a common parent; creation order is reversed across cases. Both descendants follow their own storage and clock histories. No model changes or new reset semantics.

[Candidate](../tools/test_hc11_host_branch_policy_119.mjs), commit 388b069968d6e0c3832e068727415f935ff6fde2, blob 8e08c29b8fa50a777d5d10d7c0357a23a0055fb6. Read back at publication; complete remote tree confirms all ten dependencies match HC11-102 baseline.

Planned eight cases, 40 ordinary NOP steps, 32 fixture forks, 192 assertions. Check explicit clear/retain storage, fresh local clocks, explicit initialization values, branch-local absolute time, descendant propagation and parent/sibling isolation. The BAUD alternatives remain explicit host conventions, not actual physical reset causes. No new independent physical retention or full-device restart claim.

Command: `node tools/test_hc11_host_branch_policy_119.mjs`.

PREPARED / EXECUTION_PENDING. Counts are derived from the test source, not runtime output. No native syntax or runtime execution performed in this session. G6/G7 PARTIAL; historical aggregate remains 76 leaf paths / 513371223 recorded assertions. No firmware/core/model/calibration/CI/hardware or RAM-OWNERSHIP changes.

Identifier 119 assigned because concurrent research reserved HC11-118 for rollover replay; the candidate source bytes remain unchanged.

## Owner Windows execution result — 2026-12-05

Owner console log after fast-forward to 75a9adb167f685ec4d45a142df460688580ce8bd and successful HC11-118 replay reports:

```json
{"cases":8,"steps":40,"forks":32,"checks":192}
```

All predicted counts match. The complete remote tree at the pulled revision confirms the candidate and all ten dependencies (11/11). PASS for the directed synthetic host branch-policy contract; local hashes for the additional host-specific inputs, explicit child exit status and independent repeatability of HC11-119 were not supplied. New recorded increment 192 assertions / one leaf path; cumulative 77 paths / 513371415 assertions. HC11-118's 3805400 replayed assertions are not added. G6/G7 PARTIAL; actual reset, physical retention and independent second-host qualification remain open. No executable changes in this evidence update.
