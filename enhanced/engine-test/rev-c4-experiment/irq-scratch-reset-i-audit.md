# IRQ direct scratch inventory and reset I-state — 2026-12-04

Scope: selected machine-code CFG on reconstructed C4+DTC+temperature
sentinel, old-byte checks and checksum adjusted. JS core executed;
no independent hash/Node CLI/full CPU trace/hardware/CI. No firmware
or original-source changes. Uses inherited decoder; structural
branch reachability, not a cycle or memory alias proof.

## IRQ inventory
audit_irq_scratch_reset_i.mjs (63ba0ba85f762fab418de56ced4067e070225ac5).
10 normal timer/pulse accumulator vectors FFDA/FFDC/FFDE/FFE0/
FFE2/FFE4/FFE8/FFEA/FFEC/FFEE. Unexpected trap vectors excluded
from normal ISR return graph. TIC1 7AC4 indexed call resolved by
byte-anchored B&3, table 78E4, four phases 7AC8/7DD3/8275/83E4.
Direct graph includes both branch successors and direct calls;
call continuation included without claiming actual return.
| root | graph nodes | indexed write sites | unresolved |
|---|---:|---:|---|
|PAI 78EC|48|1|none|
|PAOV 7956|6|1|none|
|TOF 797D|8|1|none|
|OC5 AC6F|37|4|none|
|OC4 AE1D|15|1|none|
|OC3 AC21|37|4|none|
|OC1 1219|830|67|1AC4 indexed jump|
|IC3 7965|10|2|none|
|IC2 AFFA|170|0|none|
|IC1 798E|2572|124|B47A/B490/B4A1 indexed calls|

No direct writes overlapping F4..F8 in explored normal IRQ
graph. This does NOT exclude indexed aliases, unresolved
targets, nonlocal transfers, or ISR interleavings. Phase-specific
nodes 735/363/370/1495; P0 direct COP writes FBE4/FBE9.
Three direct CrankFaultRequests BSET writers 7DAC mask80, 8921 mask08,
8926 mask01, consistent with prior mask89 sensitivity result.
Do not assume only these writers until indexed alias and
remaining target resolution. 5C2F Temp3/4 lifetime not closed.
OC1 1AC4 dispatcher uses B=RAM[0486], doubled into 1AC6;
table extent and actual input state not yet qualified. B47A
family prior known B4A8/B4AC arithmetic targets, need prove
incoming Y and add to inventory rather than assume.

Direct mask instruction inventory: OC1 SEI 131E/1402, no
direct CLI on explored graph. P0 SEI FEE0 / CLI FEEF from
C4 error-reset tail FED8 (TPA/PSHA before SEI, BITA #10
and BNE skips CLI on entry I=1). Thus reachable CLI opcode
alone does not prove nested interrupt delivery; branch/I
correlation needed. Other explored normal vectors no direct
mask instructions. No proof of all nested paths or stack ABI.

## Reset I-state and HPRIO
Call/return-sensitive state exploration from 8DEB with I=1;
1909 states, no unresolved transfer, end at 92BD I=0 only.
Observed SEI 8DEB, E29C; CLI E2B6 in reset's ADC routine.
This is a selected static graph, not hardware boot trace;
assumes ADC completes, normal returns and decoder correct.
SetupMainLoopCounter 92BD..92C9 contains no mask change and
branches to 9280; MainSubLoop 92D9 calls 672B before CLI 92DC.
Reset writes HPRIO 22 with I=1 (also common trap initialization
writes 22). 672B writes B=2B at 6745 before local CLI.
NXP M68HC11E family datasheet Rev 5.1 pp85-87,
https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf :
PSEL bits writable only with I=1; 2 promotes PAI, B promotes OC1.
Under these hardware rules and absent intervening HPRIO
writer/reset, first 6745 write with I=0 does not change PSEL;
PAI remains promoted. Need actual MCU variant confirmation
and hardware readback, subsequent main entry I-state proof,
complete HPRIO writer inventory. Do not treat OC1 promotion
as guaranteed or change priority speculatively. Previously
modeled PAI vs OC1 scenarios retained; first normal pass
evidence favors PAI. Default order for remaining sources
IC1 > IC2 > IC3 > OC1 > OC2 > OC3 > OC4 > OC5 > TOF >
PAOV > PAI (IRQ/RTI higher, SPI/SCI lower).
Main CPU bounds unchanged; no elapsed COP or 8000 RPM
qualification.

## Next
Resolve 1AC4 and B47A family target provenance and indexed
write aliases; prove normal interrupt stack/context and I-state
at subsequent main entries; qualify actual COP 55/AA and
heartbeat interleavings including P0, then dynamic elapsed
main/IRQ timing and pacing. Keep F sentinel candidate separate
until full regression. No CI, BIN/XDF, calibration, AIS/RPM or
production ROM changes.
