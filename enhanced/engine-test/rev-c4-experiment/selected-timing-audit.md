# Selected timing envelopes and WCET limits — 2026-12-01

## Status

No ROM changes. C3, default C4 and opt-in C4+AIS reconstructed from the
existing builders using exact before-byte signatures and checksum correction.
Default C4 remains 193 differing bytes vs C3, C4+AIS 228. No CI or new
BIN/XDF, no OEM edits. Core JS static path walk executed for all three.
Node CLI wrapper with SHA checks has not independently been launched.

Reference: NXP M68HC11E Family Data Sheet Rev 5.1, Table 4-2, pp.72-78,
https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf .
Timing counts include the instructions SEI and CLI at both boundaries,
not vector entry, external waits, pending IRQ arbitration or peripheral
delivery. Masked bound for ISR includes RTI. All forward conditional
paths are enumerated, including incompatible predicates, so maxima
are conservative selected-section envelopes, not necessarily reachable
execution times. The two ADC fixed delay loops execute seven iterations
(six taken BNEs, one not taken) based on immediate #7. Unknown instructions
and unrecognized backward conditional paths abort. This is not a generic
HC11 decoder or whole CPU simulator.

## Results

| Section, boundary | C3 max masked cycles | C4 | C4+AIS |
|---|---:|---:|---:|
| StartFuel snapshot $DFE0 through CLI | 94 | 112 | 112 |
| CrankActivityTimer and existing following masked block $F88C through CLI | 74 | 87 | 87 |
| Commit $FF52 through return (entry already masked) | 56 | 65 | 65 |
| Fresh injector command guard $FF76 through RTS (entry already masked) | 65 | 65 | 65 |
| ADC reacquisition call $5F99 through return | absent | 51 | 51 |
| Knock recovery call/continuation $AD20..$AD26 | absent | 15 | 15 |
| AIS $B14A..$B172 | 0 | 0 | 68 |
| TOC4 ISR $AE1D through RTI | 84 | 84 | 84 |

Selected total cycle envelopes:
- Activity prefix $F88C..$F895: 9..15 on both, no added execution
  cycles. Entire path from F88C through CLI 43..87 for all images.
  IRQ mask extended by 7/13 cycles depending on zero/nonzero timer.
- Capture from DFE0 through CLI: 58..94 C3 and 79..115 C4;
  3 cycles are entry JMP before SEI in C4. Masked minimum/maximum
  76..112. Selected peak local stack 5 vs 7 including the nested
  CheckRegime return address, excluding outer caller/interrupt frame.
- Commit $FF52 entry: total 23..61 C3 and 32..70 C4, with max masked
  suffix 56/65. Already masked upstream: do not interpret as entire
  critical section or compare directly with independently masked helpers.
- Guard $FF76: 30..65 total from entry already masked; two local
  pushed registers, no new change. Upstream IRQ entry and preceding
  masked crank work excluded.
- ADC replacement $5F99: 62 total including JSR/RTS, 51 masked,
  +2 local stack from return address. Original LDAA extended was 4
  cycles. Difference 58 cycles total, not 51. Delay loop 35 cycles.
- Knock replacement $AD20: 29..34 including call/return and NOPs,
  max mask 15 cycles. +2 local stack.
- AIS: 12..61 original, 28..74 optional candidate, 7 abstract forward
  paths in each. No new stack. Conservative maximum mask 68 cycles
  versus earlier selected concrete fixture maximum 65. The longest
  abstract branch path includes both saturation to FFFF and a later
  unsigned Y<RPM outcome, which cannot both occur without some
  additional state change; IRQ is masked. Thus 68 is a conservative
  envelope, not a correction asserting the earlier 65 concrete result
  was wrong. Use 68 for conservative budgeting.
- TOC4: 42 stopped / 84 running cycles including RTI, excluding
  vector entry; nine-byte hardware frame, no extra local stack.
  ADC loop 35 cycles. ADC completion and actual clock remain hardware
  qualification assumptions.

At assumed 2 MHz E clock, 112 cycles=56 us, 87=43.5 us,
68=34 us, 51=25.5 us. All are much smaller than 20-crank-degree
spacing at 6600 rpm (~505 us), but this comparison alone is NOT
schedulability: other ISR execution, pending higher-priority events,
full crank phase service time and existing long masks matter.
A 180-degree interval at constant 6600 rpm is ~4.545 ms, so the
previous BC<=5 and B8<=8 service-count premises need maximum
maintenance gaps no greater than ~22.727 and ~36.364 ms respectively
for evenly spaced events in half-open intervals, without backlog,
resync or extra events. Main nominal period 10.752 ms is not WCET.

## Existing tooling limitation

enhanced/tools/timing_verify.py uses selected opcode timing dispatch;
it lacks e.g. BSR ($8D) and prefixed CPY ($18 9C) cases. Do not treat
a passing selected numerical verification as a complete timing
audit. Existing tool left untouched to avoid modifying shared code;
the separate verify_selected_timing.mjs covers this selected scope.
Earlier trial path walks stopped on an incorrectly specified backward
branch address (AE2D vs actual AE2C, B52A vs actual B529); corrected
the loop-address map and reran the full selected suite before saving.
No failed partial run treated as a pass.

## Remaining WCET qualification

- Bound entire TIC1 phase dispatcher and all reachable call/loop paths,
  including lookup-table loops, ADC polling and service mode.
- Resolve indirect TOC1 dispatch and main sub-loop targets, actual
  peripheral polling bounds, and all interrupt masking windows.
- Measure or establish physical E clock and interrupt latency, timer
  capture/compare schedules and full main-loop maintenance gaps.
- Re-run exact-image executable regression suite and full stack check
  before integrating AIS. Preserve injector guard and OEM immutable
  policy. No engine or road-use qualification.
