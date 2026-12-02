# Concrete TIC1 P0/P3 vector traces — 2026-12-02

## CI and scope
Final isolated CI https://github.com/DDex89/neon-fcc-firmware/actions/runs/46823337858
job 143262192070, commit ed9cd67db6a3468c16fefcb5c7b857c71ee8f1a0.
Full log inspected: 2560 P0/P3 fixtures per exact image, zero exceptions.
P1/P2 direct/vector suites also rerun successfully (640+640 per image).
No ROM, OEM source, calibration, main workflow or BIN/XDF changes.
C4 and opt-in C4+AIS builders and hashes unchanged. No integration of AIS.

The first trial CI 46823107101 failed the test oracle, not opcode
execution: 640 P0 fixtures per image completed, all 640 P3 fixtures
per image reached RTI and passed frame/ROM checks but failed the
assertion limiting final $0410 to 0/4. Actual OEM $8929..$892D
writes 02 to $0410 before knock/fuel calculation; distinguish it
from fresh command 04. Do not infer the hardware meaning of 02
without I/O documentation. Corrected oracle allows 02 for P3,
requires actual guard entry $FF76 when final command is 04, and
expanded cylinder-code fixtures (18/22 hex). Final CI passed.

## Harness limitations
Actual opcode execution on selected Python CPU, local extra shift
and CPD support; no shared emulator modification. Synthetic
independent snapshots, not a continuous engine trajectory. Fixed
ADC sample in ADR1 and flat register RAM; no timer movement,
W1C, arbitration, wait states, real ADC or hardware I/O semantics.
Seed synchronization and counters, RPM*8, stock RPM scale words
CB90/CB92, representative capture intervals (P0 previous P3 120
degrees, P3 60 degrees after P0), optional RPM-history bit,
ADC=40/75/100/120, cut bits=0/4/8/12, bank, start flag,
cylinder 18/22. Each phase/RPM has 256 combinations. Actual
vector $798E through RTI plus assumed 12-cycle ideal entry;
2 MHz E-clock and /4 timer assumed, not measured. All fixtures
restore A/B/X/Y/CCR/SP and leave ROM unchanged. Unsupported
opcode fails closed. This is not exhaustive CPU validation or WCET.

## Results per image (identical on C4 and C4+AIS)
| RPM | P0 min/max cycles | P3 min/max cycles | P3 max cut=00 | P0 stack | P3 stack |
|---:|---:|---:|---:|---:|---:|
| 200 | 686/738 | 3261/4283 | 3821 | 16 | 28 |
| 800 | 938/993 | 3294/4457 | 3962 | 16 | 28 |
| 3000 | 982/1037 | 3258/4294 | 3941 | 16 | 28 |
| 5500 | 982/1037 | 3271/4307 | 3817 | 16 | 28 |
| 6600 | 1119/1174 | 3271/4307 | 3817 | 16 | 28 |

Stack includes 9-byte IRQ frame, excludes interrupted main stack.
P0 distinct paths 3 at 200, 6 other RPM; P3 112 each RPM.
P3 guard entered 96 per RPM/image; final 04 in 48 per RPM/image,
otherwise final 02. Across both images 960 guard entries, 480
fresh-command fixtures, zero final 04 with MAP16>BARO. P0 guard
not reached in these fixtures; do not claim P0 guard coverage from
this suite. Final command observation is not a hardware output trace.

At 6600, 20-degree interval 1010.10 E cycles (505.05 us), 120
degrees 6060.61 cycles (3030.30 us). All 256 P0/6600 cases per
image exceed 20-degree completion interval (including 64 cut=00).
P0 observed max 1174 (587 us), min 1119 (559.5 us);
max nominal excess 81.95 us. P3 zero sampled overruns;
max 4307 cycles (2153.5 us), nominal margin 876.80 us.
This does NOT establish lost capture or hardware deadline failure.
Capture latch can accept an edge while I is set; actual pending
flags, overwrite, processing delay and compare deadlines must be
modeled. P0 high-RPM path calls ResetCOPTimer above HB=172;
the selected timing group increases 137 cycles compared with
5500 rpm. Need separate trace attribution, not a claim of
exclusive causal explanation or an optimization target yet.

## Next
Determine actual earliest TIC1 capture read/flag clear and IRQ
delivery semantics, compare P0/P1/P2/P3 scheduling as a group
rather than requiring each ISR completion before next edge.
Include PAI/TOC1/other pending IRQs, timer wrap, capture overwrite,
and state reachability. Full main maintenance gaps, total stack
high water and hardware qualification remain open. RPM rounding
TODO and guard policy unchanged.
