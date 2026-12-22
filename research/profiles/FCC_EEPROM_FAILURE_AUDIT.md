# FCC EEPROM failure, retry and interrupted queue — 2026-12-04

Research ID FCC-HC11/5007033/EEPROM-FAILURE-01. Nonoverlapping follow-up to [SHUTDOWN-EEPROM-02](FCC_C4_SHUTDOWN_DELTA.md). Do not repeat success matrix (106496 cases) or the other agent's [O2 rekey](FCC_C4_HEATER_REKEY.md). This work concerns EEPROM failure/diagnostic queue and reset loss only.

## Scope and method

Fetched published C3 5007033-FCC-Enhanced-Alpha-RevC3-BENCH.bin (blob f17b24f3143d2059c68738b288a9c0f76b04d8e5, SHA256 3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b as verified in preceding research). Used existing bench HC11 CPU, not a second emulator; actual 69AF and fault helper instructions, EEPROM address window excluded from ROM chunks. Source audit: FCC src/code/16_misc_services.asm, 15_fault_monitors.asm, 22_reset_init.asm, 13_drb_sci_diag.asm, src/cal/5007033.asm, src/inc/ram.inc. Writer core previously byte-matched to C4, but this session's complete fault-helper/boot execution is C3 only; do not label as a whole composite replay. No CI or hardware; no actual EEPROM programming, erase voltage, pulse duration, power-loss physics or concurrent accepted IRQ model.

## Failure policy

PPROG saved in B, cleared before comparison. If target equals requested byte, clear pending. If not equal and previous PPROG<3, start/retry operation. PPROG=3 (program) failure goes to 69E1. Previous erase-mode PPROG>3 with readback FF takes the programming fallback directly, without maturing fault. Otherwise 69E1 tests RAM59 bit2: if already set, abandon the request (6A0D); else call ThrowNonCriticalError for descriptor 31 0A 63 83 02 07 00 00. Carry clear retries, carry set sets RAM59.2 and clears pending. Bitmap RAM13C.1 and fault-list index31 correspond to flash code63. The maturing helper uses two shared slots54/55 and counters56/57; CMPB count then BCS means count must exceed descriptor 0A, i.e. 11 failed observations from zero. No per-request retry bound independent of shared DTC availability. Source CODE5a0c also sets RAM59.2 after a mature Link code53_a; therefore this bit cannot be attributed uniquely to EEPROM failure. Seeded shared bit fixture demonstrates effect, not a full natural Link fault chronology.

## Actual selected failure traces

48 fixtures: four old/desired pairs FF→00,00→FF,00→A5,55→51; four synthetic peripheral responses (no change, erased-only on erase enable, partial response, success on third enable); three DTC states (empty, both slots occupied with other descriptors, shared bit already set). At most16 even writer calls per fixture. All execute without emulator error. Programming callbacks capture latch and enable, modify EEPROM only according to explicit fixture; no hardware claim.

Representative actual traces:
- Persistent FF→00 or 00→FF mismatch, empty slots: 11 program/erase enables, 12 calls total, pending cleared on 11th failed comparison, 59.2 and 13C.1 set, countdown1. No successful byte change.
- Persistent mismatch with both slots occupied: all 16 calls continue, 16 enables, pending1 and countdown3, no CODE63 bitmap. This is a conditional retry-liveness problem, not proof of indefinite physical shutdown; ordinary slot release and competing diagnostics not executed.
- Shared 59.2 already set: first failed program comparison abandons after one enable/two calls, no new CODE63 bitmap, countdown1. Erase-only FF fallback can permit one additional program enable before abandonment. Equal requested/readback value always completes first.
- Erase-only response 00→A5: first erase produces FF; next call launches program-only without fault count; persistent program failure with empty slots eventually exits after 12 enables/13 calls.
- Success on third enable: empty/occupied slots complete in four calls and no DTC63; two prior failed comparisons can leave maturing count2 in empty-slot case (successful compare does not explicitly clear the fault slot). Already-set flag can abandon before third enable.

## Actual interrupted-writer / reset traces

72 fixtures: two old/desired pairs (FF→00,00→A5), four cut points (after PPROG mode before latch, after latch before enable, after enable, after next writer comparison), three synthetic EEPROM outcomes (unchanged, torn, complete), three reset entries (normal invalid checksum cold; normal valid checksum warm; COP vector with AAA5 marker warm). Fresh CPU copies only selected retained RAM and EEPROM bytes, initializes peripheral state. Warm marker explicitly seeded for branch isolation, not a claim normal key-off can publish a sum during programming. Actual writer instructions stepped to cut, actual reset to first Main 9280 with existing synthetic ADC fixture and instruction-count TCNT; no arithmetic override. EEPROM at B680 chosen outside reviewed normal fixed producer offsets, to avoid unrelated config changes. For pre-enable cuts no synthetic commit. For after-compare cuts, firmware may already have launched a retry.

72/72 reached selected boundary and subsequent Main. 72/72 preserved the byte present at cut, including torn values. 72/72 cleared pending and both queue bytes CF/D0; 66/72 still had pending before reset (six had already completed). Thus the request is lost on reset even if checksum-valid or marker-valid retained RAM survives. EEPROM is not included in the additive retained-RAM checksum, and queue 72/CF/D0 lies in the warm-clear range37..FF. A successful warm boot therefore does not establish EEPROM consistency or replay the write. Actual reset PPROG=0 observed in example; no physical brownout semantics. Synthetic outcomes are not probabilities, nor an exhaustive EEPROM failure model.

## Engineering implications and remaining work

Preserve this evidence as failure-path qualification, separate from successful commit matrix and heater work. Before any algorithm change: inspect DTC slot reclamation and shared59.2 lifecycle, verify whole composite fault helper and active diagnostic interleavings, actual EEPROM power-cut/partial-bit distribution and multi-byte producer consistency, decide whether bounded retry and persistent transaction marker are necessary. No new firmware patch or calibration. O2 heater progression remains assigned to the other agent; don't rerun their tests. COP/heartbeat and strict MAP/IRQ replay still open.
