# ISO request validation, DTC pagination and TOC1 timing — 2026-12-02

## Scope
Local-first audit. Zero CI runs. No firmware, calibration, OEM source,
workflow or published BIN/XDF changes. JS cores executed on actual C3
5007033 ROM; saved Node wrappers not separately launched, no new full
C4/C4+AIS image regression. Selected machine instruction interpreters
are not a general HC11 emulator. Instruction timing uses the inherited
selected instruction table; hardware waits/arbitration are excluded.

## Request validator
Exact code at 1E18 and dispatch signatures at 1F34/1F48 checked.
1,835,008 fixtures across services 0..6/FF, all PID bytes, four
frame bytes, RX lengths 0..6, DTC count 0/1, overflow 80/81,
four header choices and valid/invalid checksum. 6,440 accepted,
zero disagreements against independent predicate oracle. Short
fixture checksum bytes can overlap fields; oracle uses final bytes.
Largest observed validator cost 228 E cycles including RTS but
not caller JSR. Max checksum loop 6 iterations. Per-service observed
max 213/228/184/189/211 for services 1..5. Not exhaustive over
every possible payload or corrupted pointer.

RX pointer normal closure 048E..0494 (set at 1D4F, increment in
ISO state16 unless already 0494). Validation checksum runs before
service-specific length checks: a corrupted endpoint can require
up to a 16-bit traversal; no standalone pointer safety proof.
PID1 table 1AEA..1B14: 22 entries, 17 nonzero, CONFIG2=80 disables
PID12, so 16 allowed. PID2 1B16..1B30: 14 entries, 10 nonzero,
including PID0D; frame byte must be zero. Service2 validator is
not limited to PID0C as an older annotation implies. Actual MAP
PID1 0B target FDDA in Enhanced image (not OEM 2273).
Response builders use explicit checksum endpoints 0492..0498;
valid RX/TX bounds used in timing calculation. No proof of all
indexed writers or corrupted diagnostic state.

## DTC response execution
Actual selected instructions 1F62..20A6 executed up to the jump
to checksum routine 1F17. Ten groups of two bitmap bytes at
0135..0148, two masks at D9E3/D9F7. Mask intersection yields
46 bit positions with nonzero DTC words. Only 45 have descriptor
flags C0 (enabled and emission related). Index 2, descriptor
flags 03, is allowed by masks but disabled as a producer.
Separate that distinction from the stable bitmap test fixtures.

18,310 bitmap fixtures: all singles/pairs/triples of 46 mask
positions, all positions together, and 2,048 deterministic
random subsets, with masked-out bits populated as noise.
32,676 pages, correct code order and contents; stable count
matching mask population. Largest observed response body cost
1,582 E cycles before checksum, local data stack 4 bytes.
Maximum selected emitted codes/page 3, scan LSRA at 2006 30
executions in a page, group advance 9, highest table index 157.
These are observed maxima, not an exhaustive bound over all
2^46 bitmaps or every possible cursor.

## Conditional stale-cursor witness
EraseErrorCodes (542C) clears 010D and 0135..0148, but not
0499/049A (pagination cursor/remaining count). DRB paths 5269
and 5419 can call the routine; simultaneous ISO/DRB state
reachability and arbitration remain to be demonstrated. ISO
state17 at 1DE6 checks remaining count, then invokes next
response without revalidating the original request.

39 selected tests: initial 7..45 consistent enabled codes,
first response, inject selected erase effects between pages,
execute next two page bodies. Every test starts the third page
with exhausted cursor and performs reads outside the DTC bitmap.
Example starting with 7 codes:
page 1 cursor 11 hex, remaining 4, 3 codes;
erase count/bitmap; page 2 cursor A3, remaining 1, 0 codes;
page 3 starts with group A (X=0149), three out-of-bitmap
reads in selected interpreter, ends cursor B1, remaining 0.
These are actual selected opcode witnesses under injected
state changes, not a proven normal-mode runtime fault or a
write outside RAM. A read outside bitmap is not automatically
a bad DTC or an engine failure. No patch made. Next establish
all erase/aging/DRB producers and their possible interleaving
with ISO state17; consider enhanced-only defensive cursor
guard/cancel stale pagination after proof, not OEM modification.

## Conditional TOC1 ISO16/17 timing
Reused shared countdown timing graph and valid RX/TX pointer
bounds. Resolve PID jumps 1F46/1F60 from actual allowed
tables. Checksum RX <=6 iterations, TX <=10; erase loops
20 and 9 iterations. Other predicates allowed both ways.
Exclude DTC response 1F07 and force no continuation at 1DE9.
Allow DRB/heater alternatives, MAP test allowed; C3 only.
Includes nominal 12-cycle IRQ entry and RTI; excludes hardware
waits/arbitration. No general WCET.

| Frame | ISO16 (no DTC response), max E cycles | ISO17 (no continuation), max E cycles |
|---|---:|---:|
| None | 2743 | 1604 |
| Short | 3094 | 1955 |
| C | 3349 | 2210 |
| CCD | 3423 | 2284 |
| Register | 3397 | 2258 |

ISO16 1587 contextual nodes, 6852 expanded states.
ISO17 974 nodes, 6075 expanded states. At assumed E=2MHz,
3423 cycles =1711.5 us, earliest own compare 3839 cycles,
conditional margin 416 cycles (208 us). Not a guarantee of
capture or compare deadline or physical safe RPM. DTC response
and pagination paths remain excluded from this bound; observed
DTC body 1582 cannot simply be added as a proven WCET.

## Next
Qualify stale cursor reachability, full DTC bound with valid
state and defensive exit design if warranted; actual complete
TOC1 opcode traces with companion-ready and hardware semantics;
then IC3/TOF, stateful capture sequence and main maintenance
gaps. Keep C4+AIS separate and guard policy intact. Local-first
batched CI policy; no CI for these selected analyses.
