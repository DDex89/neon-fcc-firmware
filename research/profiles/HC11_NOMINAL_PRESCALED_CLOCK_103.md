# HC11-103 — nominal prescaled timer/SCI clock composition

2026-12-05. Directed offline model test under G7. No ECU image, CPU program, external capture events, interrupt delivery, physical device or hardware timing. RAM-OWNERSHIP remains parked.

## Reuse and delta
Preflight 8d629739035534a7f3caf5dfb955ec7d1febc8eb: 259 research records; HC11-100/102 and SCI-SCOPE-53 reviewed. HC11-99 covered ordinary CPU/timer/SCI composition with the default divide-by-one timer. HC11-103 exercises the existing nominal timer divider selections 1, 4, 8, 16 with three representative supported BAUD values and three time partition sizes. This is a narrow ordinary clock-composition contract, not a new qualification of optional SCI modes or real peripheral timing.

## Native evidence
[Test](../tools/test_hc11_nominal_prescaled_clock_103.mjs), commit 930b074968d9d9873867fd7d18fdeff1ee60e0ed, blob a8fa66c29095fcad2f4050331db72ed53f823f74. Copied seven dependencies from the existing isolated HC11-98 directory, independently recomputed their Git blob IDs with git hash-object and compared with the publication commit. All seven match. Published test blob matches the executed local file, 8/8 identities.

Node v22.16.0. First draft stopped on the existing SCI transmit precondition because it omitted an ordinary status read. Added the required status read and selected partition sizes 17/37/4096 rather than a per-cycle partition; no model changes. Two final direct native invocations exit zero, elapsed 0.20 s each, identical stdout verified by cmp.
Output: {"cases":36,"frames":36,"checks":420}
SHA-256: 2cade14391e26c686464b9b07c783aaf480fb469e039fe712623ffff8b7d32a5.
Command: node tools/test_hc11_nominal_prescaled_clock_103.mjs.

Four timer divisors, three BAUD settings and three partition sizes. Independent arithmetic for counter, residual phase and wrap count at selected observation boundaries; shared clock; ordinary clean receive and transmit; exact frame history and final partition invariance. One nominal frame pair per case. No CPU instruction, word MMIO, active IRQ or physical behavior qualified. The startup divider-selection fixture is within the existing software model contract, not an independent silicon conformance claim.

## Disposition
PASS for this directed modeled clock-composition invariant. New recorded assertions 420; prior HC11-102 aggregate plus this module is 67 distinct leaf paths and 507740693 recorded assertion executions, not a new combined run or unique-state count. G7 remains open for requirements outside this scope; physical qualification and S01 remain open/deferred as before. No model, core, firmware, calibration, CI or hardware changes. No RAM-OWNERSHIP changes.
