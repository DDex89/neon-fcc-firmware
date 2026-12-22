# HC11-89 — native regression after repository archive delivery

2026-12-05. Owner supplied ECU-Test-Bench-main.zip (602 entries). Local Node v22.16.0. Extracted only the listed synthetic regression inputs, in separate temporary directories. Independently calculated Git blob SHA-1 from actual archive bytes: all 12 HC11-85 dependencies/test identities match the pinned manifest; manifest blob 6044c668832ea8af7847757ac8e448ea25de49dd, runner blob 8d51adbd7fefb53042ff438539d53f3e584a00e5. All 35 current input identities in HC11-87 compatibility manifest also match. Core ab66b128d0b6ef3e836623676fa70b05c731e812.

## Native recent regression
Executed original unmodified module launcher: `node tools/run_hc11_recent_regression_85.mjs`. Exit zero, 10/10 tests, 340799233 assertions. No V8 import/console/assertion adaptation.

| Stage | Assertions | SHA256 of stdout |
|---|---:|---|
| 69 | 5430670 | c3559ab418af82dc1925a38ff1176b2222c973344c366322961f06514f090671 |
| 72 | 47989760 | ae895bcc19d6f2a1de90a10345af5f03c37075059257c98952693ad103617ca4 |
| 74 | 86918656 | 1c4916a26ee5cbfd57adb7136c350cced7aee760eac7db9cee86f3831e8f2db5 |
| 77 | 33341427 | 145b8ac1b6eeb62e7c26ca7be8e9146f282ce342c5c1b4a8a93098e763bf5fb3 |
| 78 | 88748032 | 4c7e34b7ccd2bcdbbf15cc1fe73197cf4806ca4b26b0feddb14c777f44da8fbd |
| 79 | 45559296 | 4fa28345eb184a4f6c2c1d604f974f8d321200a66e9ea3f6eab390b516bce163 |
| 80 | 3618816 | ace1d58d9870d3d9637f0a55ba3ed860e2bacc6f18f63e786b1c5f550ade38fe |
| 81 | 38400 | 98f1ed6d51b9feea03af09988440c88a41931f87acd5c9747955b934fcf16052 |
| 83 | 28642176 | 20b86f8b7c6ad43399a3d5a0fc2be180903383a4b69a39add67b7ae135aeaab2 |
| 84 | 512000 | 656eef1142f0115b5287efa49c01577a9a5acbdc3803cf410cfa92795ac68693 |

## Native historical compatibility
Directly invoked each of the 20 unmodified leaf modules listed in HC11-87 using Node, checking child exit codes and reported assertion counts against compatibility manifest. All passed, 659367 assertions. Original historic launcher is not repinned or executed on the changed core; this is leaf-level native compatibility replay.

| Module (tools/, .mjs omitted) | Checks | stdout SHA256 |
|---|---:|---|
| test_fcc_sci_clock_bridge | 19224 | b253775fcfe76a79c56c6b08c4b94a999d68dcd1091061dc61a994c3e70b759e |
| test_fcc_sci_control_bridge | 19260 | da1e88c79f5a68c9d4eb808125943a97b1940fe4209bcd37ec88146d34d7b567 |
| test_fcc_sci_composed_cpu | 19716 | cf4fc2f19946368e2feeabcf8c644c47018e3ef1aed539a10249c143ec7f523b |
| test_fcc_sci_host_restart | 53184 | 05e294b0d4cdb1c8a426fd1c84eebb0827938419046259694f7c8e01a9013dce |
| test_fcc_synthetic_reset_contract | 57348 | ca3bfabe8d91e0fefc76426e2c2b0ea38aad9f45a1c61b83251e138e8c12eb42 |
| test_fcc_synthetic_reset_fixture | 67176 | 35e42b5a5c601bef2dee00c0404f0dfaec47397b35834498dce523dca2d4df35 |
| test_synthetic_host_lifecycle | 432 | d33f655720e5cee4a75fc4697790fa0c1de932f9139c51f3749324ccb05e6dbf |
| test_fcc_sci_timed_model | 641 | 6bde09fd95cd1336b55b984df2987660f417533a91ee9782c19606303f21f70a |
| test_fcc_sci_configured_model | 12416 | 01787efcbc79ac4ea82714c69c5bc9307212923eba98873a1911e1927d1039d8 |
| test_fcc_sci_tx_control | 992 | be024713c272b024ab8886f3805de55c209093e924670a08e6448a329aa1440b |
| test_fcc_sci_rx_control | 1440 | f7a822ec52294f803beb409cd16df50655745a269e98255e528f48bccb57d404 |
| test_fcc_sci_control_model | 416 | d5d0cd433153a38af46fea24cbf19d809623ee378412e2b806fcabe6460ac445 |
| test_fcc_sci_composed_model | 1344 | 33429d38ce6cf0590da0f6947a7c81df7cf9fe78be434bfd54d8526f3440f556 |
| test_fcc_sci_reset_lifecycle | 33280 | 6b56dd9003c193e7aeb80280830749fb62f025b5bd0030c33aa39ffcbfd09122 |
| test_fcc_sci_conformance | 1120 | d574b9cffba874c81df3a740314ebdffdd8d03a9dc61d318a309022beb9b139b |
| test_fcc_sci_long_clock | 8832 | 91ad1b7c52c31b03aa6a21931b55d149e8e45ed62a3d48786690ec795d8d2f80 |
| test_fcc_sci_ideal_frames | 139392 | 4ae68cd8723786cab974c6c05136a51c867eda8c906c314293bea8195c99e9b2 |
| test_fcc_sci_word_registers | 221408 | 0175dfcc35163c417f32d5e77047caf012dc2fc41bbd9114ca42375fa912c667 |
| test_fcc_sci_scope | 1194 | 681e57176f457ebf6da6e8b6386affe1685b38061992c61dac8069e3d5ae34be |
| test_host_snapshot_fixture | 552 | 95a0e962369ad4702732183f550e5cc6d1d760dcc21c79bb795ad9736e5f8c49 |

Combined native results: 30/30 test modules, 341458600 repeated assertions; no new unique coverage. Native execution blocker closed for these suites. Remaining architecture/device/bus and physical qualification, global evidence reconciliation. No core, firmware, calibration, CI or hardware changes. Historical evidence retained.
