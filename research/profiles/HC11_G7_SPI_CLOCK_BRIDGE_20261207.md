# HC11-G7-SPI-CLOCK-BRIDGE-20261207

2026-12-07. New standalone clock adapter for generic SPI component. Existing SCI clock bridge (blob 79a673fd7045793453dfca70a6cf5a8f0bc709af) uses host absolute endpoint and cost callback; new adapter follows this interface shape, converting cost into the SPI component's relative elapsed cycles and checking clock continuity. No CPU core, register mapping, device I/O or actual SCI bridge executed.

Native isolated Linux Node v22.16.0, Git 2.47.3. Exact existing component reconstructed and verified by git hash-object, blob b040e9329e52f7a011d71ecfdec49902e57c0493. New adapter blob 68c50af2d75ce75e8102614b0fde180dd163bee1 and test blob a1868c7dd732d231766fb37c5bab9615994fc540. Both syntax checks PASS. Two runs exit 0, cmp exit 0, stderr 0 bytes each.

```json
{"cases":96,"frames":192,"callbacks":7744,"checks":8960}
```
Both stdout SHA-256 ab5a83d2cac01968da5368be931554fe93db34ea84f636a727668474726092c2. Run: node tools/test_generic_spi_clock_bridge.mjs.

Four phase/polarity modes, four divisors, two absolute origins, three time partitions, two ordinary frames per case with gaps and endpoint overshoot. Checks clock after every callback, completion coordinate, received values, idle state, acknowledgement, zero-time callback and equivalent final history/state across partitions. Clock discontinuity rejection exists in adapter but not separately qualified by this nominal test. Mock publisher only; no existing emulator executed. Reset policy and device-specific timing unqualified.

8960 grouped assertions once, repeat excluded. Separate SPI subtotal 536864 (527904 prior + 8960); main HC11 recorded aggregate unchanged at 79 leaves / 513372177 assertions. G6/G7 PARTIAL, G8 OPEN, G9 DEFERRED. No existing core, model, firmware, calibration, XDF, CI or hardware changes.
