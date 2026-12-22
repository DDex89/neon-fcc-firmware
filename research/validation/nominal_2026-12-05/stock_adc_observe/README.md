# FCC stock nominal ADC observation — 2026-12-05

Offline execution, Node.js v22.16.0, exit 0, elapsed 4.44 s. Source snapshot dad16eeb7f8d762662383060aa3dede49099eefc. Four local dependencies/profile matched the live tree by Git blob SHA; the existing input and reconstructed stock SHA-256 checks passed on both variants. Reuses the existing normal engine simulation and peripheral model, with its existing assumptions unchanged. No physical equipment connected.

## Scope and evidence

Two stock variants, 1000 and 1200 rpm, three constant modeled battery ADC codes per run, eight modeled cycles each. Twelve complete runs, 1012 Main entries, 1536 phase events, 12608 completed ADC conversions, zero recorded early ADC reads, 20 interrupted ADC conversions, zero reported phase mismatches and zero emulator execution errors. No new division events recorded by the existing observer. The interrupted conversions are explicitly retained as unresolved observations, not classified as defects or normal behavior. Raw codes are not physical voltage calibration points. This is nominal functional observation, not qualification of individual sensor consumers, voltage compensation, IAC, physical ADC timing or absolute ignition phase.

Related existing evidence: FCC-stock/S01/LINK-SUPPLY-27 and RUNTIME-29; nominal runtime extension previously published. No repository-wide unique coverage claim; no duplicate counting of historical runs. Existing instruction budget and model policies unchanged.

## Preserved artifacts

- [Executed runner](../../../tools/nominal_adc_observe_20261205.mjs), SHA-256 2441ced7e5da32ccce6dbc7625256f9faee811358d1afeec111ac3455698a265.
- [Raw aggregate output](results.json), SHA-256 dcfd6da7aa5d9edb90c97b073f61ae36bf5c155bce93cbd174288040f3607fa8.
- Both archived file Git blob identities verified against the local originals before publication.

No stock ROM, calibration, core, CI or hardware changes. S01 remains open. Next evidence gap: classify interrupted conversion observations against documented normal acquisition behavior and distinguish measured sensor transfer characteristics from firmware consumers.
