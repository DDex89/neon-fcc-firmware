# FCC nominal ADC sequence terminology and evidence reconciliation

Date: 2026-12-05. Source pin ECU-Test-Bench fd9925ddb1a6a783437512abdc8efa602c26c27e. Read-only review of archived nominal ADC results, timing peripheral model and existing FCC reports. No new native or hardware execution.

## Classification

The model's conversion counter records completion of a four-result ADC sequence, not an individual ADC result. The abort counter records replacement of a still-pending sequence by a new request. Motorola MC68HC11E Family Technical Data Rev. 4 sections 10.3.6, 10.10 and 10.11 describe this peripheral behavior and sequence completion semantics: https://manuals.plus/m/dc7622db1dcbb41396a8864a9dca5fde16b32b140002f7589e14f496839de575 . This is a family-level reference, not identification or physical verification of the exact FCC silicon.

All 20 recorded aborts can therefore be classified at the model-event level as sequence restarts, not confirmed ADC hardware failures. The firmware-level reason for each restart, appropriateness of the scheduling, and actual analog behavior remain unverified. The saved aggregate result has no per-event provenance and cannot establish those properties.

## Reaggregation

Source: validation/nominal_2026-12-05/stock_adc_observe/results.json. Twelve archived runs, 12608 completed four-result sequences (50432 result slots in completed sequences), 20 restarts, zero recorded early reads. Restart share among recorded outcomes: 0.158378%; excludes any pending sequence at termination. All 12 runs record restarts. At 1000 rpm: 6764 completed, 14 restarts (0.206551%). At 1200 rpm: 5844 completed, 6 restarts (0.102564%). ROM and raw battery-code grouping in [summary.json](summary.json). These are descriptive results only, not statistical proof of dependence on RPM or voltage. Counts refer to modeled results, not independent physical samples.

Existing LINK-SUPPLY-27, RUNTIME-HEATER-30 and RUNNING-HEATER-31 reports also record restarts alongside zero recorded early reads. Those historical counts are not added to new coverage. The terminology correction applies to the reviewed model counter; no wholesale reinterpretation of other independently implemented counters.

## Disposition

Model event meaning: reconciled. Firmware-level appropriateness of the 20 restarts: OPEN. Native sensor consumer qualification, physical accuracy, exact silicon and S01 remain open. No new test execution, no new defect claim, no firmware, calibration, emulator, hardware or CI changes.
