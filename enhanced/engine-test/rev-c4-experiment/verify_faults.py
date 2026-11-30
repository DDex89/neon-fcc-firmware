#!/usr/bin/env python3
"""Selected actual-ROM regression for either MAP/TPS fault invalidation.

The previous C4 stack+RTS overlay inherited C3's BRSET #$A0.
BRSET takes the branch only if all selected bits are set.
No full ISR delivery, physical fault or actuator timing is simulated.
"""
import json
import sys
from pathlib import Path
from build_stack import BASE, NAME, build

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "engine-test/rev-c2"))
from verify_state import fresh, I


def main():
    old = (BASE / NAME).read_bytes()
    manifest = json.loads((BASE / "calibration-manifest-RevC3.json").read_text())
    rom = build(old, manifest)
    # Exact earlier C4 experiment: only restore old CheckRegime bytes for
    # this in-memory negative control; do not distribute this image.
    previous = bytearray(rom)
    lo, hi = 0xdeda-0x1200, 0xdef8-0x1200
    previous[lo:hi] = old[lo:hi]
    previous = bytes(previous)
    total = wrong_old = wrong_new = stale_old = stale_new = 0
    for flags in (0, 1, 0x21, 0x41, 0x81, 0xa1, 0xc1, 0xe1):
        for p in (0, 100, 129, 130, 180, 220, 244, 245, 255, 256, 621):
            for baro in (130, 180, 244, 255):
                for fault in range(256):
                    expected = flags
                    if flags & 1 and (fault & 0xa0 or p > baro):
                        expected = (flags | 0x20) & ~0x40
                    for index, image in enumerate((previous, rom)):
                        c = fresh(image, p, baro)
                        c.cc |= I
                        c.m[0x466] = flags
                        c.m[0x58] = fault
                        c.execute(0xdeda)
                        assert c.sp == 0x4ff and c.cc & I
                        actual = c.m[0x466]
                        if index:
                            wrong_new += int(actual != expected)
                        else:
                            wrong_old += int(actual != expected)
                        c.m[0x410] = 0
                        c.execute(0xff76)
                        if fault & 0xa0:
                            assert c.m[0x410] == 0
                        c.m[0x58] = 0  # synthetic transient clears before next pass
                        c.m[0x410] = 0
                        c.execute(0xff76)
                        if fault & 0xa0 and c.m[0x410]:
                            if index:
                                stale_new += 1
                            else:
                                stale_old += 1
                        assert c.sp == 0x4ff and c.cc & I
                    total += 1
    assert (total, wrong_old, wrong_new, stale_old, stale_new) == (90112, 16000, 0, 6400, 0)
    print(json.dumps(dict(cases=total, old_invalidation_errors=wrong_old,
                          corrected_invalidation_errors=wrong_new,
                          old_stale_after_fault_clear=stale_old,
                          corrected_stale_after_fault_clear=stale_new), indent=2))


if __name__ == "__main__":
    main()
