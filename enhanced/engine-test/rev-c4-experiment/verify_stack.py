#!/usr/bin/env python3
"""Selected actual-ROM regression for the source-only C4 stack experiment.

No hardware vector delivery, cycle timing, or engine approval. Builds the
candidate in memory only. Reuses the established C2 selected-opcode model.
"""
import json
import sys
from pathlib import Path
from build_stack import BASE, NAME, build

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "engine-test/rev-c2"))
from verify_state import fresh, snapshot, modifier, I

RPM_SITES = (0x776c, 0x7790, 0x77fe)
RPM_TABLES = (0xc2ab, 0xc2e8, 0xc510)
SENTINEL = 0xa5


def fixture(rom, p=220, rpm=80, baro=244, pumping=1, edited=False):
    c = fresh(rom, p, baro, -64)
    c.m[0x66] = pumping
    c.m[0x7a] = rpm
    c.m[0x46a] = SENTINEL
    if edited:
        for addr in (0xc2ab, 0xc510):
            c.m[addr:addr+7] = bytes((2, 0, 0, 1, 0, 255, 255))
    return c


def verify_early_returns(old, rom):
    """Exercise OEM early exits from actual suffixes, not guard entry only.

    Stop before stepping a known bad C3 tail; do not execute adjacent data.
    Every corrected call must return with balanced SP and expected command.
    """
    assert old[0x8058-0x1200] == old[0x8d03-0x1200] == 0x01
    assert rom[0x8058-0x1200] == rom[0x8d03-0x1200] == 0x39
    assert old[0xff76-0x1200:0xffa1-0x1200] == rom[0xff76-0x1200:0xffa1-0x1200]
    total = early = allowed = missing = 0
    for site in (0x8043, 0x8cea):
        for pw in (0, 1, 124, 125, 126, 255, 65535):
            for port in (0, 16):
                for mask in (0, 1, 2, 4, 8, 15):
                    for flags in (0, 1, 0x41, 0x61):
                        for p in (220, 244, 245, 256):
                            for fault in (0, 0x20, 0x80):
                                skip = pw <= 125 or not port or (site == 0x8cea and not mask)
                                permit = not skip and flags & 0x61 == 0x41 and p <= 244 and not fault
                                for image in (old, rom):
                                    c = fixture(image, p)
                                    c.d = pw
                                    c.cc |= I
                                    c.m[0x400] = port
                                    c.m[0xfd] = mask
                                    c.m[0x466] = flags
                                    c.m[0x58] = fault
                                    c.m[0x410] = 0
                                    if image is old and skip:
                                        at = c.execute(site, (0x8058, 0x8d03, 0x100))
                                        assert at in (0x8058, 0x8d03)
                                        assert c.m[at] == 1 and c.sp == 0x4fd
                                        missing += 1
                                    else:
                                        c.execute(site)
                                        assert c.sp == 0x4ff
                                        assert c.m[0x410] == (4 if permit else 0)
                                        assert c.cc & I
                                total += 1
                                early += int(skip)
                                allowed += int(permit)
    # Explicit OEM long jumps to the shared returns.
    for source, target in ((0x7f53, 0x8058), (0x7ff7, 0x8058),
                           (0x8001, 0x8058), (0x8c19, 0x8d03), (0x8ca3, 0x8d03)):
        assert old[source-0x1200:source-0x1200+3] == bytes((0x7e, target >> 8, target & 255))
        c = fixture(rom)
        c.cc |= I
        c.execute(source)
        assert c.sp == 0x4ff and c.cc & I
    assert (total, early, missing, allowed) == (8064, 6480, 6480, 66)
    print("OEM early return regression",
          json.dumps(dict(cases=total, early_returns=early, C3_missing_RTS=missing,
                          allowed=allowed, blocked=total-allowed, long_jumps=5)),
          flush=True)


