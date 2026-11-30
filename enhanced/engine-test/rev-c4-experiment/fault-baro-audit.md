# Fault-mask and BARO reset audit — 2026-12-01

## Current source-only C4 identity

The earlier stack+RTS experiment (SHA-256 f11359929c023378acb88e1abd5ffcea7fb5738f71c182473b66bcbf1286b0f4) is superseded by the fault-mask correction. The exact C3 source ROM remains unchanged.

- Current reconstructed SHA-256: `d60a63c301c489f19cfb78ab09c0bba8d978b885b3c0bd4a61091d1adb1b0612`.
- Source SHA-256: `3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b`.
- Length 60,928 bytes. 147 changed bytes versus C3 including checksum $33.
- 145 calibration-manifest ranges untouched; normal command guard bytes $FF76-$FFA0 and vectors unchanged. No additional global RAM.
- No BIN/XDF distributed, no CI, no engine approval.

## Critical fault invalidation defect inherited from C3

Actual original CheckRegime at $DEDA has `12 58 A0 0A` at $DEE1
(BRSET <$58,#$A0,DirtyMark). On HC11 BRSET branches only when
ALL selected bits are set, not if ANY is set. Reference:
[M68HC11E Series Programming Reference Guide](https://www.nxp.com/docs/en/reference-manual/M68HC11ERG.pdf),
Bit Manipulation Branches. The repository opcode_verify.py correctly
implements both branch conditions; the bug is in firmware.

For valid vacuum and READY state $41, an isolated $20 or $80 fault
does not invalidate the existing publication. The command guard
does block while either bit is present. If the flag clears before
a new calculation, the old READY remains usable. In a synthetic
fault observation at CheckRegime then clearance before another
modifier pass, this allows a fresh command without a fresh
calculation. This is a demonstrated selected-state defect, not
a claim about the frequency of physical transient faults.

Fix: change to BRCLR #$A0 over an unconditional branch to DirtyMark.
Move internal targets by two bytes into existing FF padding.
Keep DirtyMap $DED7 and CheckRegime $DEDA unchanged; no additional
global RAM and no change to the command guard.

## Executed actual selected-opcode tests

Independent JavaScript instruction model using exact ROM bytes:
8 state flag combinations, 11 MAP counts, 4 BARO counts, all
256 values of fault byte $58, giving 90,112 cases per image.
Each case executes actual CheckRegime and guard, including a
synthetic clearing of the fault byte before the next guard call.

| Check | Previous C4 | Corrected C4 |
|---|---:|---:|
| Wrong dirty/ready result | 16,000 | 0 |
| Command permitted after observed fault clears without a fresh calculation | 6,400 | 0 |
| Fresh command with either fault bit still set | 0 | 0 |

Example: MAP=220, BARO=244, flags=$41. $20 or $80 alone
previously leaves flags $41; now flags $21. Both set ($A0)
already invalidated before the fix. No fault leaves $41.
The selected synthetic state set includes combinations not
claimed reachable in ordinary operation. The fault-clear sequence
is explicitly synthetic, not full crank or physical fault delivery.
Python reproduction: verify_faults.py (not independently executed).

## Reset and BARO trust

Exact C3/C4 unchanged BARO routines:
- $E864 key-on sample check clears $0466, checks ADC limits
  $CEC6/$CEC7, converts through $B4E0 and requires the result
  within BARO limits $CADF/$CADE; valid flag set to 1.
- $E88F EnhancedBaroInit accepts valid pressure or clears flags
  and uses fallback $CAE0.
- $E8B0 ResetGuard invokes initialization, resets $CB to FF,
  rejects $0003 word AAA5 or nonzero recorded trap byte $0000.
  $DCC8 also resets $0467 to zero.
- OEM reset clears external working RAM, and copies the warm
  signature from Temp3 to $0003; a nonmatching RAM checksum
  does not prove that the engine has stopped.

Actual ROM profile: gain 660/256, signed offset -1028/256
in pressure counts, clipped to 0..621. ADC limits 15 inclusive,
246 exclusive. BARO accepted 130..255 counts, fallback 211.
Independent selected-opcode execution of key-on check, pure
conversion and ResetGuard for every ADC code, three signatures
(0, AAA5, 1234), four trap states and five preexisting flag values.

| Check | Result |
|---|---:|
| Cases | 15,360 |
| Deviations from current implemented logic | 0 |
| ADC codes accepted for a cold/no-recorded-trap fixture | 49 |
| Accepted ADC interval | 52..100 |
| Accepted converted counts | 130..253 |
| Trusted BARO with AAA5 signature | 0 |
| Trusted BARO with nonzero recorded trap | 0 |

The conversion is independently cross-checked for every raw
ADC against floor((660*ADC-1028)/256) saturated 0..621.
Example: ADC 80 -> pressure 202 -> valid if no warm/trap marker.
There is NO independent evidence that the manifold has equilibrated
to atmospheric pressure. A reset or power interruption while
rotating, without retained signature or trap marker, can pass
exactly the same range check. This is an observational ambiguity,
not a software arithmetic mismatch. A cold-marker fixture alone
does not establish a physically stationary engine.

No change to BARO trust algorithm in this revision. Before release,
design a qualified atmospheric acquisition using observed stationary
period and pressure stabilization or independent barometric input;
determine real sensor calibration, dwell, power-loss and restart
behavior on hardware. Do not invent an atmospheric reading or
mark fallback as trusted. Audit inherited TST $0466 at $DBF4,
$DF06 and $FEB7; with additional state bits this is not equivalent
to explicit bit-0 validity. No proof yet that such a nonzero-invalid
state is reachable under normal transitions; treat as hardening,
not an independently reproduced operational defect.

Python reproduction: verify_baro.py (not independently executed).

## Absolute interior edge scan

Raw whole-ROM byte-pattern scan of external JSR/JMP into patch
windows: prior 13 C2 hook windows had five true erased RTS edges;
12 C3 windows have two expected rebinding edges ($DF2F/$DF36 to
old feedback labels); 17 current C4 patch windows have four
old C3 interior references (all re-bound or unchanged at valid
entry). Current image has 11 external absolute interior entries,
all expected RPM/MAP/commit stubs ($FFC7/$FFCE, $FE16/$FE1D/$FE24,
$FF49, $FF34, $FE2B/$FE32). No raw external absolute JSR/JMP into
the interior of the new $DEDA-$DEF7 block. This is not a complete
decoder or relative/indexed/pointer-table reachability proof.

## Validation status

Earlier stack, return and timing measurements are historical tests
of the prior SHA. The new branch has been verified by the selected
fault-state suite, the unchanged BARO routines by the reset suite,
and exact image identity/calibration/guard/vector checks.
The entire Python suite, actual interrupt scheduling, whole-system
stack/WCET, full relative/indirect incoming-edge audit and real
hardware remain open. Positive-gauge injector lockout unchanged.
