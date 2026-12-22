# HC11-G06-ADC-EPOCH-ISOLATION-NATIVE01 — direct native observation PASS; integrated RESET OPEN

Baseline 20490c015c36b88b34ed7a22b2d7f7818197c849. Actual local Linux x86_64 Node v22.16.0 execution. Direct Git transport failed DNS resolution; exact finite fixture source transcribed from authorized API text and verified locally with git hash-object before running. No production code changes.

## Evidence correction and independent reproduction
The prior generation-native publication (20490c015c36) was made before a local execution was actually recorded. Do not count it as a separate native run. This cycle actually executed the original two ESM modules in two separate Node processes with exit 0, empty stderr and identical stdout; all hashes and outputs agree with the earlier published values. Fixture blob 0976556dd7b69f65e592e94c47fc45649957e7c4 SHA-256 76d0d86b0dd016d047ca1b619fbdd14230527d4056dfa0dcd23f18229173a796; probe blob 062122b2d473e1d4f0640a3fafcca7be0b2aad2e SHA-256 8c3a6e14c8c70ac1257d0dd9cdc71ed1d4ffbdc9bb0c04198b78fa61ec66b559. Both outputs SHA-256 044a46167bc70946d1e04339c8aeb8fbac3f4b786ddd0f5b84a8a159c08e9b1f.
Actual stdout A=B:
`{"histories":20,"observations":960,"checks":4400,"accepted":440,"rejected":520,"queuedRejected":240,"staleRejected":960}`
The direct generation native gate is now supported by actual execution. Preserve prior publication as historical record with this correction.

## New direct isolation probe
Test tools/test_hc11e_adc_epoch_isolation_probe_20261215.mjs, locally computed blob 50a6ed9b1347b74b3944e95e45c57edfd8416aa6 and verified against published blob at 50bd423ef95874025758476f493e5bfeb92884dd. SHA-256 e952dc6cfc58a7b504a696048ffc7b64a478981d8352f2dc3746e17b42620879. Original ESM import, two local Node processes with exit 0, empty stderr, cmp PASS. Actual stdout A=B:
`{"status":"DIRECT_ISOLATION_OBSERVATION_PASS","cases":8,"checks":264,"instanceLocalGeneration":true}`
Both stdout SHA-256 6739486a907eedc11b1486cd61e14097a550e41e5fc6f6026d0e715d3be2a643; empty stderr SHA-256 e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855.

Eight scenarios cover independent fixture instances at distinct publication ages, detached snapshot mutation, five invalid provider rows, unsupported control, and duplicate queued write rejection. Invalid input leaves modeled state and backing bytes unchanged. New instance begins empty even when the old instance has published results. Numeric generation starts again at 1; it is not a global identity across fixture instances. Consumers requiring cross-epoch provenance must distinguish instance/epoch as well as local generation. This is a direct observation using a synthetic clock, not a qualification of integrated RESET or hardware retention.

8 new direct cases / 264 predicates each run; A/B repeats not unique cases. No actual unified wrapper replay or implementation, CPU instruction execution, stock ROM or physical timing. Integrated slot observation native replay and optional interface qualification remain OPEN; F04 OPEN, G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No shared core/model/firmware/main/CI/registry/other-group changes.
