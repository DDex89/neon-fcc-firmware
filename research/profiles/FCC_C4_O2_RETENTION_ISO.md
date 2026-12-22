# FCC C4 O2 result retention and ISO publication — 2026-12-04

Research ID FCC-C4/5007033/O2-RETENTION-ISO-01. Continue active O2 node only; [state-machine evidence](FCC_C4_HEATER_STATES.md), [rekey evidence](FCC_C4_HEATER_REKEY.md), [reset delta](FCC_C4_RESET_DELTA.md) reused. Registry checked: newer EEPROM lifecycle and CPU16 GPT/Q4 studies are separate, no duplicate work. Composite SHA256 81166be772a3835f734412d059c1578199bce5b3bbf25b17e0ec660ce7cbbe13 previously established, reconstructed with old-byte checks, saved CLI requires SHA. Executed JS cores of existing CPU/device, no independent current hash/standalone CLI, no hardware/CI or changes to executable firmware.

## Heater result round-trip

[probe_fcc_c4_heater_retained.mjs](../tools/probe_fcc_c4_heater_retained.mjs), commit ea66e54a7ffee6145780ba3838708069e1cbfb4f. Extends previous state progression with entry FB30 through actual save FB8B/FBB6, Reset, E8EA, first Main9280. Three channel masks x two pending seeds x four outcomes =24. Synthetic ADC/ACK, key-on at97D2, counter compression as previous suite; state5 timeout naturally takes 30 cooling sample decisions with compressed intervening count-only periods. No accepted IRQ, COP expiry or real power cycling. 24/24 reached Main, SP04FF I=0, independent RAM sum matches, no ADC early reads/aborts. E8EA entered once in each case. All observed status outcomes match saved runner assertions (equivalent core executed; saved CLI not launched).

| Outcome | Active status after heater | Saved and boot active status, pending clear/set |
|---|---|---|
| pass | C4/D4 | C0/D0 |
| cooling timeout | CC/DD | C8/D9 |
| baseline reject | 84/94 | 80/90 |
| heating timeout with no heated channel | 84/94 | 80/90 |

Inactive status04 during qualified test ->00 at save ->80 at boot (both descriptors enabled). Bit2 cleared before checksum. E8EA preserves completed/failure when bit6 set; does not turn pass with pending into healed code. Seeded pending is not proof of natural prior producer. All 24 saved and boot fault bytes0135..0148 remain zero; this does not prove every DTC storage domain unchanged or absence after further Main execution. No new P0135/P0141 publication observed through first Main. D9 preserves request bit0 despite reset. Source scheduler E9C5 dormant in B4CC, not enabled in experiment. Do not conflate status request with DTC count or actual code.

## ISO response publication boundary

[probe_fcc_c4_o2_iso_publication.mjs](../tools/probe_fcc_c4_o2_iso_publication.mjs), commit 1032bb7303268a200e906d9921f13f47128ca1dd. Direct handlers through actual ROM PID table1AEA, response header seeded, execute checksum tail1F17; not serial reception/transmission or actual sensor producers.

- PID01 target21F4, 1920 cases (8 upstream statuses x8 downstream x5 DTC counts x2 MIL x3 readiness). Byte A is count010D OR MIL011A.7 only when count nonzero; B/C=B81F/B820; D=0100. No direct dependency on0113/0114. Calibration default B820=E1; actual update of readiness requires its producer, not inferred from a test completed bit.
- PID14 target22F0, upstream008D; PID15 target231D, downstream016F. Exhaustive 256 voltage bytes x256 feedback bytes x2 PIDs =131072 actual handler cases. First byte round(1005*v/256) for v<65, else FF. Both second bytes use same AF: floor(((AF&80?256:512)+AF)/4) mod256. No separate downstream trim. All response data/end pointer/TX start/additive checksum match independent formula. Cross-seeded opposite sensor values do not change selected output. This is not physical volts or AFR qualification.
- Source cross references: SCI upstream5163 and downstream5177, downstream monitor9BAB (source-dormant in B4CC), O2 response9881 (scheduler dependent). Heater ADC scratch F4..F7 separate from live O2 bytes008D/016F; do not equate their physical scaling. Normal foreground/IRQ producers and consumers of live O2 and AF still need full audit.

## Remaining O2 node
1. Actual OC1 acceptance during heater ADC/Link/TOC2, scratch/register preservation and ADC ownership; rekey during individual waits, stuck ADC/COP, stuck-high ACK and full timer duration. Only O2-critical shared dependencies now.
2. Live O2 producer/feedback/adaptive corrections and fault monitor inventory; dormant downstream/response and OBD reporting constraints, DRB read/clear and actual diagnostic transport. Separate dormant code from normal executed paths. No optimization or activation of dormant features before qualification.
3. Reconcile independent O2 findings; EEPROM remains deferred. Physical sensor/load/voltage and engine qualification separate. No hardware, firmware or CI.
