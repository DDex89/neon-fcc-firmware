# Actual-opcode TIC1 P1/P2 traces — 2026-12-02

## Scope and independent CI

No ROM, calibration or OEM source changes. Separate C4+AIS remains
opt-in. Both Python builders invoked in memory with exact SHA checks:
C4 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda;
C4+AIS d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722.
No BIN/XDF publication. All CI on isolated branch
audit/c4-regression-20261201, no changes to main workflow.
Direct trace CI success:
https://github.com/DDex89/neon-fcc-firmware/actions/runs/46822147499
(job 143258241534, commit 6b0168f50462eb066905de9816a7deba913101d2).
Combined direct/vector trace CI success:
https://github.com/DDex89/neon-fcc-firmware/actions/runs/46822376010
(job 143259016003, commit e976fae1783f3d87ff5541dd5acf237ce1c24fb4).
Full logs inspected. Each suite completed 640 fixtures per image,
zero exceptions. Direct suite repeated in combined run; count unique
suite/image invocations as 2560, not 3840.
Previous 30-run independent regression remains separately recorded.
New cutout timing JS verifier added after that prior snapshot is not
included in either trace CI workflow.

## Harness and assumptions

trace_tic1_p12.py reuses existing selected Python CPU core with local
BSET/BCLR NZV semantics and ROL extended; adds timing entries for
encountered additional instructions. Existing shared emulator untouched.
No general CPU correctness claim, no ADC or I/O device simulation:
timer register file is ordinary RAM, no real W1C, timer progression,
capture overwrite, compare actions, arbitration or external waits.
Instruction timing based on existing HC11 timing table plus local
entries; 2 MHz E-clock assumed, not measured.

Per image, 2 phases x 5 RPM fixtures x 4 cut states x 2 banks x
2 starting flags x 2 coil/register states x 2 cylinder-match states.
64 per phase/RPM. RPM labels seed raw word RPM*8, representative
capture interval for 20 degrees at assumed E-clock and prescale /4.
Independent synthetic states, not time-continuous engine operation.
All phase entry, cut state and start/coil/cylinder values explicitly
seeded. No assertion that cross-product combinations are reachable.

Direct calls at 7DD3/8275 with synthetic return address and I=1;
count handler body incl RTS; stack includes synthetic 2-byte return.
Full vector harness trace_tic1_vector_p12.py seeds $5A.3,
$75 = 60 | (phase-1), $74.7, event counter one below intended
phase fixture. This deliberately exercises a selected synchronized
alternate dispatch route, not complete physical phase acquisition.
Construct actual-format 9-byte IRQ frame and execute $798E to RTI.
Checks exact selected handler entry once, RTI at $7AC7, return to
sentinel, all A/B/X/Y/CCR/SP restored, ROM unchanged, command
RAM value 0 or 4. Adds nominal ideal 12 E cycles for IRQ entry,
excludes interrupted instruction completion and arbitration.
Per-fixture instruction PC path retained; worst path and fixture
printed for each group. CPU model limitations remain inherited.

## Results: both images identical

| RPM | P1 direct max | P2 direct max | P1 vector min/max | P2 vector min/max | P1 vector max cut=00 | P2 vector max cut=00 |
|---:|---:|---:|---:|---:|---:|---:|
| 200 | 765 | 819 | 537/940 | 543/994 | 667 | 721 |
| 800 | 802 | 942 | 522/978 | 530/1118 | 707 | 847 |
| 3000 | 832 | 871 | 522/1008 | 530/1047 | 707 | 847 |
| 5500 | 832 | 871 | 522/1008 | 530/1047 | 707 | 847 |
| 6600 | 832 | 871 | 522/1008 | 530/1047 | 707 | 847 |

All in E cycles. Direct max stack 7 incl 2-byte synthetic call;
vector max stack 16 incl hardware-format frame. Zero register/frame
failures and zero ROM modifications in vector fixtures. Distinct
paths per RPM: P1 8 at 200, 18 at each other RPM; P2 16 at 200,
32 at each other RPM. Vector preamble through phase call
151 cycles at 200, 152 at other RPM in selected seeded route.
This is a concrete path observation in the model, not bound on
all possible dispatch paths. No blanket safe RPM inference.

At 6600 rpm and assumed E clock 2 MHz, 20 degrees = 505.05 us
= 1010.10 E cycles. Largest P1 vector fixture 1008 cycles
(504 us, 1.05 us nominal margin); P2 vector fixture 1047 cycles
(523.5 us, 18.45 us beyond interval). Exactly one P2/6600 fixture
per image exceeds nominal edge interval, all other selected
groups zero. Witness [phase=2,rpm=6600,cut=0C,bank=0,start=True,
coil=21 hex,match=True]. In particular high RPM and start flag
combination is intentionally synthetic; reachability not proven.
No actual lost pulse observed or modeled. Capture-latch overwrite
and compare deadlines differ from ISR-completion-by-next-edge.
For cut=00 (not necessarily a fully normal engine state),
P1 707 cycles=353.5 us and P2 847=423.5 us; no sampled overrun.
P1/P2 no-cut nominal margins 151.55/81.55 us before arbitration,
other interrupt blocking and clock/peripheral effects.

## Next
Trace P0 and P3 with actual opcodes and explicit ADC/capture input
semantics; establish entry-state reachability including real
start flag transition, cut hysteresis and synchronization.
Extend sequence model to actual pending interrupts / W1C and
timer movement; classify capture and compare deadlines. Full
main-loop gap, stack high water, physical qualification and
AIS integration remain open. No change to injector-command
lockout, RPM rounding TODO, OEM source or calibration.
