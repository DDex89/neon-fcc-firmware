# FCC Enhanced 255 kPa — CI build verification

GitHub Actions run [46320221510](https://github.com/DDex89/neon-fcc-firmware/actions/runs/46320221510), tested commit d797e7188274d421ddc543cc05600e8d74d31182; completed 2026-11-29 UTC, success. Source change preceding the test: 77c238a40adc8788e6b5c52f86e095fd49e533fd (HC11 TST extended addressing). Manual-only CI restored at 7be918f48a40d018a340a7ea478ac2fd064d42c4.

## Results
- VASM build: PASS.
- B4CC 5007033 cumulative OBD16 example-255 smoke: PASS.
- Stock reproduction: 17 original images, all exact SHA-256 matches.
- Enhanced builds: 34 successful image-build instances, including MAP16 across all 17 stock part numbers, staged B4CC builds and both cumulative 250/255 kPa fixtures. Every completed build passed ROM-diff checks and corrected checksum verification.
- All builder mathematical self-tests passed on each invocation.
- The cumulative DA0C-DFFF extension reports 1122 bytes used of 1524 (402 bytes remaining by the builder's reported non-FF span). MAP conversion reports 73 of 307 bytes for the extended pressure profile.

## 255 kPa bench images
| Part number | SHA-256 |
|---|---|
| 5007033 Mopar Performance SOHC | 6c7115152f5632fbc9147f5d877df4cf830ed8d2e0b2ad2c763b9100c0ace8f5 |
| 5269718 Chrysler DOHC Racing | 664a22161cc835c8027f6118c062b7119bef15420b503ea0261c0640d302ae4b |

Both images are 60928 bytes. These hashes identify the synthetic example-255 bench builds, not engine-ready calibrations. CI did not upload binaries/listings as artifacts; this report records logs and hashes only. The same filenames are reused for custom profiles, so reproduce each profile separately before retaining output.

## Remaining verification
Assembly and build regression are complete, not instruction-stream execution or hardware validation. Audit register/CCR/stack contracts, timing and all fault/recovery paths; verify RAM allocation, ADC/BARO sensor calibration and diagnostic readings on an isolated bench. No flashing to an engine ECU or real boost operation until those checks and proper calibration are complete. No automatic CI enabled. The archived wide-range diagnostic experiment remains excluded.
