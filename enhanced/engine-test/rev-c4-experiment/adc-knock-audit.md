# OEM ADC ownership and knock sample audit — 2026-12-01

## Source preservation policy

Keep reconstructed OEM source `src/` and historical ROMs immutable.
All corrections, including confirmed original Chrysler defects, are
overlays in `enhanced/`. The current experimental C4 is not a
standalone qualified OEM bugfix package. Keep OEM defects distinct
from Enhanced-specific fixes; future separation must retain tests.

## Current exact C4 identity

Reconstructed SHA-256:
`40a27288db75d5db562d090ec3af5a45d9e05b4cc071210845aa1b1b453b547e`.
183 bytes changed versus C3; 60,928 bytes; checksum $33.
All 145 calibration areas, interrupt vectors and guard $FF76-$FFA0
remain unchanged. No additional global RAM. No BIN/XDF distributed,
no engine approval and no CI launch.

## Second reproduced inherited OEM defect: MAP diagnostic ADC ownership

VerifyOperationOfMapSensor_MM ($5F3B, directly called from $936F)
starts ADCTL=$10 (AN0..AN3) without masking IRQ, then performs
diagnostic eligibility tests. In the voltage diagnostic path
$5F99 reads ADR1 ($1031) without checking the current ADC owner.
The following compares at $5F9C/$5FA1 use limits $CEC7/$CEC6,
246 exclusive high limit and 15 inclusive low limit in this ROM.

TOC4 knock sample ISR ($AE1D) writes ADCTL=$03 at $AE26, waits
seven DECB/BNE iterations, reads ADR1, stores $008E at $AE31 and
returns via RTI. It leaves ADR1 containing AN3 knock data. Thus
normal ISR delivery before $5F99 can replace a valid MAP result
with knock voltage. IRQ is permitted in the main diagnostic
path. The diagnostic is eligible for a running engine in the
specified RPM/TPS window; actual DTC maturation depends on the
remaining diagnostic state and has not been reproduced here.
TOC1 also writes ADCTL=$01 at $1321; its full delivery and
ownership are not covered by the selected regression.

HC11 E-series data sheet, chapter 3, fig. 3-3:
https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf
ADR1 updates after 32 E-clock cycles of conversion, which begins
one E-clock cycle after an ADCTL write. The normal reset sets
OPTION=$B9 (ADPU=1, CSEL=0), selecting E-clock for ADC.
The fixture uses write+33 E cycles. This is a hardware-derived
digital model, not a measurement on the FCC-specific MCU.

Example: actual MAP ADC=100. If the intervening TOC4 reads AN3=0
or 250, the old diagnostic branches to low or high fault,
respectively. Both are incorrect classifications of MAP.

## Enhanced-only correction

At $5F99 replace LDAA >$1031 with JSR $B520.
Place the 16-byte helper in verified FF padding $B520-$B52F:

    sei
    ldaa #$10
    staa >$1030
    ldaa #$07
wait:
    deca
    bne wait
    ldaa >$1031
    cli
    rts

Normal main-loop IRQ-enabled entry required. A and N/Z/V match
an ordinary ADC read; B/X/Y are not changed. Retain original
early ADC start at $5F3B, avoiding speculative changes to other
users of that scan. The added conversion returns a later AN0
sample; dynamic analog equivalence is not claimed. This is
deliberately not a modification of the original source.

Nominal masked section 51 E cycles including SEI/CLI, with
37 cycles between write completion and the start of LDAA ADR1,
no wait states. At an assumed E-clock of 2 MHz, 25.5 us masked.
Two additional stack bytes during call. A raw absolute-target
scan found no previous JSR/JMP into the replaced read or helper
padding; full relative/indexed audit still open.

## Executed independent model

Exact C3 and reconstructed current C4 bytes; run actual selected
classification suffix and TOC4 instructions. All 256 x 256
constant AN0/AN3 fixtures; one synthetic TOC4 delivery at each
unmasked instruction boundary, starting with completed AN0.
No-IRQ classification identical for every raw MAP code.

| Check | C3 | Corrected C4 |
|---|---:|---:|
| Selected unmasked IRQ placements | 322,560 | 453,632 |
| Diagnostic read from wrong ADC owner | 65,536 | 0 |
| Incorrect low/high/valid classification | 11,850 | 0 |

Different placement counts reflect extra helper boundaries.
No real-world failure probability is implied. The exact
executed model is available as verify_adc_ownership.mjs.
Node wrapper requires exact SHA inputs. The core function was
executed independently; the Node CLI wrapper has not been run.

## Other ADC and knock paths

The main battery/temperature/TPS routines $E229/$E23C/$E258/
$E278/$E29C already mask IRQ across their ADC transaction.
$E258 waits for CCF; others use fixed delays. TOC4 uses a
fixed delay sufficient for its first ADR1 result in the nominal
E-clock model; it does not wait for all four results. TIC1 starts
its own AN0..AN3 scan at $7B49 and $840E and reads ADR1 at
$7CE8 and $84D0 respectively (verify exact instruction boundary
in disassembly before patching). Earlier selected static
analysis found no CLI on resolved TIC1/TOC4 routes; this is not
a complete proof of peripheral ownership or timer deadlines.

$CA is stored at $AD07 and $CB at $AD17; the separate TIC1
phase consumers at $7B66 and $8944 use limit and threshold,
respectively. An IRQ can observe values from different main
iterations, but no same-consumer paired atomicity requirement
has been established. Do not blindly mask a long lookup.
$8E is updated by TOC4 and read by TIC1; no per-sample
generation tag at those points. Actual age and association
require scheduled peripheral/edge tests. TOC4 compare is
programmed from crank timing and its flag is cleared immediately
after; delayed ISR / expired compare / wraparound behavior
remains open. No claim about physical knock sensitivity,
actual angle, ADC accuracy, or deadline compliance.

Next: full timing/ownership review of TOC1, TIC1 and TOC4,
including pending IRQ after masked sections, stale sample
and timer wrap, and full corrected-image regression.
