# Extended control-flow audit — 2026-12-01

## Critical inherited defect, confirmed from published ROMs

C1 contains the OEM shared RTS at $8058 and $8D03. C2 and C3
contain NOP at both locations, because the C2 overlay patched
nine bytes beginning at $8050 / $8CFB and padded the entire
remaining window with NOP. The original final RTS was a live
alternate entry, not dead padding. The initial C4 experiment
inherited this error.

| ROM | $8058 | $8D03 |
|---|---|---|
| Published C1 | $39 (RTS) | $39 (RTS) |
| Published C2 | $01 (NOP) | $01 (NOP) |
| Published C3 | $01 (NOP) | $01 (NOP) |
| Corrected C4 experiment | $39 (RTS) | $39 (RTS) |

Actual absolute JMP predecessors to $8058: $7F53, $7FF7, $8001.
To $8D03: $8C19, $8CA3. The conditional short branches in
the two command suffixes also reach the shared returns.
$8059 is CheckCamCrankAlignment_SM, a main-loop subroutine; $8D04 begins the
injector clear-mask data table. Falling through into either is
invalid. The C3/C2 guard-entry tests alone could not catch it.

Restore the two original RTS bytes in the separate C4 source
builder. Do not modify historical C2/C3 BINs, XDF or calibration.
The C2/C3 README files now carry a critical execution warning.
All guarded normal command entry bytes $FF76-$FFA0 and interrupt
vector bytes are unchanged.

## Exact corrected image identity

- Source C3 SHA-256 verified: 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b.
- Corrected C4 experiment SHA-256: f11359929c023378acb88e1abd5ffcea7fb5738f71c182473b66bcbf1286b0f4.
- Previous stack-only experiment SHA-256 (superseded): 8b0826fabf4908240172068e16228bc7fed641c476468174b4c2fff6da1e94d6.
- 60,928 bytes, 125 bytes changed versus C3 including checksum, checksum $33. All 145 calibration-manifest ranges unchanged; no new global RAM.
- Reconstructed/checked in memory using actual repository byte patches and SHA-256. No new distributed BIN or XDF.

## Executed suffix regression

Separate selected-opcode JavaScript interpreter runs the actual
machine instructions from $8043 and $8CEA, not just $8050/$8CFB
or the guard. Covers seven pulse values (around the OEM cutoff),
both port states, six injector masks, four validity states,
four pressure states and three fault states. It stops at the
known invalid C3 tail before interpreting unrelated instructions.

| Result | Count |
|---|---:|
| Corrected suffix cases, all returned to SP=$04FF | 8,064 |
| Original C3 missing-RTS paths reproduced | 6,480 |
| Corrected command permitted | 66 |
| Corrected no fresh command | 7,998 |
| Guard bytes changed | 0 |

The five absolute JMP paths were independently identified from
exact ROM bytes and verified by source labels; the new Python
regression includes explicit execution of all five. The Python
suite has not itself been run here (local GitHub network access
unavailable). Prior 1,280 / 96 / 5,544 stack snapshot results
refer to the earlier stack-only image, not a rerun of all tests
on this corrected SHA.

## Selected static interrupt/stack exploration

Independent bounded instruction-length/control-flow decoder on
the corrected ROM, retaining abstract return bytes, tracking
push/pull, and exploring both outcomes of conditional branches.
Four crank table targets resolved from $78E4:
$7AC8/$7DD3/$8275/$83E4. FaultMask at $FED8 is summarized
from the actual code: preserves the incoming I bit and uses
two extra pushed bytes before returning. The previous generic
branch explorer incorrectly included impossible masked-entry
CLI in this helper. It is not a whole peripheral or nested
interrupt simulator; indirect jumps and unknown effects
remain explicit blockers.

| Root | Abstract states | Maximum stack bytes (incl. root frame) | Unmask path in resolved routes |
|---|---:|---:|---|
| PAI | 48 | 9 | none |
| PAOV | 6 | 9 | none |
| TOF | 8 | 9 | none |
| TOC5 | 37 | 9 | none |
| TOC4 | 15 | 9 | none |
| TOC3 | 37 | 9 | none |
| TOC1 (45 table targets) | 1,895 | 22 | none; two unresolved jumps |
| TIC3 | 10 | 9 | none |
| TIC2 | 180 | 11 | none |
| TIC1 | 3,330 | 28 | none |
| Modifier $76A1 | 1,323 | 16 | expected main-only CLI |
| MainSubLoop $92D9 | 18,174 | 18 | main-only CLI; unresolved paths |

No abstract exploration cutoff in these runs. Before restoring
the RTS targets the TIC1 walk reached $8126/$818F/$81C4 and other
main-only CLI paths. After restoration and mask-preserving helper
summary, no CLI is reached on the resolved TIC1 routes.
The earlier static output cannot be interpreted as proof of
feasible nested IRQ. TOC1 diagnostic dispatch $1AC4 was expanded
over nonzero in-code table values through $1B31; unresolved
indexed jumps at $1F46/$1F60 remain. Main has unresolved indexed
calls $2A22/$3570/$4615/$6CBD/$253A, jumps $5078/$5A84/$5943/
$597C/$59B5/$554D/$F0AE, dynamic CCR $FBA4 and stack-pointer
change $8DEC. No claim of complete indirect target coverage.

Nominal stack region 59 bytes, prior selected experiment observed
42; resolved isolated abstract main depth 18 and TIC1 depth 28
do not constitute a whole-system maximum. Main subloop dispatch,
full nesting, trap/reset, hardware interrupt priority and ADC/
timer semantics remain necessary. Neither timing nor WCET is
certified. Do not run an engine with this experiment.


## Selected interrupt-masked timing

Actual capture/commit opcodes were executed with a separate
selected-instruction interpreter using the existing timing_verify.py
cycle model (SEI through CLI inclusive; no peripheral waits).
80 combinations of validity/dirty flags, pressure and MAP fault bits
covered capture/CheckRegime branches. Five flag combinations
covered commit and discard.

| Critical section | C3 cycles | Corrected C4 cycles | Delta |
|---|---:|---:|---:|
| Capture and regime check (min..max) | 58..94 | 76..112 | +18 |
| Commit success | 58 | 67 | +9 |
| Discard: invalid | 20 | 29 | +9 |
| Discard: dirty | 27 | 36 | +9 |

At a nominal 2 MHz E-clock, the worst selected capture is 56 us
and successful commit 33.5 us, conditional on the clock and timing
model. This is not a physical measurement or total calculation
runtime. The capture/commit measurement excludes IRQ service time,
as the respective sections are masked. The complete main-loop
WCET and maximum event-service latency remain unproven.

## Reproduction and next gates

Run verify_stack.py for the new suffix regression and the older
snapshot/cadence tests. Independently run the Capstone-based
control-flow inventory, expand the remaining indexed targets,
and add actual vector/RTI scheduling, timing and output register
modeling. Audit all overlay patch interiors for incoming control
transfers before any release. BARO validity, full 16-bit MAP/RPM,
$97 generation and physical knock calibration remain unresolved;
positive-gauge normal injector command lockout unchanged.

No CI run; no new published binary or XDF. The local container
could not resolve github.com, so independent Python execution
and hardware validation remain open.
