# FCC Stock S01 F04 — phase-controlled TOC1 admission during emission DTC publication

2026-12-05 · FCC-stock/S01/DTC-IRQ-34. Predecessor [DTC-EMISSION-33](FCC_STOCK_S01_DTC_EMISSION.md); previous six continuous profiles and conditional 52976-case C3 ISO matrix not rerun. Stock B4CC 5007033/5269718 restored from connector-pinned Enhanced-255 blobs 992d67d6f33a66fef6a0727c5088f18ee46cb94a / 66d49c86761ae0ad75c61a48c911023e74962fac (60928 bytes each); existing restore procedure. HC11 machine 5deee35867b573713d004d5bf9b0b1e1b2bebb41, timing a30cabead19ac4fc55d1756657acc53db28f42d8, predecessor runner 9aa3706c1af8106a906eb731d98b8eaca4041888. No fresh SHA256.

## Method
Same continuous RESET, 40 candidate 850rpm cycles, synthetic ASD and selected/all injector feedback, no runtime/DTC slot/count/bitmap seed, no serial input. Chronological clearWins, wordBus, gated PA, AN1=190. At mature D58B/D6CB invocation only, override simulated TOC1 register to TCNT+1 at PC5BA4 (first) or PC5BA7 (middle), or TCNT+2 at PC5BA7 (late control). This is a deliberately controlled compare-phase perturbation, not evidence of natural unmodified TOC1 scheduling or physical failure frequency. No direct IRQ flag/vector injection; existing device comparator sets OC1 flag and normal pendingVector arbitration accepts FFE8. Trace until matching RTI; instrument CPU read hook for 010D and 0135..0148. Timer divider4; phase1 except 5269718 all phase0. Initial TFLG1=40, TMSK1=BE except 5269718 all=B6, HPRIO=22, I=0, flag C0 at admission. Earlier conditional FDIV6175 policy retained, once/run with operands57088.

## Results
12 final profiles (one earlier exploratory duplicate excluded), 7680 phase dispatches, 384 correct final-tail phases, 46284 complete matched RTI checks, zero modeled EEPROM writes or run errors. Each ends count1 and exactly one corresponding bit. Both in-window admission boundaries reproduced for all four native matured DTC trajectories, four late controls. All count-store E times match DTC-EMISSION-33.

| ROM | DTC | Count E | First IRQ E | Middle IRQ E | Late IRQ E | ISR E | Extended window E | Late window E |
|---|---|---:|---:|---:|---:|---:|---:|---:|
|5007033|P0201|9816088|9816088|9816092|9816096|710|718|8|
|5007033|P0204|9682772|9682772|9682776|9682780|713|721|8|
|5269718|P0201|9819000|9819000|9819004|9819008|951|959|8|
|5269718|P0204|9689415|9689415|9689419|9689423|712|720|8|

First/middle return PC5BA7/5BA9, count1 and bit0 at admission AND RTI, bitmap published only after resumption. Late PC5BAB has count1 and bit32 already published. Compare events at acceptance E minus1 except 5269718 all (same E). 718..959 E =359..479.5us at assumed 2MHz, vs4us baseline. No inferred physical timing probability.

All target ISRs executed ISO dispatcher1ABA -> 1B77 (selected state table index1), not service03. Observed ISO PCs: 1ABA,1ABD,1AC0,1AC1,1AC2,1AC4,1B77,1B7A,1B7C,1B80,1B85,1B88,1BA9,1BAB,1BAE. Zero observed reads of 010D or 0135..0148 in target ISR and no PC in DRB 4FD8..5419 range. This is a negative result for these exact no-serial scenarios, not proof against concurrent read in a valid diagnostic session. No diagnostic response omission, new confirmed firmware defect or fuel/ignition effect established. Existing C3 page-cursor fixtures remain conditional, not transferred as native proof.

## Reproduction and next
[Saved probe](../tools/probe_fcc_stock_s01_dtc_irq.mjs), commit ee9eda199b5135ce8515aa9a1e708440dab9cc46. Instrumented run function executed in session; saved Node CLI (including added compact assertions and SHA gates) not independently executed. Next: DTC-READER-35, model actual ISO session/SCI receive progression and coordinate service03 state16 handler with the already demonstrated TOC1 window. Separate conditional seeded reader evidence from naturally admitted session, observe actual count/bitmap reads, response framing and continuation; DRB foreground/serial scheduling separately. No production ASM/FLASH/BIN/calibration/XDF/CI/hardware changes; S01 OPEN.
