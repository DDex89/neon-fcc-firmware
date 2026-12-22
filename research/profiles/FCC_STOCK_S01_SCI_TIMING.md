# FCC Stock S01 — SCI-TIMING-36 isolated character timing baseline

2026-12-05. Follow-up to DTC-READER-35 [polling baseline](FCC_STOCK_S01_ISO_POLLING.md). Previous polling model remains unchanged.

## Scope and source
Motorola M68HC11E Family Technical Data rev.4, sections 7.8.4–7.8.6, table 7-1: https://manuals.plus/m/dc7622db1dcbb41396a8864a9dca5fde16b32b140002f7589e14f496839de575 .
Classic HC11E 8N1, fixed selected BAUD setting, character-completion timing in E cycles. All 32 classic prescaler/rate settings. Bit length = 16 * prescaler * 2^SCR; character length = 10 bit periods. Separate TX holding and shift registers, TDRE and TC, RX data latch, RDRF, OR (retain unread byte), supplied NF/FE flags, status/data clearing, monotonic time. TX readiness protocol enforced by fail-fast checks. A generic afterCycles hook is exposed; integration with the existing CPU/timer scheduler has not been qualified.

At assumed E=2 MHz: BAUD 12h = 192 E/bit, 1920 E/character; 22h = 256/2560; 01h = 32/320. These are calculated nominal values, not measured ECU timing.

## Results
641 selected assertions across 32 baud settings, all pass. Checks cover divider, frame duration, reset flags, holding and shift register transitions, completion boundaries, ordering, RX readiness, status/data clear sequence, overrun and retained data, supplied NF/FE, invalid event and write handling. Tested pure JS implementation, then fetched exact saved model and test sources and independently executed their combined equivalent logic (same 641 pass). These two executions are not counted as 1282 independent assertions. No ROM, request protocol, diagnostic concurrency or hardware execution in this matrix.

Model blob 2a86046bf607bb2b348b8bd9437e3a7e19cf861c, test blob 5ed910a120eee34934bbd1b224d7f3d564e27341. [Model](../tools/fcc_sci_timed_model.mjs), commit 864ef893b352291133c8e5e00f2d5f643d83589e. [Regression](../tools/test_fcc_sci_timed_model.mjs), commit 15e628cd58bad8cceb209cadfcef1b80a50fb0b5. Standalone Node CLI and wider regression not launched.

## Limits and next
Character-level abstraction, immediate TX shift start at modeled boundary, not sub-bit sampling. No IDLE detection, SCI IRQ, SCCR enable/wakeup/break, 9-bit mode, E20 extension, dynamic BAUD, electrical echo, real line or asynchronous register-access race qualification. RX errors are supplied fixtures, not noise/stop-bit waveform simulation. Strict invalid writes are model guards rather than a claim of physical behavior. Next validate hook composition against CPU/timer clock and ordinary stable initialization/timeout behavior; hardware calibration remains separate. S01 OPEN. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes.
