#!/usr/bin/env python3
"""Selected HC11 knock recovery interleavings; not physical knock validation."""
import json
import sys
from pathlib import Path
from build_stack import BASE, NAME, build

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "engine-test/rev-c2"))
from verify_state import fresh, I

START, STOP = 0xad20, 0xad27
IRQ_ENTRY, IRQ_STOP = 0x8972, 0x897e


def main():
    old = (BASE / NAME).read_bytes()
    rom = build(old, json.loads((BASE / "calibration-manifest-RevC3.json").read_text()))
    stats = dict(fixtures=0, stable=0, old_placements=0, new_placements=0,
                 old_nonserial=0, new_nonserial=0)

    def run(image, initial, increment, cap, placement=None):
        c = fresh(image)
        c.cc &= ~I
        c.m[0xc9] = initial
        c.m[0xfa] = cap
        trace, events = [], 0

        def hook(x):
            nonlocal events
            at = len(trace)
            trace.append((x.pc, bool(x.cc & I)))
            if at == placement:
                assert not x.cc & I
                def body(y):
                    y.a = increment
                    # Execute real ADD/CAP/STORE suffix. The upstream
                    # sensor detection and increment calculation are synthetic.
                    y.execute(IRQ_ENTRY, (IRQ_STOP,), False)
                x.irq(body)
                events += 1

        c.execute(START, (STOP,), False, hook=hook)
        assert c.sp == 0x4ff and not c.cc & I
        assert events == int(placement is not None)
        return c.m[0xc9], c.a, trace

    for initial in range(256):
        for increment in (1, 2, 5, 15, 127, 255):
            for cap in (15, 63, 127, 255):
                if initial >= cap:
                    continue
                dec = max(0, initial-1)
                serial = (min(dec+increment, cap),
                          max(0, min(initial+increment, cap)-1))
                stats["fixtures"] += 1
                for index, image in enumerate((old, rom)):
                    value, a, trace = run(image, initial, increment, cap)
                    assert value == a == dec
                    if index:
                        stats["stable"] += 1
                    prefix = "new" if index else "old"
                    for at, (_, masked) in enumerate(trace):
                        if masked:
                            continue
                        value, _, _ = run(image, initial, increment, cap, at)
                        stats[prefix+"_placements"] += 1
                        stats[prefix+"_nonserial"] += int(value not in serial)
    assert stats == dict(fixtures=2760, stable=2760, old_placements=10992,
                         new_placements=19320, old_nonserial=8208, new_nonserial=0), stats
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
