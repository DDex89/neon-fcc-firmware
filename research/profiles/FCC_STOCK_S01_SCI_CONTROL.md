# FCC Stock S01 — SCI-CONTROL-39 character-level control and shared-clock lifecycle

2026-12-05. Follow-up to [SCI-CONFIG-38](FCC_STOCK_S01_SCI_CONFIG.md) and [SCI-INTEGRATION-37](FCC_STOCK_S01_SCI_INTEGRATION.md). Earlier models and CPU/timer core unchanged.

## Scope
Motorola M68HC11E Family Technical Data Rev.4, sections 7.8.3, 7.8.4 and 7.9: https://manuals.plus/m/dc7622db1dcbb41396a8864a9dca5fde16b32b140002f7589e14f496839de575 .
Separate character-level TX control: one idle-character preamble on TE enable, one queued data byte during preamble, TDRE from holding register occupancy, TC from active character state. TE disable drains active character and drops queued data; reset cancels both immediately. Combined RX model reuses fixed-rate receive latch. The register-aware bridge delegates BAUD/SCCR1/SCCR2/SCSR/SCDR and existing timer hooks to the respective models.

Preamble starts immediately at the modeled instruction boundary; TC is modeled clear during that interval. Documentation also describes TC normally set on initial enable; transition at the actual baud-clock edge remains unqualified. Re-enabling TE before drain completes, active BAUD changes, changes of RE with pending RX, SCI IRQ bits, wakeup, break, 9-bit mode and line sampling are unsupported. BAUD changes require disabled, idle TX and empty RX; this is a conservative model guard rather than hardware behavior. SCCR1 remains fixed to zero. Reset cancellation of external synthetic RX events is a model convention. No full ECU reset, subcycle timing or physical behavior claim.

## Results
- TX control: 192 cases across 32 baud settings, 992/992 assertions.
- Combined RX/TX control: 32 cases, 416/416 assertions.
- Register-aware CPU/timer bridge: 12 synthetic configurations, 19260/19260 assertions. Three baud settings (01h,12h,22h), two timer-order modes and wordBus on/off. CPU writes BAUD/SCCR2, queues a data byte during preamble, selected timer word operations, synthetic RX, shared clock checks, local SCI reset and continued CPU execution. Final clock 650/3850/5130 E respectively, same for all four timer options. No stock ROM, interrupt admission or diagnostic session in this matrix.
- Total 236 cases/configurations and 20668 grouped assertions; exact saved-source equivalent JS reruns identical, not counted twice. Standalone Node CLI and wider regression not independently executed.

## Artifacts
TX model 2b0bbd226346240df894ae1bec579eb7c751f43c; tests 99db46becf0559c87677142a5a0818b632572b98.
Combined model 0a47b20d398fad920920ab31b4eb0bccb86ef13d; tests 6afd87cee00682bb7f0640caac3f37ee9669b14f.
Bridge 8cdc9a89a0ac228a7eb9e19fb664b1c4fc055eb5; tests acd81b10ff782d69d90ea5426d5561bf30ae692a.
Saved blobs: TX 1dc027bb4dc868aa4842fa3b20a2dcc5e84f3b1e, combined 774c3ed1e8a5bfd9641754225ba0b597267df4e7, bridge 80af4f88336555e1179d964e2de3b5c0e5e20f6f. CPU 5999dce85a74501bb8c99e82fd85ebedbcf558df, timer a30cabead19ac4fc55d1756657acc53db28f42d8.

## Next
Generic peripheral conformance and full reset lifecycle remain open. Qualify receive-side IDLE/error flags and register semantics using isolated synthetic tests before wider stable firmware integration. No production ASM/ROM/FLASH/BIN/calibration/XDF/CI/hardware changes. S01 OPEN.
