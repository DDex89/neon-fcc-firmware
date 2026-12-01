# Enrichment ownership, diagnostic writes, adaptive counter wrap — 2026-12-01

## Scope
No ROM modification. Default C4 remains 193 bytes changed vs C3, SHA
2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda.
Opt-in AIS remains 228 bytes, SHA
d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722.
OEM src/ unchanged; no CI, no BIN/XDF publication. Selected actual
instructions executed on C3; 12 relevant byte spans (263 bytes)
verified unchanged after reconstructing both overlay lists. No claim of
full combined-image regression.

## Correct the semantics, not the OEM source
$94 Timer_FuelEnrich is a special-idle enrichment coefficient, not
a conventional countdown. DealWithSpecialIdle_SetBasicTiming_MM
($784D-$7877) loads 0, RICHSA ($C44B=32) or RIDLST ($C44C=64).
On closed throttle leaving nonzero service enrichment, the separate
O2 inhibit counter $A7 is loaded with $C449=FF. Nonzero $94 clears
$AF. The factor is consumed at $77B3-$77C3 via $FADF/$FACF:
new=min(65535, W+floor((W*$94+128)/256)).
Thus stock special-mode coefficients give +12.5% or +25% before
rounding/saturation, not 32 or 64 main-loop ticks. Execute 16,384
mode/old-state fixtures and 262,144 numerical fixtures (all 65,536
W values, coefficients 0,32,64,255; 255 synthetic). No deviations.
$A6 Timer_OffThrottleFuelEnrich is the PTE fraction/state. $7400
publishes B after the PTE ramp/threshold logic; $7336-$7346
atomically subtracts the calibration interval from engine-event
counter $AC. $A6 is read in modifier composition and by crank
at $8AF9 (TST $00A6). It is not an independently decremented
periodic time counter in the traced normal path. Propose semantic
aliases for Enhanced documentation only, not renaming OEM src/.
No automatic rename or numerical change.

## Direct and indirect ownership
Raw writer scan found $7871 for $94 and $7400 for $A6, plus a false
operand hit at $4D60. No immediate exact base pointers to these
two bytes found in the selected code ranges. This does NOT exclude
indirect writes. Confirmed service exception: OEM DRB_UseRAMForSpecialProgramRoutine
$52DF loads X=0000 and joins $5303; indexed store at $530C
writes into direct-page RAM with offset from DRBPointer2.
Consequently both $94 and $A6 (also $95/$97/$9E) are addressable
by this service path. $52E4 separately targets RAM2 $0438 base.
These are diagnostic/programming paths, not periodic timer writers
or an established ISR race. Keep separate from ordinary operation;
complete call/indirect writer and diagnostic isolation audit open.
Reset clears working RAM. No full arbitrary-address proof claimed.

## Publication boundaries
Main publishes PTE at $743F and injector latency at $7452; $97 is
rescaled earlier at $B4CA. Crank reads PTE at $8AD5/$8AE6,
base $9C at $8AE0, slow sum $98 at $8AED, and latency in its own
latency path. $A6 is read separately for the knock enrichment gate.
C4 protects base/slow/MAPFAC/mode publication, not every main
output. Its vacuum-ready state intentionally survives normal MAP
changes below BARO, and therefore does not assert a common
generation with $97/$95/$9E/$A6. Treat these as distinct update
domains until a new generation contract is defined. No proof that
the OEM slow/fast split is itself a defect; do not add blanket
masking or invalidate on every vacuum sample without deadline
and calibration justification. WOTMUL $C27D=0 in this profile.

## Adaptive-cell counter $B8: conditional rollover exception
OEM clamp at $4D83-$4D8A: LDAA $B8 / CBA / BCS return /
STAB $B8. TIC1 $88B8 INC >$00B8 wraps modulo 256.
AMUPDT/AMUPDI at $C4EA/$C4EB =9/8. For ordinary non-wrapping
increment, even when the clamp overwrites an increment, the
result can be ordered as increment followed by clamp; it is
not necessarily a concurrency bug. Across all 256 initial
values, two actual cap values and 2,031 instruction boundaries,
6 nonserial outcomes, exclusively initial FF with IRQ after
read before store. Example cap=8: initial FF, IRQ wraps to 0,
main stores 8, while serial outcomes are 0 or 9.
This is an actual conditional arithmetic race, not evidence of
runtime reachability. Determine if ordinary control paths can
allow $B8 to reach FF before clamp/subtract/reset. Do not patch
or count as a newly confirmed operational defect yet.
No mask-time increase in either C4 variant.

Reproducer: verify_enrich_ownership.mjs (selected JS core executed;
Node CLI wrapper not independently run). Next: indirect writer
resolution, actual cadence/reachability for B8, publication
generation contract and full latest-image qualification.
