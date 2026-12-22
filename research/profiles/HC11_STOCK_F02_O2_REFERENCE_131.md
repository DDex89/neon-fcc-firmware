# HC11-131 — family O2 diagnostic representation reference

2026-12-06. Follow-up to HC11-130. Register preflight 361 researchDeltas. No firmware or device execution.

## Sources and reuse
FCC docs/en/code_bases.md (blob 5d103594dd486fde5081fb1504edff550624a670) documents raw ADC representation for B4C2 and scaled diagnostic representation for B559/B4F3/B4CC. Existing FCC-C4/5007033/O2-RETENTION-ISO-01 report (profiles/FCC_C4_O2_RETENTION_ISO.md, blob 9c429bd18fb4579ad29af354ca9f351eacfcb85e) records 131072 selected actual handler cases, with rounded scale and saturation reference. Existing enhanced evidence is not stock qualification for all families; no repeat credited.

## New mathematical consistency check
Standalone JavaScript arithmetic in session, no imported emulator, ROM, or device. Compared two equivalent rounded/clamped expressions derived from the documented coefficient for each of 256 unsigned input codes; all 256 match. This is not an independent target oracle.

Raw versus scaled representations differ for 254/256 codes (equal at 0 and 255). Both monotonic. Scaled reference saturates at input 65 and remains saturated for 191 codes. Interpreting the diagnostic byte in 5 mV units, maximum representation difference is 950 mV at input 65; maximum unsaturated rounding deviation relative to the continuous coefficient is 2.44140625 mV. These are representation-level quantities, not physical accuracy, sensor voltage or actual control-loop behavior.

## Disposition
Mathematical consistency PASS, 256 new arithmetic comparisons recorded separately. Native stock comparison across all four families and independently measured analog transfer OPEN. Do not infer internal oxygen feedback behavior from diagnostic formatting. F02 OPEN, G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. Existing HC11 model total 77 leaf paths / 513371415 historical assertions unchanged. No core, model, firmware, calibration, CI or hardware changes.
