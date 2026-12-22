# FCC Stock S01 — SCI-INTEGRATION-37 shared-clock baseline

2026-12-05. Follow-up to [SCI-TIMING-36](FCC_STOCK_S01_SCI_TIMING.md). Previous polling model, timed SCI model and timer/CPU cores unchanged.

## Method and scope
New attachSci bridge routes SCSR/SCDR byte operations to the fixed-BAUD character SCI model and other accesses to the existing timer device; delegates existing word-bus hooks; advances SCI at the shared CPU instruction-completion boundary and asserts timer/SCI clock equality. This is the existing instruction-boundary access convention, not a sub-cycle bus qualification.

Synthetic HC11 instruction-only fixture with dummy dispatch metadata for the CPU constructor; no stock ROM, diagnostic commands, serial IRQ or external device. Three fixed BAUD settings (01h,12h,22h), both timerOrder clearWins/setWins and wordBus false/true: 12 configurations. No interrupt acceptance in these fixtures. Timer starts with divider 1. Two TX characters and one RX character per configuration; selected timer word read/write; check shared clocks after every instruction, frame duration/order, holding/shift state, read/clear flags, word hook delegation and final timer count.

## Results
| BAUD | Configurations | Final E cycles per configuration | TX frames per configuration |
|---|---:|---:|---:|
|01h|4|646|2|
|12h|4|3846|2|
|22h|4|5126|2|

12/12 configurations, 19224/19224 grouped assertions (19152 per-instruction clock checks, 72 other checks); 24 TX and 12 RX characters. All pass. Exact saved model/test sources fetched and equivalent combined JS execution repeated with identical result; not counted twice. The standalone Node module CLI was not independently launched.

Core blob 5999dce85a74501bb8c99e82fd85ebedbcf558df, timer a30cabead19ac4fc55d1756657acc53db28f42d8, SCI 2a86046bf607bb2b348b8bd9437e3a7e19cf861c. Bridge 79a673fd7045793453dfca70a6cf5a8f0bc709af, test 047229c0f9410ebbdad49693180c62050b2afb23.
[Bridge](../tools/fcc_sci_clock_bridge.mjs) commit a54f0a9d0df423423b42bfcdb84a582e29a74d1b. [Test](../tools/test_fcc_sci_clock_bridge.mjs) commit 0f45f1f71d81d8cbca1e926127124ddeff26d484.

## Limits and next
Fixed BAUD only; register configuration writes are not modeled by the bridge. No SCI IRQ arbitration, dynamic baud changes, full reset lifecycle, actual stock firmware integration, initialization/timeout progression, sub-cycle serial access or physical validation. Selected clock agreement does not establish simultaneous timer/SCI event semantics for all instruction boundaries. Next qualify generic BAUD register behavior and reset lifecycle in isolated model tests before broader stable integration. S01 OPEN. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