def main():
    old = (BASE / NAME).read_bytes()
    manifest = json.loads((BASE / "calibration-manifest-RevC3.json").read_text())
    rom = build(old, manifest)
    verify_early_returns(old, rom)
    result = dict(stable=0, edited_coherent=0, irq_sweep=0,
                  discarded=0, committed=0, post_commit_invalidated=0,
                  retained_passes=0, events=0, allowed=0, blocked=0,
                  recovery=0, max_stack=0)

    def done(c):
        assert c.sp == 0x4ff
        assert c.m[0x46a] == SENTINEL
        result["max_stack"] = max(result["max_stack"], 0x4ff-c.low_sp)

    for baro in (130, 180, 244, 255):
        for p in (0, 40, 100, 129, 130, 179, 180, 220, 224, 225,
                  244, 254, 255, 256, 300, 621):
            for rpm in (0, 20, 80, 180, 255):
                for pumping in (0, 1):
                    for edited in (False, True):
                        a = fixture(old, p, rpm, baro, pumping, edited)
                        b = fixture(rom, p, rpm, baro, pumping, edited)
                        assert modifier(a) == modifier(b), (p, rpm, baro, pumping, edited)
                        assert a.m[0x466] == b.m[0x466]
                        done(b)
                        result["stable"] += 1
    print("Stable C3 equivalence", result["stable"], flush=True)

    for baro in (130, 180, 200, 244):
        for p in (40, 80, 100, 120):
            for a, b in ((0, 255), (20, 180), (60, 140)):
                for at in (0x7790, 0x77fe):
                    ref = fixture(rom, p, a, baro, edited=True)
                    expected = modifier(ref)
                    c = fixture(rom, p, a, baro, edited=True)
                    trace = []
                    changes = 0

                    def hook(x):
                        nonlocal changes
                        if x.pc == at:
                            x.irq(lambda y: y.sw(0x7a, b << 8))
                            changes += 1
                        if x.pc == 0xfa9d and x.x in RPM_TABLES:
                            trace.append((x.x, x.a))

                    c.execute(0x76a1, hook=hook)
                    assert changes == 1
                    assert trace == [(t, a) for t in RPM_TABLES], trace
                    assert snapshot(c) == expected
                    done(c)
                    result["edited_coherent"] += 1
    print("Edited-table coherence", result["edited_coherent"], flush=True)

    def crank(y, adc, rpm, count=False):
        prior = snapshot(y)
        y.a = adc
        y.execute(0x84f9, (0x84fe,), False)
        y.sw(0x7a, rpm << 8)
        assert snapshot(y) == prior
        allow = (y.m[0x466] & 0x61 == 0x41 and
                 not y.m[0x58] & 0xa0 and y.w(0x464) <= y.m[0x33])
        for site in (0x8050, 0x8cfb):
            y.m[0x410] = 0
            y.execute(site)
            assert y.m[0x410] == (4 if allow else 0)
            if count:
                result["allowed" if allow else "blocked"] += 1
        return y.w(0x464)

    for pumping in (0, 1):
        for adc in (80, 90, 101):
            def setup():
                c = fixture(rom, 180, 80, pumping=pumping, edited=True)
                modifier(c)
                prior = snapshot(c)
                c.sw(0x464, 220)
                c.m[0x8b] = 220
                c.m[0x7a] = 110
                return c, prior

            ref, _ = setup()
            points = []
            ref.execute(0x76a1, hook=lambda x: points.append((x.pc, bool(x.cc & I))))
            for at, (pc, masked) in enumerate(points):
                if masked:
                    continue
                c, prior = setup()
                index, seen = 0, False
                captured = [None, None]
                committed = False

                def hook(x):
                    nonlocal index, seen, committed
                    if x.pc == 0xfe0d:
                        captured[0] = x.a
                    if x.pc == 0xfe10:
                        captured[1] = x.a
                    # FE31: success RTS after ready set, frame removal and CLI.
                    # A subsequent IRQ can invalidate ready, NOT undo commit.
                    if x.pc == 0xfe31:
                        committed = True
                    if index == at:
                        assert x.pc == pc
                        x.irq(lambda y: crank(y, adc, 180))
                        seen = True
                    index += 1

                c.execute(0x76a1, hook=hook)
                assert seen
                done(c)
                if committed:
                    p, rpm = captured
                    expected = modifier(fixture(rom, p, rpm, pumping=pumping, edited=True))
                    assert snapshot(c) == expected, (pc, captured, snapshot(c), expected)
                    result["committed"] += 1
                    if not c.m[0x466] & 0x40:
                        result["post_commit_invalidated"] += 1
                else:
                    assert snapshot(c) == prior
                    result["discarded"] += 1
                result["irq_sweep"] += 1
    print("Single IRQ placements", result["irq_sweep"], flush=True)

    c = fixture(rom)
    modifier(c)
    plans = ((80, 90, 95), (95, 101, 90), (90, 95, 80),
             (101, 101, 101), (90, 90, 90), (80, 95, 90))
    for cycle in range(8):
        for plan in plans:
            index = 0
            prior = snapshot(c)
            trace = []

            def hook(x):
                nonlocal index
                if index >= 3 or x.pc != RPM_SITES[index]:
                    return
                def body(y):
                    assert snapshot(y) == prior
                    trace.append(crank(y, plan[index],
                                       (cycle*31 + index*53 + 40) & 255, True))
                x.irq(body)
                index += 1
                result["events"] += 1

            c.execute(0x76a1, hook=hook)
            assert index == 3
            assert c.m[0x466] & 0x60 != 0x60
            if any(p > c.m[0x33] for p in trace):
                assert not c.m[0x466] & 0x40
                assert snapshot(c) == prior
            done(c)
            c.a = 90
            c.execute(0x84f9, (0x84fe,), False)
            modifier(c)
            assert c.m[0x466] & 0x61 == 0x41
            done(c)
            result["retained_passes"] += 2
            result["recovery"] += 1
    assert result["stable"] == 1280 and result["edited_coherent"] == 96
    assert result["events"] == 144 and result["recovery"] == 48
    assert result["allowed"] + result["blocked"] == 288
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
