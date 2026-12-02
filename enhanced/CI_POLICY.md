# Verification and CI usage policy

Standing user instruction (2026-12-02), applies to future project work:

- Minimize CI usage. Prefer local builds, static analysis and local executable tests whenever they provide the needed evidence.
- Do not launch CI for small documentation edits, isolated checks, routine small commits or changes that have already been adequately verified locally.
- Accumulate related changes, verify them locally and run one consolidated CI regression when independent CI verification is necessary.
- Run a targeted CI job only when it is justified by material code/build changes, a platform-specific requirement, a release gate or a verification environment unavailable locally. Do not automatically repeat CI on every commit.
- Keep test results, coverage limits and reasons for a CI run in the audit record. Do not label a locally executed model as a CI pass or as hardware verification.
- Use [skip ci] for audit-only commits where supported. This policy does not waive any mandatory release checks.

No change to firmware, calibration, CI workflow or existing release gates is authorized merely by this policy.
