# HC11-117 — G6/G7 qualification boundary and next acceptance requirements

2026-12-05. Documentary reconciliation at preflight 8e608f5f8c77484b04cfd41ab3168eab46e90b00. No new native execution, production ROM execution, physical activity or changes to models. Historical source reports remain intact.

## G6 — state and restart evidence

| Contract | Evidence | Disposition |
|---|---|---|
| In-memory region copy and explicit clear/retain policy | STORAGE-EVIDENCE-58 / HOST-SNAPSHOT-59; HC11-101 | PASS within fixture contract |
| Independent parent/child and sibling state, heterogeneous region sizes | HC11-101/102 | PASS within fixture contract |
| Bounded CPU/timer/SCI initialization and local clocks | RESET-INTEGRATION-56; HC11-102 | PASS within synthetic fixture scope |
| Successive host epochs and cumulative time | HC11-102 | PASS within bounded NOP lifecycle scope |
| Full device restart and reset-cause behavior | RESET-EVIDENCE-57 | OPEN; not established by a newly constructed host fixture |
| Real RAM/EEPROM retention and durability | STORAGE-EVIDENCE-58 | PARTIAL selected model evidence; physical verification outstanding |

Inspected current host_snapshot_fixture.mjs (dfcf1a1de3306bde85a0338381dcfc67544f137e) and synthetic_host_lifecycle.mjs (408d49c1c95f52e907f8e7c8d46bbd573a7779b3). Snapshot regions are copied byte arrays; restart constructs a new fixture with explicit policies and carries the previous absolute modeled clock as an offset. The durable region name does not imply persistent disk storage or EEPROM semantics. Existing fixture contracts do not define a persistent file format or complete MCU reset. Do not introduce either as an assumed requirement or claim new firmware qualification from more NOP cases. G6 remains PARTIAL.

## G7 — updated nominal disposition

HC11-116 supersedes the directed rollover gap in HC11-114: four startup divisors, four ordinary synthetic scenarios, 634208 modeled instructions, four completed ADC conversions, 1902700 assertions. Owner console result matches predicted counts; 8/8 remote identities confirmed. PASS for the directed modeled contract only.

HC11-115 establishes owner-host repeatability for HC11-110/112/113: six child exits zero, zero stderr bytes, 10/10 normalized input identities, 3/3 matching repeated stdout hashes, 7440824 replayed assertions. Independent second-host reproduction and HC11-116 repeatability remain outstanding. Optional SCI modes remain requirement-driven as in SCI-SCOPE-53; neither complete silicon conformance nor stock ECU compatibility follows.

## Accounting and next acceptance

76 distinct recorded leaf paths / 513371223 recorded assertions, including HC11-116. HC11-115 replay excluded from incremental coverage; HC11-117 adds zero runtime assertions.

1. Preserve G6/G7 PARTIAL rather than expanding already-qualified nominal matrices.
2. For reproducibility, retain fixed source identities and repeated results; distinguish owner-host repeatability from independent execution.
3. Before extending the generic device lifecycle, record the exact supported reset/retention requirement and its independent reference. Use only documented ordinary fixture behavior for further synthetic qualification.
4. Actual retention, electrical timing, and complete device restart remain subject to the separate authorized lab plan and reference measurements. S01/F04 and physical gates unchanged.

RAM-OWNERSHIP remains parked until new primary evidence. No firmware, core, model, calibration, CI, hardware or stock worklist changes.


## Current G6/G7 acceptance update — 2026-12-07

The historical discussion above remains intact. The current nominal replay disposition is superseded by [independent combined replay](HC11_INDEPENDENT_REPLAY_PREFLIGHT_127.md); the automatic nominal family-reference adapter is now qualified within the existing synthetic CPU host callback by [directed composition](https://github.com/DDex89/ECU-Test-Bench/blob/b1330620d8c002428416cfccaba77625aba2fbc5/profiles/HC11_G7_SPI_ADAPTER_CORE_COMPOSITION_20261207.md). Sixteen paired configurations, 66512 checks per run, including 27392 SPI-labelled assertions and 39120 reused baseline checks; two native runs, no new historical aggregate count asserted. This does not imply CPU-controlled SPI register access or hardware reset.

| Gate | Current disposition | Remaining evidence |
|---|---|---|
| G6 host snapshot and nominal idle restart | SCOPED PASS | Full MCU reset transition, reset-cause applicability and actual retention remain OPEN; keep documented BAUD alternatives explicit |
| G7 generic SPI, family reference and automatic host callback | CLOSED within ordinary synthetic scope | Actual MCU register binding and specific device timing/applicability remain OPEN |
| G7 nominal independent replay | CLOSED scoped | Reopen only on changed source or a newly documented requirement |
| G7 optional peripheral modes | Requirement-driven | Do not add undirected matrices without a documented ordinary-use requirement |
| G8 stock system acceptance | OPEN | Existing F02/F03/F04 owners and live worklist |
| G9 physical | DEFERRED | Separate later qualification |

G6/G7 remain PARTIAL overall; stock and physical dispositions unchanged. No new standalone fixture required to restate already-qualified behavior. No existing model, firmware, calibration, XDF, CI or hardware change.
