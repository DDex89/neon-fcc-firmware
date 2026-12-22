# HC11-INTEGRATION-COMPATIBILITY-51 — historical nominal CPU/SCI compatibility on current core

2026-12-05. PASS_NATIVE_SELECTED_SYNTHETIC. Source archive recovered from owner Library. Node v22.16.0; 13 exact source blobs verified before and after native execution in isolated local directory. Current CPU blob `ab66b128d0b6ef3e836623676fa70b05c731e812`, not the historical core pin. Four ordinary synthetic modules executed directly; no production ROM, external device or external connection.

| Command | Checks | Exit | Elapsed s |
|---|---:|---:|---:|
| `node test_fcc_sci_clock_bridge.mjs` | 19224 | 0 | 0.119645 |
| `node test_fcc_sci_control_bridge.mjs` | 19260 | 0 | 0.118569 |
| `node test_fcc_sci_composed_cpu.mjs` | 19716 | 0 | 0.084285 |
| `node test_fcc_sci_host_restart.mjs` | 53184 | 0 | 0.095463 |
| Total | 111384 | 0 | 0.417962 |

All stderr empty; all assertion counts matched original manifest expectations. [JSON evidence](HC11_INTEGRATION_COMPATIBILITY_51.json) includes exact source pins and stdout SHA256 per invocation.

Parallel [HC11-95](HC11_SCI_NOMINAL_MMIO_95.md) independently documents nominal current-core CPU/SCI register integration; current tree checked against all seven source identities, 7/7 match. Not re-executed here and not added to the new total.

A possible filename-extension issue was investigated and excluded: historical extended runner blob 92803295da55e1bca5197264fd03663b9996f1fb explicitly includes .mjs suffixes. No change required.

## Remaining gates
- Historical SCI/Host manifests still pin old CPU; not edited or executed end to end.
- Selected native tests run directly on verified archived sources, not a Git checkout; no new DNS diagnostic.
- Full integration, real timer/serial IRQ arbitration, electrical/physical timing, optional modes remain open. No new ownership classifications; 30/42, primary evidence unavailable.
- No changes to core, firmware, calibrations, XDF, CI, hardware.
