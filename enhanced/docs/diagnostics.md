# Optional developer-only SCI bench utility — B4CC

**Superseded as the primary scanner interface by [native OBD16](obd16.md).** This utility is retained only for internal RAM inspection on an isolated bench. It is not required for ordinary OBD scanner or datalogger operation.

## No additional firmware memory

The original SCI handler SendECUIDToSCI ($51AD) already provides general single-byte reads. Command $15 takes a big-endian 16-bit address; every incoming byte is echoed by DRBIISerialCommunications_MM. Addresses outside the EEPROM-gated interval are read directly. The old description as EEPROM-only was incorrect. The Enhanced host tool uses only command $15 and a fixed whitelist of RAM and selected ROM addresses. No new firmware routines, RAM buffers, ROM tables, write commands, actuator tests, code downloads, DTC clears or proprietary PID allocation are required.

The normal SCI link runs at 7812.5 baud, nominal 8N1. Use a suitable automotive SCI interface on a standalone bench; a TTL UART is not a substitute for the electrical interface. The adapter and serial driver must support the non-standard baud rate. The logger requests 7813 by default (7812 optionally). Existing ISO/OBD and SCI high-speed modes are not changed. Do not use a simultaneous scan tool or automatic retry after transport errors. A protocol desynchronization may cause unintended commands on a legacy ECU; use an isolated ECU with actuators disconnected. The host tool stops on echo mismatch or timeout; software checks are not an electrical safety guarantee.

## Data map

| Address | Meaning | Format |
|---|---|---|
| 0464–0465 | MapPressure16 | unsigned nominal legacy pressure counts |
| 0033 | BaroPressure | unsigned same counts |
| 0466 | BaroValid16 | 1 valid; otherwise invalid |
| 0083–0084 | MapPrevious | Q11.5, cumulative Transient16 only |
| 0082,008B | MAP ADC / legacy MAP | raw bytes |
| 007A–007B | RPM | unsigned word / 8 rpm |
| 00A1–00A2 | BaseInjectorPulsewidthX | raw internal word |
| 009A–009B | InjectorPulsewidth | raw computed word; can reflect different scheduling stages |
| 00A8–00A9,0095 | transient PW / latency | raw values |
| 00C8,018E | calculated / scheduler advance | signed byte / 2 degrees |
| 00C9,00CA | knock accumulator / applied ceiling | unsigned half-degree counts |
| 00CB,008E | knock threshold / sensor | raw ADC-related bytes |
| 00C5 | overboost countdown | raw checks remaining; not a reason code |
| 0069 | fuel-state flags | bit 2 cut state, not overboost-specific |
| 0058,0065 | MAP fault / throttle flags | raw; 0058 mask A0 indicates MAP limp flags |
| 009E | throttle enrichment | raw byte |
| 0452,0467 | original pressure factor / boost factor mode | mode zero: raw/256; nonzero: (255+mode)/256 |
| 0455,0454 | last / worst main-loop duration | nominal 0.512 ms per count |

Pressure is nominally counts * 105/256 kPa based on OBD scaling. Gauge pressure is MAP minus BARO, returned only when BARO flag equals 1 and MAP limp flags are clear; this is not a complete sensor plausibility test. Filtered pressure uses Q11.5 (counts /32). The logger must not decode the original Q8.8 history as Q11.5. AdvanceTemporary is the scheduler's value, not a physical measurement of ignition timing; the knock difference is a derived min(accumulator,ceiling), not a logged event-synchronous value. Fuel-cut bit is not proof of overboost; no new cut-reason byte was allocated. Base/computed PW stay raw because the variable is reused at multiple points and is not an independent measurement of injector opening. Do not read memory-mapped injector I/O registers in this logger.

At E=2 MHz and timer prescaler /4 (TMSK2=11), each high timer byte is 256 * 2 us = 0.512 ms. The original main-loop slot is 21 high-byte counts = 10.752 ms. LoopTimeWorst does not establish individual interrupt execution time or stack margin.

## Host usage

Python 3, optional pyserial for live serial mode only.

    python enhanced/tools/diagnostics.py --self-test
    python enhanced/tools/diagnostics.py --decode snapshot.json

The offline decoder takes a JSON object keyed by field names, with integer raw values. The live path requires an explicitly supplied matching assembled ROM, and checks selected signature bytes before telemetry. This is a limited identity check, not a full readback or authentication.

    python enhanced/tools/diagnostics.py --port COM3 --rom PATH_TO_BENCH_ROM.bin --bench-only --count 10 --csv bench.csv

Use --full for all 26 raw fields; default fast set uses 13. Live mode is not passive sniffing: it sends read requests but does not intentionally modify ECU state. Each byte requires 3 request bytes, 3 echoed bytes and 1 response; words use high-low-high reads with up to three completed attempts. Values across a sample are not simultaneous. Main-loop polling and serial overhead limit capture rate; capture_seconds reports measured acquisition time. Not suitable for crank-synchronous waveform or closed-loop tuning. A future compact snapshot protocol may improve throughput after ROM/stack budget and timing are measured.

## Validation

A host-only self-test covers decoder scaling, invalid BARO/MAP handling, signed advance, echo checks, word retry and whitelist rejection, using a mock serial port. No ECU communications or physical bench measurements performed. The cumulative Enhanced ROM is still unassembled/unverified in this session; the diagnostic tool is not a reason to flash it. The normal manual CI smoke target is native OBD16; this optional utility is not part of that target.

## Next phase: verification, not more features

1. Assemble one cumulative B4CC 5007033 image and inspect listing, actual gap use, unchanged original addresses, all patch signatures and checksum.
2. Execute instruction-level regression, compare original 1-bar behavior where preserved, audit register/CCR contracts, stack usage, ISR deadlines, sensor fault simulation and all cutoff/re-enable paths.
3. Isolated bench tests with controlled voltage/pressure, recorded RAM values and measured ignition/injection outputs (no actuators).
4. Only after verified baseline, evaluate other code bases and further changes. No engine-ready calibration or road validation supplied.
