#!/usr/bin/env python3
"""Selected reset/BARO path regression; physical atmosphere NOT validated.

Exhaust all ADC codes and representative retained/trap/flag states.
Calls actual ROM subroutines, not a full reset-vector or ADC simulator.
"""
import json
import sys
from pathlib import Path
from build_stack import BASE, NAME, build

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "engine-test/rev-c2"))
from verify_state import fresh, I, C, Z


def main():
    old = (BASE / NAME).read_bytes()
    rom = build(old, json.loads((BASE / "calibration-manifest-RevC3.json").read_text()))
    total = accepted_cold = warm = trap_valid = 0
    accepted = []
    for adc in range(256):
        converted = max(0, min(621, (adc * 660 - 1028) // 256))
        ok = 15 <= adc < 246 and 130 <= converted <= 255
        for sig in (0, 0xaaa5, 0x1234):
            for trap in (0, 1, 0x80, 255):
                for seed in (0, 1, 0x41, 0xe1, 255):
                    c = fresh(rom)
                    c.cc |= I
                    c.m[0x466] = seed
                    c.sw(3, sig)
                    c.m[0] = trap
                    c.a = adc
                    c.execute(0xe864)
                    assert c.a == adc
                    assert bool(not c.cc & (C | Z)) == ok
                    assert c.m[0x466] == int(ok)
                    c.a = adc
                    c.execute(0xb4e0)
                    assert c.d == converted
                    c.sw(0x464, converted)
                    c.execute(0xe8b0)
                    trusted = ok and sig != 0xaaa5 and not trap
                    assert c.m[0x466] == int(trusted)
                    assert c.m[0x33] == (converted if trusted else 211)
                    assert c.m[0xcb] == 255
                    assert c.m[0x467] == 0
                    assert c.sp == 0x4ff and c.cc & I
                    total += 1
                    if sig == trap == seed == 0 and trusted:
                        accepted.append((adc, converted))
                        accepted_cold += 1
                    warm += int(sig == 0xaaa5 and trusted)
                    trap_valid += int(bool(trap) and trusted)
    assert (total, accepted_cold, warm, trap_valid) == (15360, 49, 0, 0)
    assert accepted[0] == (52, 130) and accepted[-1] == (100, 253)
    print(json.dumps(dict(cases=total, cold_adc_codes=accepted_cold,
                          accepted_adc=[accepted[0][0], accepted[-1][0]],
                          accepted_pressure_counts=[accepted[0][1], accepted[-1][1]],
                          warm_valid=warm, recorded_trap_valid=trap_valid,
                          limitation="Range validation cannot prove atmospheric pressure."), indent=2))


if __name__ == "__main__":
    main()
