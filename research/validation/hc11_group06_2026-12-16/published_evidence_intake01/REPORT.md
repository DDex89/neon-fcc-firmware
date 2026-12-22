# HC11-G06-PUBLISHED-EVIDENCE-INTAKE01 — dependency handoff VERIFIED; directory verifier PASS

2026-12-16. Group06 baseline dadd8090d3203ce5c875c0d354ff42e5ed81255b, tree 7ab594e31b541a1034c5c694e7bd57cc62883632. Group02 read-only 19ac511bac351b1a22a5313d85345db03f9ccf5c, tree 4ca4a20a9a8ae25cb7eb6ecb185a569fbb226e6d.

## Dependency handoff
Read Group02 FCC_STOCK_F04_PINNED_DYNAMIC_ADC_DEPENDENCY_INTAKE_20261216.md (blob 2a6c057a12a7d4e375495ff3a10222349e1bb0c1). Independently compared the Group06 dependency-closure.json (blob 3d06c1861945baa10df6e0d59725ae7d0cffd552) against both complete, nontruncated current Git trees. All 21/21 declared paths now have identical pinned blobs in both branches, no missing or conflicting path. The four paths previously absent are now present with the exact approved blob identities. Static source handoff COMPLETE at this bounded scope. No stock runner closure or actual stock execution is established. Group02 owns the next functional acceptance decision. No change to its branch by Group06.

## Read-only extracted evidence verification
Group02 documented its inability to finish the per-member SHA-256 readback within the connector budget. To make published extracted evidence independently checkable without the original ZIP, added tools/verify_hc11_published_evidence.py. It requires an externally trusted canonical member identity SHA-256; reads ordinary bounded files, rejects symlinks/reparse points and unsafe names, then reuses the existing archive consistency verifier on an isolated temporary ZIP. The temporary ZIP is removed, and its digest is never reported as an original archive identity. This is for stable local copies of the evidence directory, not concurrent hostile filesystem mutation. No network or emulator execution.

Helper Git blob 8e7960e4b16f01ad9237fbd5b1b0928c0ce62b9b, SHA-256 5305b63640492aa0b2194f2231ee8b2c9ed924355b64159883f083d3535a5397. Test tools/test_hc11_published_evidence.py blob dac6f2333993a4a28e86a24eb877d4df11d5849b, SHA-256 0528ad08d33cd2243822a313a323dd6a759267806856868a446ca7d5cad8118f.

Actual local Linux execution: Python compilation PASS; reopened all three mounted original archives with their established external archive SHA-256 pins; verified extracted member trees for 3/3 archives (87 members), rejected all 8 negative controls (wrong or invalid external pin, changed/missing/extra member, directory and file symlinks, changed payload with recalculated member pin but inconsistent internal checksum). Repeated test output byte-identical; portable test invocation also matched. Result JSON blob 10c7bd94c877884d860c5fe7f49f44e1bfbc11b0, SHA-256 2c5ecdf98a9c0aa7f533a7b9b69a84e40ad13ff4f2b18c17c825156ce4813e4b. Windows-specific reparse handling not independently exercised; symlink controls executed on Linux. No new emulator predicates or runtime coverage. Previous archive verifier also rerun, results identical to its published output.

Published regression member pin (60 files): 6389c5a92353948f2818291f36c8c93c8a7ee2195262ff3ddfa37966bcb4227d. Example from repository root:
```sh
python tools/verify_hc11_published_evidence.py validation/hc11_group06_2026-12-15/adc_changed_source_regression_native01/owner_evidence --member-sha256 6389c5a92353948f2818291f36c8c93c8a7ee2195262ff3ddfa37966bcb4227d
```
Requires a byte-preserving local copy (no newline conversion). This cycle tested trees extracted from actual owner ZIPs, not a new local checkout of GitHub. Prior publication already verified matching Git tree digest. Trust the external digest only from a verified reference, not the directory under test.

## Disposition
Direct Git access again failed DNS (actual exit 128); GitHub API works. Original regression ZIP remains unpublished as a binary container; all 60 exact extracted members remain published. Group06 ADC synthetic interface, broad regression and bounded static dependency handoff are complete. No new stock/physical qualification, model changes, firmware edits, main/CI/registry/other-group changes. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. HC11-100 stop rule remains applicable: reopen optional modes only on a concrete documented requirement or new reference. Do not duplicate completed tests or claim further functional progress from evidence tooling.
