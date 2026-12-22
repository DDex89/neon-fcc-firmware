# HC11-G06-ADC-OPTIONAL-SLOT-INTEGRATION01 — SCOPED HOST PASS; native qualification OPEN

2026-12-15. Group06 baseline 46ce8cb9d1cf79c0194ae4df5d8d24835d82895c. Follows owner native observation at adc_slot_native_replay01: 48 ready-slot rejections per historical run reproduced. This cycle implements a narrowly scoped optional finite synthetic read policy; no stock ROM, physical MCU, or firmware execution.

## Implementation
Default packet behavior remains unchanged. Explicit adcReadPolicy='slot' requires the existing explicit finite ADC provider; unsupported policy values are rejected. The fixture exposes a constant-time current-request availability view (local generation, queued, published count, complete). A queued replacement invalidates all current eligibility immediately; old backing bytes do not grant eligibility. Optional epoch read admission checks only the requested published slot while retaining complete-packet readiness separately. OPTION/configuration, fresh-command requirements, unavailable-result rejection and retirement checks remain in place. No shared CPU core or unified scheduler changes. Generation is instance-local, not a cross-epoch identifier; a retired instance cannot be read through the unified interface. Snapshot availability is exposed only in the opt-in policy. No claim of silicon timing or stock compatibility.

Changed blobs:
- hc11e_dynamic_adc_fixture_20261213.mjs: fe0795ccae93ee27d77760ef039054bea2ca9c83
- hc11e_reset_peripheral_dynamic_20261213.mjs: 78c395fa9ded27a00fc8c50e0d1301abd465e763
- hc11e_fcc_spi_route_dynamic_20261213.mjs: 90cfc92ec54667846c1652ceb2d696d687833e59
- test_hc11e_adc_optional_slot_20261215.mjs: a1e5870a4a180adf6f568ba3ad3125c5361f5ba1

## Executed evidence
Retrieved all 22 original source identities by authorized connector at the immutable baseline, verified against original host manifest. The connector has a per-call budget; three unreferenced transport blobs (31379dc6ad717c674fcc1c91e0b058008d6084a2, 05ec26a45045b67aa4c81332cf06abce55649b70, 45a6a69bbde2922de1a64c2d71d66ef4f03bc0ad) were used to stage only existing repository texts, not attached to branch history. First attempted bulk retrieval exceeded the call budget. Reused prior host diagnostic adapter 46a3b014eabc615a7f0dcc742e0d9cbff1682b10, with only entry selection changed for the new test. Original baseline output exactly matches archived host reference 80683a276216284450611da52fdd3535438eccf4. Unchanged original default test against candidate and a host-only explicitly specified packet-policy variant both produce exact original output, 4 histories / 265 predicates each. No new unique default coverage.

New optional test: 40 histories (two control selections, equal/distinct rows, ten restart ages); two host executions, identical outputs. Per run: 5778 predicates, 1920 slot observations (920 accepted, 1000 rejected), 800 additional denied-read checks, 80 retirement/fresh-instance observations. Counts overlap broader predicates; A/B repetitions not additional unique cases. Checked queued replacement, prior completion/abort, generation-local availability, before/at publication, active power-change rejection, settled/fresh prerequisites, and fresh instance after modeled restart. No stock ROM execution, analog qualification, generalized scheduler or actual native Node execution. Adapter uses simulated builtins; this is not native evidence. Raw summaries and union source manifest retained.

## Disposition
Default scoped host regression PASS; optional synthetic unified wrapper HOST PASS; native A/B exact-reference replay and broader prior regression remain OPEN. Do not promote F04/S01 stock acceptance or transfer dependencies as a qualified solution until native and group02 reference gates pass. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No main, CI, central register, firmware, shared core, or other-group changes. Group01 may register scoped host integration once; group02 may review interface only.
