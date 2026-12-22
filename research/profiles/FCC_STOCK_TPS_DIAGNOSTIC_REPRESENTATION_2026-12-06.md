# FCC stock — TPS diagnostic representation reconciliation
2026-12-06. Documentary comparison only. Initial common register 387 researchDeltas, blob 5c5c7330b1cc257721262b92b799242722b15522. Reuse HC11-137 for VBAT, TCC-18/19 for TPS learning/initialization, F02 sensor representation, shared sensor unit assignment and existing bench ratio evidence. Targeted searches not exhaustive.

## New selected source comparison
Read four current default-branch FCC diagnostic source files. The historical pin b34c1ffef222a4c03d57dbb6d8c89addc11988f4 returned a 404 in this fetch attempt; use the actual fetched blob identities below instead.
| Family | Path | Git blob | Selected TPS diagnostic data transfer |
|---|---|---|---|
| B4CC | src/code/06_iso_diagnostics.asm | 0cc5d94ec884791e9719bc34a73ece97597a0fb8 | direct |
| B559 | src_b559/code/06_iso_diagnostics.asm | d2ec769499a40e32b0df0e134e3c0bfaeb116627 | direct |
| B4C2 | src_b4c2/code/06_iso_diagnostics.asm | 67fd51a0716fbd68cd14ab8e11aa26581c7fd6c8 | direct |
| B4F3 | src_b4f3/code/06_iso_diagnostics.asm | 750426417a601061f270f366f72e3a2537c06b2e | direct |

All four selected named routine entries agree on direct transfer of LastTpsVolts to the diagnostic data byte. This extends prior indexed presence observations to selected direct source comparisons only; it is not full protocol, producer, or runtime equivalence.

## Interpretation
The conventional service 01 PID 11 display is 100*A/255 percent (see https://obd-data.com/pids/throttle-position/ and https://docs.emtronaustralia.com.au/displays/functions/obd2/index.html). Nominal display step 100/255 percentage points. This representation is distinct from relative opening calibrated between actual mechanical endpoints, learned closed position, and physical angle. Do not assign voltage units or assume 5 V physical ADC reference from this display convention. Bench TPS percent requires a separate measured characteristic; do not equate that percent with PID 11 by unit label alone. SBEC3/ReCore equivalent diagnostic producer not established in this scoped search. HC11-137 already covers nominal VBAT conventions; absolute FCC measurement transfer remains open and is not recounted.

## Disposition
Four selected source observations, no disagreement. No new firmware/model/native executions, no physical test. F02/S01 OPEN. No firmware, calibration, XDF, CI, models or equipment changed.
