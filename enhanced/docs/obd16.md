# OBD16 — native standard diagnostics (B4CC, bench only)

## Primary interface

The normal diagnostic interface is the existing ISO 9141 / SAE J1979 Mode 01 implementation, not a custom PC logger. OBD16 extends it in the opt-in cumulative Enhanced build. The original SCI protocol, legacy PID definitions, freeze-frame service, fault codes and checksum/transport machinery are not intentionally changed. No custom PID, proprietary transport or scanner-side formula is required for the implemented standard channels.

| Mode 01 PID | Data | Meaning |
|---|---|---|
| 0B | A | MAP, 1 kPa/count, 0..255 kPa; saturates instead of wrapping |
| 33 | A | BARO, 1 kPa/count; may report the ECU fallback estimate |
| 87 | 01 B C 00 00 | Extended MAP A = (256B+C)/32 kPa; sensor B unsupported |
| 0C | unchanged | Engine speed |
| 0E | unchanged | Scheduled spark advance |
| 05,06,07,0F,11 etc. | unchanged | Original supported channels |

Reference: SAE J1979 PID definitions (2002 PID 0B and 2007 PID 87); public lookup: https://www.dashlogic.com/docs/technical/obdii_pids . The extended encoding does not increase the actual ADC resolution. A generic scanner that only implements PID 0B cannot display more than 255 kPa absolute, even if the ECU has a 3-bar sensor. A scanner supporting PID 87 can display the full configured range; automatic discovery and rendering must be tested with actual scanner software. BARO is absolute and gauge boost must be derived from MAP minus BARO (if valid). No standard PID is invented for internal knock accumulator, pressure-history, base PW or cut reason. Original proprietary SCI datalogger channel definitions are unchanged; compatibility with a specific datalogger is not proven.

## Implementation

The stock request validator and Mode 01 dispatch accept only PIDs through $15. Both are redirected to the same extended pointer lookup. The stock pointer table is retained, except that its PID 0B entry selects the new 16-bit MAP conversion. Unsupported PIDs return the same validation failure path. The original PID 12 configuration check is retained.

PID 00 advertises continuation. New bitmap pages (big endian):
- 20: 00 00 20 01 (33 and 40)
- 40: 00 00 00 01 (60)
- 60: 00 00 00 01 (80)
- 80: 02 00 00 00 (87, no continuation)

PID 0B = min(255, round(MapPressure16*105/256)).
PID 87 sensor A word = round(MapPressure16*105/8), using 13*p + floor((p+4)/8), which fits for the cumulative Transient16 limit <=2047 counts. PID 33 uses the original BaroPressure byte with the same nominal pressure scale. The original 5-payload-byte-capable ISO response buffer and checksum routine are reused. The original Mode 02 freeze-frame MAP remains legacy, as do original SCI channels.

New handlers occupy the separate FDDA–FF4F filler, leaving the checksum byte FF50 and neighboring stock code untouched. Exact compiled size, patch addresses, branch flags, timing and response framing still require actual assembly and ECU testing. No new persistent RAM.

## Build / validation

    python3 enhanced/build_map16.py --base B4CC 5007033 --obd16 --profile example-300 --bench-only

Implies Transient16 and all earlier stages. Source anchor checks passed; independent host model checked all 2048 permitted MAP counts and four supported-PID pages. Example counts 731 encodes 0B = 255 and 87 = 299.8125 kPa. The builder contains additional ROM-diff checks, not yet executed against assembled output. No CI run or actual scanner test has been performed.

Manual smoke now builds one cumulative OBD16 ROM. The earlier Python diagnostics utility is optional developer-only bench tooling, not the primary interface and not a requirement for scanner compatibility. The next milestone is cumulative assembly, actual ISO request/response verification and testing with an ordinary compatible scan tool before further feature work.
