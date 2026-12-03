# Integrated IRQ budget / COP / main pacing — 2026-12-03

Scope: JS cores executed, no independent Node CLI, full main instruction
trace, hardware measurement or CI requested. No firmware modification.

## Corrected interrupt priority and COP anchors

NXP M68HC11E rev5.1 pp80–81,85–87:
https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf
OPTION=B9 selects CR=01, timeout 2^17 E cycles (65.536ms at 2MHz)
with +0..2^15 E cycles tolerance. CONFIG.NOCOP must be clear on actual
device; not verified. COP reset is not a maskable IRQ.
Reset/trap writes HPRIO=22 (PAI promoted). InitPeripheralRegisters
672B, called every MainSubLoop before CLI, writes HPRIO=2B at 6745
(OC1 promoted). Prior report labeling this routine service-only was
incorrect. HPRIO PSEL writable only while CCR.I=1; actual state at
first and subsequent writes needs a full trace (reset code itself has
no explicit CLI after SEI, callees not exhaustively qualified).
Default relevant order IC1>IC2>IC3>OC1>OC3>OC4>OC5>TOF>PAOV>PAI.
Promote one source, keep remainder in order. Prior dynamic model had
IC3 behind OC1/OC4 even in PAI-promoted variant, incorrect. New model
corrects ordering; not directly comparable to old percentages.
No priority change to firmware.

MainSubLoop 92D9 calls initialization, CLI, LDD 55AA, STAA COPRST
92E0, STAB 92E3, toggles IODev0409. Further ResetCOPTimer within
MainSubLoop and beginning all eight subloops.
FBD5 helper exact selected byte signature; 105 E cycles incl RTS,
not JSR; heartbeat low +10, COP 55 +88 / AA +94, high +100.
P0 7AC8..7AD4 conditionally calls FBD5 for EngineRpm_HB>AC.
From local P0 entry to AA =114 cycles, not absolute vector offset.
If nominal HB=floor(RPM/32), threshold 5536rpm; actual quantization
and phase state matter. Thus internal and external watchdog can be
fed by crank ISR even with stalled main. Main/P0 interleaving of
COP 55/AA and heartbeat edges remains unqualified. External watchdog
timeout/edge requirement unknown; do not infer from internal COP.

## Main pacing arithmetic

verify_main_pacing_cop.mjs (e7c6f09da6cc846e48c755d7f84adb353c7d7864).
Actual byte anchors 92A1..92C6, FBD5..FBF1, 7AC8..7AD3, 6740.
Pacing uses 8-bit TCNT high byte and signed N flag, slot increment 15
hex =21 high-byte increments=21504 E cycles=10.752ms at /4 and 2MHz.
65536 target/now combinations, zero disagreement with modular oracle.
For lateness 1..128 high-byte increments, chooses now as new base,
does not wait (assuming initial now stays constant until wait).
For lateness 129..255 (32512 combinations) treats old target as future,
and can wait 2..128 high-byte increments (up to 65.536ms) even though
deadline already passed. Exact target equality waits one increment.
Lateness beyond one high-byte revolution aliases again; LoopTimeLast
can underreport. No true real-time trajectory, actual wait instruction
sampling or watchdog reset verified. Signed half-range is 65.536ms;
first aliased integer bucket 66.048ms. Model assumes timer tick
sample at initial comparison same as first wait check.
This is OEM behavior, not introduced by C4.

## Integrated event sensitivity

model_irq_budget_cop.mjs (f997918a1e3bd5aa9b84e8bf6e9fea65ced2b5d3).
288 scenarios x192 rise stimuli=55296, 48 groups, 5500/6600,
two assumed widths, three OC1 offsets, two cam offsets, two priorities,
with/without synthetic auxiliary sources. Fixed IC3 arm=100 prior
synthetic local offsets retained; no full vector write scheduling.
Light OC1=480 synthetic, normal=2124 historical stress envelope,
DTC-C one third OC1=3926. Normal name refers to non-DTC stress,
NOT normal measured engine. Aux alternating OC3/5 once per group,
IC2 100Hz, PAOV 20Hz deliberately synthetic forced arrivals, no actual
coil mask/rearm/pin state or PAOVI gate in this auxiliary workload
profile. Costs 151/512/46 E cycles, one-bit pending and W1C
21/500/34, priority ordering corrected. PAI/OC4 prior synthetic
clear timing unchanged. Main not executed; main-available counts
idle CPU cycles, no main COP writes in model. P0 kick conditional on
rpm=6600 and preassigned phase0 at +250, NOT actual opcode offset.
No real COP expiry stops simulation; compare against nominal threshold
only. No actual loss of synchronization, guard or actuator sequence.

| RPM | Priority | Profile | Main available off/on % | Max no-main gap with aux ms | P0-only max kick gap with aux ms |
|---|---|---|---:|---:|---:|
|5500|PAI|light|24.33/20.38|4.510|no kicks modeled|
|5500|OC1|light|25.70/21.63|4.4185|no kicks modeled|
|6600|PAI|light|9.67/6.43|5.7425|4.6385|
|6600|OC1|light|9.87/5.58|5.7425|4.5715|
|5500|PAI|stress|2.01/0.34|261.818|no kicks modeled|
|5500|OC1|stress|2.31/0.44|261.818|no kicks modeled|
|6600|PAI|stress|0.80/0.25|218.182|9.1965|
|6600|OC1|stress|0.28/0.25|218.182|13.6885|

At 6600 stress with aux, all 12 per priority no-main gaps reach
nominal COP minimum, but modeled P0-only gap below it. At 5500
stress with aux 9/12 PAI, 6/12 OC1 no-main gap >= COP min;
P0 kick disabled in model, no main kicks simulated. These are
envelope stress witnesses, not a reset prediction or actual COP margin.
A gap at horizon may be censored. Need exact main work required,
not only available cycles. Light profiles all 48 cases with/without
aux for each rpm across priorities have no IC1 losses; stress often
loses captures, preassigned phase remains artificial. Auxiliary
coalescence not physically measured. No claim of improvements.

## Next
Build concrete main path CPU trace to COP checkpoints, subloop
scheduler and masked regions, actual P0 entry offset and reentrancy.
Qualify HPRIO write I state and full dynamic peripheral scheduling,
actual waveform/aux rates and main loop pacing beyond half-range.
Keep prior model for history; do not use its wrong IC3 priority as
physical evidence. No guard/priority/watchdog patch; no ROM/OEM/
calibration change, no release or BIN/XDF, no CI requested. DTC
producer/packet, latest regression and hardware validation open;
AIS/RPM rounding separate.
