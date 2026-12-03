# TOC1 correlated CCD / capture-gate timing — 2026-12-03

Scope: unchanged opt-in C4+DTC cursor image reconstructed from fetched
C3 and both old-byte-checked overlays. Executed JS cores, not the saved
Node CLI; no independently computed SHA, no hardware or complete
instruction/peripheral execution, no firmware change or CI requested.

## Source correlations

Source: src/code/01_isr_toc1.asm, 02_charging_drb_ram.asm,
03_ais_driver.asm, 04_ccd_bus_battery.asm, 06_iso_diagnostics.asm.
Select ordinary CCD pending profile:
- both heater special mode bits 0113.2 / 0114.2 clear at 1234/123B,
  12C8/12CF, 156A/1571 and 1946/194D. Their values are fixed
  within this selected service03 path; the special DRB RAM path
  at 12D3 bypasses ISO, so do not combine it with a DTC response.
- F2 >=8 (post-initialization); existing EA.7 CCD request, EA.5
  frame C absent, EA.4 AIS request initially absent; 0400.3 high
  at 1296; existing CCD request survives. 12B1 must take the
  handshake initialization fallthrough; 0403.0 cleared there,
  so 15F3 must proceed to selection. Selected profile is not
  a universal invariant; error exits can retain requests.
- B4 is incremented before all tests. BRSET B4,03 at 128D tests
  both bits, so only phase 3 requests AIS in this profile.
  BRCLR B4,01 at 1317 selects alternator on even phases;
  13CC takes the nonzero low-seven-bit path (exclude B4=0/128).
  Thus an AIS step on phase 3 and alternator on an even phase
  must not both contribute to one selected path.
- D5.7 clear, ordinary DRB serial streaming skipped at 144B.
  ISO service03 does not write EA, EB or the heater flags.
- 1603 skips frame C, then 1608 reads IC1F in TFLG1.
  If pending, branch falls through to short frame at 1622.
  If not pending, EA.7 set and EB & 82=0 allow CCD at 1788.
  Frame C is selected BEFORE the capture gate, so these findings
  cannot be generalized to frame C.

verify_toc1_correlated_ccd_timing.mjs
(2514313cde5797d5ea8e64b6bc55b4bc2c44bbcb).
32 profiles: ISO offset 16/17, ready/wait, four post-increment
B4 phases and pending/not pending IC1. Retains DTC group summaries
1625/1844, fixed service03 RX/TX checksums, nominal cycle table,
and prior wait caps. Saves maximum CFG PC sequences with timing
to DTC and capture gate; a PC sequence is an abstract CFG witness,
not a register/peripheral-executed whole-handler trace. Other
branch predicates still overapproximated. Max E cycles:

| ISO offset | B4 phase | CCD wait | CCD ready | Short wait | Short ready |
|---:|---:|---:|---:|---:|---:|
|16|0/2|3897|3663|3553|3436|
|16|1|3599|3365|3255|3138|
|16|3|3691|3457|3347|3230|
|17|0/2|3958|3724|3614|3497|
|17|1|3660|3426|3316|3199|
|17|3|3752|3518|3408|3291|

Earliest next compare 3839 E cycles. Selected wait envelope still
exceeds it by 58/119 cycles (29/59.5 us at assumed 2MHz); selected
ready envelopes below it by 176/115 cycles. Prior broader envelope
remains relevant to excluded profiles; do not claim universal
timing bound or actual overrun. At even-phase max path, DTC starts
at 1289/1131 cycles and IC1 gate at 3203/3264 from ideal IRQ entry.

## Conditional crank phase sensitivity

model_toc1_ccd_capture_gate.mjs
(865b40fcbe2e37afe5d4c2e7f6d5132c5f5d74a1).
Use prior synthetic 0/20/40/60-degree rises per 180-degree group,
E=2MHz, 5500/6000/6600 rpm, one-cycle start-phase grid, initially
clear IC1F and no nesting/clear before gate. Exclude seven-cycle
gate aperture from definite classification. The selected maximal
CCD path is not ruled out by the capture gate alone: a long gap
permits no edge before gate, and some start phases allow an edge
after gate but before RTI. Counts are geometry samples, not
probability or demonstrated full state trajectories.

| RPM | ISO | Phase samples | No edge through gate | First edge after gate before exit | No edge through exit |
|---:|---:|---:|---:|---:|---:|
|5500|16|10910|4063|687|3376|
|5500|17|10910|4002|687|3315|
|6000|16|10000|3456|687|2769|
|6000|17|10000|3395|687|2708|
|6600|16|9091|2850|687|2163|
|6600|17|9091|2789|687|2102|

Exact simultaneous start-edge convention and actual waveform
unqualified. A pending IC1 at gate routes short; after-gate arrival
does not interrupt the masked frame. Delay is not automatically a
lost capture, and one delayed OC1 match is not automatically a
lost compare. Need actual timing of flags and priority at release,
including TIC3 pairing, and concrete full handler execution.
No change to scheduling/priority or diagnostic code yet.

## Next
Execute whole-handler register/stack/peripheral traces, correlate
remaining alternator/voltage/speed/MAP/ISO predicates and actual
companion readiness. Investigate separately frame C, heater/DRB
special paths and IC3/TOF, then full stateful capture/main schedule.
Do not treat selected CCD profile as complete WCET. Atomic producer,
packet layout, indirect control flow, latest full regressions and
hardware gates remain. No merge, no firmware/calibration/OEM change,
no new BIN/XDF or CI requested. Guard unchanged; AIS/RPM separate.
