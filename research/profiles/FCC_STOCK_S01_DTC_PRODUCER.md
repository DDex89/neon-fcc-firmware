# FCC Stock S01 F04 — native pre-heater DTC producer and ASD feedback controls

2026-12-05 · FCC-stock/S01/DTC-PRODUCER-32. Preflight registry b09f2b4f199181a2616d1fda6b52a2cf67d408ed; preserve concurrent C4 RAWREF-30, SBEC3 RING-LAST-WRITER-19 and CAL-DISCOVERY-18. Reuse RUNNING-HEATER-31 native bitmap witness and prior DTC publication analyses; no repeated selected page/aging matrices.

Two reconstructed B4CC ROMs, pinned connector blobs 992d67d6f33a66fef6a0727c5088f18ee46cb94a and 66d49c86761ae0ad75c61a48c911023e74962fac, length60928, no fresh SHA256. Core blob 5deee35867b573713d004d5bf9b0b1e1b2bebb41, timer a30cabead19ac4fc55d1756657acc53db28f42d8. Adapted RUNTIME-HEATER-30 prefix; native RESET and eight 850rpm candidate cycles, stop at scheduled key-off boundary before key-off stimulus. 2 ROMs x optional one B2=FF/runtime111 seed x ordinary ASD read model or synthetic 0400.4 forced high. No direct DTC seed, no heater execution. AN1=190, existing conditional FDIV6175 equal-operands57088 policy once/run. ASD overlay ORs bit4 on all reads of SwitchPortAccessReg1, not a physical companion/ASD model or strict isolated caller-only input. No EEPROM writes.

| ROM | Runtime seed | Ordinary-model fault store E | Calls ordinary/high | Full RTI ordinary/high |
|---|---|---:|---|---|
|5007033|none|2065019|26/1|779/785|
|5007033|111|2093270|26/1|779/785|
|5269718|none|2058935|26/1|779/785|
|5269718|111|2087345|27/2|779/785|

Eight complete,1024 phase dispatches,256 correct tail,6256 matched RTI contexts,110 ThrowNonCriticalError entries (105 ordinary,5 high feedback). Ordinary profiles: 101 D643 entries,4 D61B; exactly one actual 0139 00->10 store/run, all by PC5BA9. D643 descriptor bytes 2C 14 42 83 10 04 00 00, caller return6654, foreground, I=0. Source VerifyOperationOfASDRelayAndO2Sensor_MM: countdown0, MainCounter&3=0, cam overflows0, battery>=81h and 0400.4 low admit D643 call. Descriptor83 lacks emission bit40; 5BA4 count store never visited in any run, ObdDtcCount stays0. Fault code42 ASD relay/supply (no P-code assigned in existing fault_codes.md row44). D61B (code13/P1297) entered once/run, not matured in selected observation; high-feedback 5269718 seeded additionally visits D583 once, not matured. High feedback eliminates D643 calls and observed bitmap changes, final 0135..0148 all zero. No fault conclusion for physical ASD hardware.

Actual publishing invocation starts at E store-424, reaches5BA7 at store-8,5BA9 at store-4,5BAB at store and5BDC at store+26 in all four ordinary cases. I=0 at selected sites, no pending vector at those sites; no accepted interrupt in publishing invocation. Six IRQs accepted during other D643 invocations (vectors FFE8 four, FFE0 one, FFEE one). Do not extrapolate to all timing or concurrent ISO/DRB readers. In particular this native non-emission bitmap witness does not qualify prior count-before-bitmap race at5BA4/5BA9 for emission descriptors. Need actual matured emission DTC and competing reader, plus external protocol reachability. Prior source and selected conditional evidence remains separate.

[Saved CLI](https://github.com/DDex89/ECU-Test-Bench/commit/29a60de507cc1b1c5e4e951648670eb195d6e5af) executes both paired controls, same functions executed in-session; standalone not launched. No new confirmed defect. Full natural112-wrap runtime, unseeded crank diagnosis/earlier720 FDIV blockers, native CCD/DRB and F03 long timeout remain open; F01–F03 and other parallel lanes unchanged. No production ROM/ASM/FLASH/calibration/XDF/CI/hardware changes. S01 OPEN.
