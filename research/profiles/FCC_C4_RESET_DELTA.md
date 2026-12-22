# FCC C4 reset/trap exact-byte delta — 2026-12-04

Research ID FCC-C4/5007033/RESET-DELTA-01. Reuse existing [stock reset source audit](https://github.com/DDex89/neon-fcc-firmware/blob/main/docs/en/reset-retention-audit.md), [Enhanced-255 warm boot](FCC_WARMBOOT_VERIFICATION.md), [shutdown](FCC_SHUTDOWN_VERIFICATION.md), and [C4 BARO helper evidence](https://github.com/DDex89/neon-fcc-firmware/blob/main/enhanced/engine-test/rev-c4-experiment/fault-baro-audit.md). Do not repeat those suites or transfer their image-specific timing.

## Method

[probe_fcc_c4_reset_delta.mjs](../tools/probe_fcc_c4_reset_delta.mjs), commit 7edb8b362fb8e3c180dc995f367699c6a3151574, imports existing verify_fcc_binary_isr.mjs CPU, reuses unchanged synthetic ADC fixture from warmboot verifier (copied locally since that function is not exported and the existing CLI has top-level effects). No parallel CPU/timer simulator. JS cores executed in session on fetched 60928-byte C3 and exact old-byte-checked C4 stack/DTC overlays, checksum corrected to 33 hex. Candidate adds table-only sentinel and ISO Y reload using their recorded bytes. CLI requires C4+DTC input SHA256 538d6acc6be1dced001b4135959af50280288baedf2d5ec5ed24c4aaa64f4df8 and computes candidate SHA. Full image hash and standalone CLI/Python builder not independently run in this session. No output BIN, CI or hardware. Initial 108-case candidate smoke run expanded to 132 cases per image.

11 vector addresses FFD6/FFD8/FFE6/FFF0/FFF2/FFF4/FFF6/FFF8/FFFA/FFFC/FFFE. Three RAM marker states: correct additive sum, AAA5, FFFF. Two prior cause bytes 00/55, MAP raw ADC80/196. Retained seed 13 adaptive bytes 70..7C, MINTHR35, knock4567, marker at120=31, BARO190. Ordinary interrupt trap entries use synthetic already-stacked PC=1234 plus adjacent56 at SP+10; COP/clock/normal reset entries use SP04FF and no fabricated interrupt frame. Entry is software vector target, not an electrical reset/IRQ acceptance model. Instruction-count ADC latency4, synthetic TCNT one increment/instruction, no scheduled IRQ, strict FDIV (no override), stop on first MainProgramLoop 9280. No actual peripheral timing claims.

| Result | C4+DTC | +sentinel+Y reload |
|---|---:|---:|
| Cases |132|132|
| Reached 9280 |132|132|
| Warm |44|44|
| BARO trusted |4|4|
| Cases with oracle mismatch (branch, SP/I, cause, recorded word, BARO, adaptive cells) |0|0|
| Instructions to first main (synthetic) |12292..13828|12291..13828|

Normal RESET uses checksum, Trap uses marker AAA5; valid sum alone does not select warm Trap. Warm Trap preserves OR of prior cause and new bit; cold Trap publishes current cause only; cold normal reset clears cause/diagnostic word. Ordinary synthetic frame PC1234 records 3456, as predicted by source audit (LDD 08,X reads PCL and byte beyond frame); reset-type entries in this fixture record zero, not a meaningful PC. All boot paths SP04FF I=0. Warm adaptive bytes retained, cold zero. Valid cold/no-trap MAP80 yields BARO202/valid1, MAP196 (too high converted pressure) rejects; warm/trap always fallback211/valid0. Physical atmospheric equilibrium not established; old C4 BARO suite already covers full ADC range, not repeated here. Main-loop fuel behavior after boot not executed.

## New delta: actual reset initialization executes sentinel defect

All twelve FFF2 IRQ Trap fixtures produce 01FD=C4 on C4+DTC and 00 on sentinel+Y candidate. This is actual selected ROM instruction execution through initialization, not just prior isolated threshold model. Other 120 cases had no change in 01FD or instruction count between images. For valid AAA5 warm IRQ fixtures, candidate first main reached 257 instructions earlier under this particular synthetic timing; do not interpret as E-clock savings or physical timing. Other IRQ marker cases differ by small instruction count due to pacing. This demonstrates a reachable software path with forced vector entry/fixture, not actual external IRQ occurrence. ISO Y reload not executed before first Main in these fixtures; no qualification of that overlay from reset result. No new correction, no optimization.

## Remaining
Exact C4 key-off / rekey / retained round-trip in existing shutdown probe, especially qualified O2 heater/link/ADC path, EEPROM writer domain and reset-time physical power. Strict FDIV and real timer/IRQ/COP replay remain open. No hardware, CI, release or engine qualification.
