# Independent CI and conditional cutout timing audit — 2026-12-01

## Independent executable regression: PASS

Run https://github.com/DDex89/neon-fcc-firmware/actions/runs/46711437517
(job 142871710839); completed 18:10:43 UTC, conclusion success.
Isolated branch audit/c4-regression-20261201; head
c8dbd9426b11028d54b24391faea0208267e0f31, based on main
1df056f7f82126e05050c8d378ea638e9777ef71.
The branch workflow builds local temporary images only. No upload
or release, no changes to main workflows, original src or calibration.
The full job log was read: 30 selected invocations, 0 failures.
Four Python selected actual-ROM regressions use default C4;
the Node tests use their explicitly selected C3/C4/AIS fixtures.
Not every C4 Python regression was repeated on the AIS image.
Not a complete full-CPU or full-ECU regression.

| Image | SHA-256 | Changed bytes vs C3 | Checksum | Calibration areas |
|---|---|---:|---:|---:|
| C4 | 2268cea35853e8540f09b25285c999812d961e23918b48124ab2215a1cd15cda | 193 | 33 hex | 145 |
| C4+AIS | d0e74e01c9580d6d383cc0f85a95d0727ba7bdbc7f1df9d18522618806bca722 | 228 | 33 hex | 145 |

Both actual Python builders passed. Selected log results:
- Stack stable 1280, IRQ placements 5544, committed 3698,
  discarded 1846, post-commit invalidated 2, recovery 48.
- BARO: 49 accepted cold ADC codes.
- Fault invalidation 16000 old / 0 new; stale after synthetic
  fault-clear 6400 old / 0 new.
- Knock recovery 8208 old / 0 new nonserial.
- ADC ownership 65536 old / 0 new wrong channel; 11850 old /
  0 new wrong classification.
- AIS qualified 64512 stable, 1736 old / 0 new nonserial.
  Actual combined AIS image passed the qualified Node test.
- All saved timing, event, calibration and structural tests listed
  in the branch workflow exited successfully.
These results supersede older statements that the listed CLI
wrappers had not been launched; their test-scope limitations remain.

## Cutout-state timing refinement (after CI snapshot)

Read original ControlEngineCutout_MM, CCD routine and reset source,
cross-check exact comparison bytes. Reset/overflow clears $69.2/.3;
$7072 path sets .2; $7092 sets .2 and clears .3; $715A decel path
sets both; $7116 clears .3; $71BF clears .2 without clearing .3.
A selected operation-level closure reaches all four bit combinations
00/04/08/0C (this does not prove every runtime predicate sequence).
In particular .3 does not imply .2. Do not assume no cutout below
normal rev limit. Default CONFIG bit 2 selects the CCD main path
that clears $D7.5 after key-on countdown; reset clears working
RAM. Full indirect-write and entry provenance remains open, so
CCD clear is explicit assumption at the selected branch reads,
not a global invariant. CCD/diagnostic and fuel-cut logic unchanged.

Exact signature checks for nine bit branches:
7F73,7F7A,7F88,8498,86E1,86ED,8BD8,8BDC,8BEB.
Retain prior RPM/MAP snapshot and loop premises; assume the
selected $69 bits and $D7.5 values hold at each read. All other
predicates abstractly both-way. Independent JS run on reconstructed
exact C4 and C4+AIS; 26 profiles x 4 phases x 2 images; identical.
New verifier verify_tic1_cutout_timing.mjs was created after
the CI snapshot and is NOT included in the 30-run CI result.

| RPM snapshot | $69 & 0C (CCD clear) | P0 | P1 | P2 | P3 |
|---|---|---:|---:|---:|---:|
| Idle/crank | 00 | 2411 | 1206 | 1211 | 6345 |
| Idle/crank | 04 | 2539 | 1334 | 1339 | 7394 |
| Idle/crank | 08 | 2411 | 1206 | 1211 | 6369 |
| Idle/crank | 0C | 2684 | 1479 | 1484 | 7424 |
| Running | 00 | 2411 | 1206 | 1211 | 6316 |
| Running | 04 | 2539 | 1334 | 1339 | 7365 |
| Running | 08 | 2411 | 1206 | 1211 | 6340 |
| Running | 0C | 2684 | 1479 | 1484 | 7395 |
| High RPM | 00 | 2522 | 1206 | 1211 | 6211 |
| High RPM | 04 | 2650 | 1334 | 1339 | 7260 |
| High RPM | 08 | 2522 | 1206 | 1211 | 6235 |
| High RPM | 0C | 2795 | 1479 | 1484 | 7290 |

Cycles from vector body through RTI; hardware entry and arbitration
excluded. CCD-clear alone does not reduce longest path; explicit
cutout state constraints do. Compared with prior high RPM envelope,
P3 conditional cut=00 reduces 1079 cycles to 6211 (3105.5 us at
assumed 2 MHz), still greater than the nominal 120-degree interval
3030.3 us at 6600 RPM. P1/P2 conditional envelopes 603/605.5 us
also exceed nominal 505 us. This still cannot prove a real miss
or safe RPM: impossible branch combinations remain. No physical
mode or reachable complete execution trace established.

Next: concrete opcode traces and state feasibility, complete
TOC1/PAI/other IRQ scheduling and main maintenance gaps, stack
high-water and physical timer/ADC verification. Repeat new cutout
test in future CI as appropriate. AIS remains opt-in, RPM rounding
review open, no ROM changes or engine approval.
