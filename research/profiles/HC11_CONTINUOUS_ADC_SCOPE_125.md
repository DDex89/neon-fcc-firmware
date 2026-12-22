# HC11-125 — continuous ADC reference and requirement scope

2026-12-06. Documentary review following HC11-124 (7cf4fe8da4b44bba9b24b492164da7fce30bf83a). No new runtime execution.

## Independent reference

Freescale M68HC11E Family Data Sheet Rev. 5.1, July 2005, sections 3.7–3.9, printed pp. 62–63 (https://www.nxp.com/docs/en/data-sheet/M68HC11E.pdf#page=62), visually reviewed. SCAN=0 stops after four results; SCAN=1 repeats, replacing result slots successively. MULT selects one channel or a group of four. CCF is asserted at the first completed sequence in continuous mode and cleared by a new ADCTL command. These are family-level reference semantics, not verification of exact FCC silicon or the current emulator.

## Existing coverage and need

HC11-109/110/112/113/116 cover finite settled sequences and ordinary composition; HC11-112 continuous SCI is not continuous ADC. HC11-124 and ADC sequence reconciliation remain valid. CPU16 B04 standalone continuous scan report (tools/b04_synthetic_adc_continuous_contract.mjs at d809fd4ef2313a8118b756349df9b714530e20b2) reports 160 histories, 480 scans, 2688 conversions and 24176 assertions, separate architecture and accounting.

FCC ordinary ADC documentation (https://github.com/DDex89/neon-fcc-firmware/blob/b34c1ffef222a4c03d57dbb6d8c89addc11988f4/docs/en/io_map.md) describes commands 0x10 and 0x14, both finite group modes. Targeted indexed cross-repository search did not establish an ordinary FCC continuous-scan consumer or a separately qualified HC11 continuous model. Search is not exhaustive; absence of results is not proof of absence.

## Disposition

Family reference established. Project-specific requirement and integrated model coverage remain unconfirmed; defer new implementation and broad test expansion until a requirement is established. Keep optional general-purpose peripheral conformance separate from required stock behavior. Physical analog acquisition and exact silicon remain separate. No new assertion or leaf count. Existing 77 leaf paths / 513371415 assertions unchanged; G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No firmware, core, model, calibration, CI or hardware changes.
