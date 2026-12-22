# FCC OC1 ISO / DRB / AIS / Link audit

2026-12-04. Audit-first; no firmware changes or optimization overlays. Source d322ceee4a41ec57bca722f584c855d30ba1738c and pinned Enhanced-255 SHA256 21fdfde7c2b132a1f12ebc8deea5e308bb8ba3d4fc9b1619fe488ae1202603cf. External findings from FCC ca9687e893cbeff5df0884f5c4cd1672d340a124, separate C3-derived C4/DTC/sentinel candidate identities; not reproduced here. 

## ISO state dispatch

$1ABA reads $0486, doubles byte index, reads word table $1AC6 and indirect JMP. 18 entries checked against original source and pinned binary. The state graph below is normal handler successor set from source; no proof of all external state writers or predicates. $0485 countdown is driven by OC1 visits, $048D timeout by SubLoopA $1E0E: two distinct timebases, not fixed elapsed time under starvation. State 17 continuation decrements index then jumps to $1DB2 which rebuilds response and increments index back; no additional caller frame. RX first byte $048E, pointer $0487; append through $0494; transmit pointers $0489/$048B. Invalid state index has no local bound check; normal reachability must be established separately.

| Index | Target | Normal next indices |
|---|---|---|
| 0 | $1B32 | 0, 1 |
| 1 | $1B77 | 0, 1, 2 |
| 2 | $1BAF | 0, 2, 3 |
| 3 | $1BF1 | 0, 3, 4 |
| 4 | $1C54 | 4, 5 |
| 5 | $1C5D | 6 |
| 6 | $1C8B | 6, 7 |
| 7 | $1C94 | 8 |
| 8 | $1CA8 | 8, 9 |
| 9 | $1CB1 | 10 |
| 10 | $1CC5 | 10, 11 |
| 11 | $1CD9 | 0, 11, 12 |
| 12 | $1D06 | 12, 13 |
| 13 | $1D0F | 14 |
| 14 | $1D24 | 14, 15 |
| 15 | $1D38 | 0, 15, 16 |
| 16 | $1D66 | 0, 15, 16, 17 |
| 17 | $1DC3 | 14, 17 |

## DRB and correction to $043C consumer audit

DRBII $144B checks serial mode D5.7 and SCSR, error/ready branches, direct low-page or FASTDA/FASTDAX lookup. FASTDA count at $D422=95; all 95 table words and all 256 raw FASTDAX index words from $E026 scanned, no $043C target (raw scan not valid-selector proof). DRBIII $1532 direct branch (74.6 clear) combines $049C high byte and incoming B low byte, reads 0,X at $153A path and stores $049D; actual selected instruction suffix at $1532 with $049C=04/B=3C reads $043C and returns B to transmit tail $1560. Special DRB RAM command $52E4 sets X=$0438, $5303 adds D3 offset and stores D4: offset 4 writes $043C. Executed all 256 byte values for each suffix; 512 cases, 1536 checks passed. No complete serial command state, SCI timing or diagnostic write on hardware. These are conditional indirect diagnostic accesses; previous two direct readers remain correct, but not the entire access inventory. The generic RAM writer can address other live bytes; do not claim global RAM isolation or enable special diagnostics in a running engine. No changes to firmware.

## AIS / Link path and shared data

$1563 AIS update gated by EA.4, heater flags 0113.2/0114.2, BatteryVolts and key-on countdown; compare current/desired position, direction CCDFlags5.0, step delay, AISCounterIndex low two bits select four commands at $1200. $15ED stores command, reloads X=REGS, expects Y=0400. 0403.0 set exits via $16AF. Otherwise EA.5 Frame C first, then IC1F at $1608 (pending selects short), EA.7 and EB&82=0 selects CCD, EA.6 register frame, default short. All exit through $16AF re-enable OC1 and RTI, LinkError $1961 counts retries and toggles 0409.3 on zero; SubLoopD $1984 writes retry counter=5. Frame C/CCD/register checksum reuse $FD, in addition to VSS scratch FD/FE and injector mask. Link readiness 0400.3 and strobe 0402.3, physical protocol still unqualified. No fixed wait cost inferred without correlated path evidence.

## Imported FCC findings (not independently executed here)

- [large-irq-index-iso-y-audit.md](https://github.com/DDex89/neon-fcc-firmware/blob/ca9687e893cbeff5df0884f5c4cd1672d340a124/enhanced/engine-test/rev-c4-experiment/large-irq-index-iso-y-audit.md)
- [iso-y-reload-stack-buffer-audit.md](https://github.com/DDex89/neon-fcc-firmware/blob/ca9687e893cbeff5df0884f5c4cd1672d340a124/enhanced/engine-test/rev-c4-experiment/iso-y-reload-stack-buffer-audit.md)
- [toc1-correlated-ccd-audit.md](https://github.com/DDex89/neon-fcc-firmware/blob/ca9687e893cbeff5df0884f5c4cd1672d340a124/enhanced/engine-test/rev-c4-experiment/toc1-correlated-ccd-audit.md)
- [frame-c-ic3-tof-audit.md](https://github.com/DDex89/neon-fcc-firmware/blob/ca9687e893cbeff5df0884f5c4cd1672d340a124/enhanced/engine-test/rev-c4-experiment/frame-c-ic3-tof-audit.md)
- [iso-dtc-publication-audit.md](https://github.com/DDex89/neon-fcc-firmware/blob/ca9687e893cbeff5df0884f5c4cd1672d340a124/enhanced/engine-test/rev-c4-experiment/iso-dtc-publication-audit.md)
- [ais-start-delay-audit.md](https://github.com/DDex89/neon-fcc-firmware/blob/ca9687e893cbeff5df0884f5c4cd1672d340a124/enhanced/engine-test/rev-c4-experiment/ais-start-delay-audit.md)

- Unpatched selected service03 returns Y pointing at DTC table; AIS tail may read/write ROM range instead of companion IO (46 conditional witnesses). Candidate reload report conditionally qualifies 81/81 OC1 indexed writes and 123/124 TIC1 sites on its own modified image, not baseline. No candidate application authorized. Remaining 8041 pointer lifetime and global stack/alias proof distinct from local range checks.
- Correlated CCD CFG estimates selected even-phase wait paths 3897/3958 E vs earliest next compare 3839 E. Ready profiles below that threshold; abstract maxima, not measured whole-handler timing. Frame C precedes capture gate, distinct profile; don't assume pending IC1 prevents every long transfer.
- DTC count/bitmap publication window $5BA4..5BA9 (8 E clocks selected), 52976 selected synthetic cases of which 51402 omit newly added code on continuation; not occurrence probability. AIS delay $B0 and $71 race source-reported, keep as candidate pending baseline integration. 

## Open

Full DRB protocol and table selector provenance, ISO checksum/response state and asynchronous writers, actual Y lifetime on pinned baseline, external companion state, all $FD/FE liveness, TMSK and IRQ interactions, stack and timing. Next audit reset/initialization/retained RAM and shutdown state map, then CKP phases. No new behavior changes, CI, Node CLI or hardware. FDIV/8000 active fuel after full audit only.
