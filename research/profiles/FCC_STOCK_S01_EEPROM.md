# FCC Stock S01 — EEPROM writer, failed writes and interrupted reset

2026-12-04 · FCC-stock/S01/EEPROM-02 · Stock B4CC only

## Identity and ownership

Exact stock 5007033 and 5269718 reconstructed in memory via the existing restoreStock method, as independently SHA-256 verified in FCC-stock/S01/SHUTDOWN-01. Reused the same fetched Enhanced-255 inputs and stock restoration; no new image file emitted. Stock identities:
- 5007033: 12182bc24d611152e1d17195b11808677e1e73f528f8f4b8c4f97b3018c3bdc6
- 5269718: db0b88190e14bdb86be18f655cd4b49d87675876aeb89dabfd47410c5669bab7

Both $69AF–$6A21 writer byte ranges compared identical. Source revision d6114294fd037ed598b576d93179fe294b706615. Previous C3/C4 evidence used only as methodological input, not counted here. Separate stock-first S01 scope. Source owner neon-fcc-firmware, execution evidence owner ECU-Test-Bench.

## Success matrix

Each ROM: 65,536 old/new byte pairs at offset $12 with continuation clear and countdown 2; plus all 256 offsets × four old values (00/FF/A5/5A) × four new values × two continuation states × five countdown values (0–4). The two matrices contain overlapping input tuples; counts describe executed fixtures, not unique tuples. Each case executes real writer instructions through completion, with intermediate odd-pass checks.

Synthetic EEPROM bus: PPROG=02/16 captures target byte and mode; enable 03 programs by bitwise AND, enable 17 erases to FF. Erase and program deliberately separate; no immediate target commit on erase. Readback on subsequent even call, odd call leaves pending operation untouched. Writes to PPROG and target latch checked exactly, along with final byte, queue payload, pending/continuation, countdown, and fault state. No physical programming-time, voltage, or endurance model.

| Metric | Per ROM | Both ROMs |
|---|---:|---:|
| Fixtures | 106496 | 212992 |
| Grouped assertions | 1085824 | 2171648 |
| Already equal | 10496 | 20992 |
| Program only | 19105 | 38210 |
| Erase only | 7935 | 15870 |
| Erase then program | 68960 | 137920 |
| Synthetic enable operations | 164960 | 329920 |
| Mismatches | 0 | 0 |

Countdown: nonzero values below 3 rise to 3; completion reduces 3 to 1 only if continuation bit clear. Continuation preserves the hold; zero remains zero. Pending clears after matching readback; CF/D0 retain payload until later producer/reset. EEPROM target domain B600–B6FF is proved for writer byte index, not producer authorization.

## Failures

48 fixtures per ROM: four old/new pairs FF→00, 00→FF, 00→A5, 55→51; four synthetic responses (no change, erase only, partial, working operations from third enable onward); three initial DTC states (empty, occupied IDs 2/3, pre-set 59.2). Partial model: erase OR 0F, program AND (desired OR 1). Some partial fixture values already satisfy target. Maximum 16 even writer calls. All 48 paired traces identical across both ROMs. Per ROM: 10 pending after limit, 10 DTC63 set, 14 final target matched. Counts overlap; not probabilities.

Permanent mismatch with empty DTC slots: 11 failed comparisons, 12 calls, pending cleared, DTC63 bitmap 13C.1 set and shared 59.2 set, countdown 1. With occupied slots, selected persistent failures continue to 16 enables, countdown 3; not proof of unbounded retry in ordinary Main. A pre-set 59.2 can abandon after first failed compare; successful erase may first permit a programming-only retry. Erase-only 00→A5 leaves FF, 12 enables/13 calls in empty-slot fixture. Recovery from third enable for erase+program can require fourth enable (three erases then program). Successful final comparison need not erase the earlier DTC maturation counter. Existing Enhanced DTC lifecycle findings remain separate until stock full producer/aging sequence.

## Interrupted writer / reset

72 fixtures per ROM: 2 pairs (FF→00, 00→A5), 4 cut boundaries (before latch, after latch, after first enable, after next writer comparison), 3 synthetic outcomes (unchanged, partial, complete), 3 reset entries (normal invalid checksum cold, normal valid checksum warm, COP vector with AAA5 marker). Each initial mutable EEPROM seeded from dump; selected target B680. Copy retained RAM 0000–03FF and EEPROM bytes into fresh CPU; reset peripherals. Explicitly set marker/checksum for selected branch, not a natural power-down save. Actual RESET/COP vector instructions run to first Main $9280 with existing synthetic ADC and TCNT, no FDIV override.

Both ROMs: 144/144 cut-and-restart fixtures, 864 grouped assertions, zero mismatch. 138 pending at cut; all 144 clear pending, CF and D0 after restart. All preserve exact EEPROM value at cut, including 01/0F/FF intermediate values. Cold clears seeded adaptive cell, warm and COP marker retain it. Return SP04FF, I=0, PPROG=0 in all. Per ROM 24 cold, 24 warm, 24 COP. This demonstrates queue loss and EEPROM outside retained RAM checksum, not physical durability or actual watchdog expiry. New CPU copies EEPROM by fixture construction; reset code does not overwrite tested byte. Warm marker seeded, not claim ordinary shutdown can publish checksum during programming.

## Reproduction and limits

Success/failure wrapper tools/probe_fcc_stock_s01_eeprom.mjs (c8347960516bd518805bb9f58832464924b6d5e2). Test cores executed in-session; saved CLI not independently run. Cut/reset fixture executed in-session, not yet saved as standalone runner. No firmware, calibration, hardware, CI or deployed BIN changes. Stock S01 remains open: scheduled EMR on B559/B4F3/B4C2, stock multi-byte producers and queue/DTC aging integrated with key-off, qualified heater shutdown, accepted IRQ/device timing and physical interrupted-write durability. Enhanced O2 deferred.
