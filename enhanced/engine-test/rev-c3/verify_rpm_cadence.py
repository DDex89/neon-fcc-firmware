#!/usr/bin/env python3
"""C3 follow-up: repeated selected crank events and RPM input coherence.

The test uses the repository's selected-opcode emulator, not a peripheral or
full crank ISR scheduler. RPM writes are synthetic 16-bit stores, matching
the width of STD $7A at $8565. MAP conversion and command guards execute
actual ROM instructions. No firmware/calibration changes; no CI required.
"""
import argparse
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "engine-test/rev-c2"))
from verify_state import fresh, modifier, snapshot, I

RPM_READS = (0x776C, 0x7790, 0x77FE)
RPM_TABLES = (0xC2AB, 0xC2E8, 0xC510)
SHA = "3afc652c94525275edd3d57b830b70195ebd43a9143b03d0bd894a93c889409b"


def fixture(rom, p, rpm):
    c = fresh(rom, p, 244, -64)
    c.m[0x66] = 1
    c.m[0x7a] = rpm
    return c


def run(rom, p, rpm, next_rpm=None, at=None, baro=244, edited=False):
    c = fixture(rom, p, rpm)
    c.m[0x33] = baro
    if edited:
        # Artificial monotone two-point tables, in emulator memory only.
        # Both original tables have sufficient adjacent FF padding.
        for addr in (0xc2ab, 0xc510):
            c.m[addr:addr + 7] = bytes((2, 0, 0, 1, 0, 255, 255))
    trace = []
    changes = 0

    def hook(x):
        nonlocal changes
        if x.pc == at:
            assert not x.cc & I
            x.irq(lambda y: y.sw(0x7a, next_rpm << 8))
            changes += 1
        if x.pc == 0xfa9d and x.x in RPM_TABLES:
            trace.append((x.x, x.a))

    c.execute(0x76a1, hook=hook)
    assert c.sp == 0x4ff
    assert tuple(t[0] for t in trace) == RPM_TABLES
    assert c.m[0x466] & 0x61 == 0x41
    assert changes == int(at is not None)
    return [t[1] for t in trace], snapshot(c)


def rpm_sweep(rom):
    mixed = distinct = 0
    examples = []
    for p in (40, 100, 180, 220, 244):
        for a, b in ((0, 255), (20, 180), (60, 140)):
            old_trace, old = run(rom, p, a)
            new_trace, new = run(rom, p, b)
            assert old_trace == [a] * 3 and new_trace == [b] * 3
            for at, expected in ((0x7790, [a, b, b]),
                                 (0x77fe, [a, a, b])):
                trace, got = run(rom, p, a, b, at)
                assert trace == expected, (p, a, b, at, trace)
                mixed += 1
                distinct += int(got not in (old, new))
                if p == 220 and a == 0:
                    examples.append(dict(pc=hex(at), inputs=trace,
                                         old=old, new=new, result=got))
    print("RPM input coherence finding",
          json.dumps(dict(mixed_read_cases=mixed,
                          third_published_tuple_cases=distinct,
                          examples=examples)), flush=True)


def edited_rpm_sweep(rom):
    """Expose numerical mixed-generation results hidden by stock tables.

    Fixtures are intentionally artificial, not engine calibrations.
    Do not emit an edited image.
    """
    total = mixed = 0
    example = None
    for baro in (130, 180, 200, 244):
        for p in (40, 80, 100, 120):
            for a, b in ((0, 255), (20, 180), (60, 140)):
                _, old = run(rom, p, a, baro=baro, edited=True)
                _, new = run(rom, p, b, baro=baro, edited=True)
                for at, expected in ((0x7790, [a, b, b]),
                                     (0x77fe, [a, a, b])):
                    trace, got = run(rom, p, a, b, at,
                                     baro=baro, edited=True)
                    assert trace == expected
                    total += 1
                    if got not in (old, new):
                        mixed += 1
                        if example is None:
                            example = dict(baro=baro, p=p, a=a, b=b,
                                           pc=hex(at), old=old,
                                           new=new, mixed=got)
    # Expected findings for exact C3, not acceptance criteria for C4.
    assert total == 96 and mixed > 0, (total, mixed)
    print("Artificial calibration RPM mixed-result finding",
          json.dumps(dict(cases=total, mixed=mixed, example=example)),
          flush=True)


def selected_cadence(rom):
    # Preserve RAM across a sequence of modifier passes and three selected
    # synthetic crank events within each pass. This is NOT MainProgramLoop
    # or Isr_TIC1_CrankEvent execution; no elapsed time is claimed.
    c = fixture(rom, 220, 80)
    modifier(c)
    events = passes = commands = blocked = 0
    depth = 0
    plans = ((80, 90, 95), (95, 101, 90), (90, 95, 80),
             (101, 101, 101), (90, 90, 90), (80, 95, 90))
    for cycle in range(8):
        for plan in plans:
            index = 0
            prior = snapshot(c)
            trace = []

            def hook(x):
                nonlocal events, index, commands, blocked
                # These RPM lookup sites are traversed with pumping enabled.
                if index >= len(plan) or x.pc != RPM_READS[index]:
                    return
                assert not x.cc & I, hex(x.pc)
                adc = plan[index]
                rpm = (cycle * 31 + index * 53 + 40) & 255

                def body(y):
                    nonlocal commands, blocked
                    assert snapshot(y) == prior
                    y.a = adc
                    y.execute(0x84f9, (0x84fe,), False)
                    y.sw(0x7a, rpm << 8)
                    p = y.w(0x464)
                    allow = (y.m[0x466] & 0x61 == 0x41
                             and not y.m[0x58] & 0xa0
                             and p <= y.m[0x33])
                    for entry in (0x8050, 0x8cfb):
                        y.m[0x410] = 0  # observe fresh command write only
                        y.execute(entry)
                        assert y.m[0x410] == (4 if allow else 0)
                        commands += int(allow)
                        blocked += int(not allow)
                    trace.append((p, rpm, int(allow)))

                x.irq(body)
                events += 1
                index += 1

            c.execute(0x76a1, hook=hook)
            assert index == 3, (cycle, plan, index)
            assert c.sp == 0x4ff
            assert not (c.m[0x466] & 0x20 and c.m[0x466] & 0x40)
            if any(p > c.m[0x33] for p, _, _ in trace):
                assert not c.m[0x466] & 0x40
                assert snapshot(c) == prior
            # Always force a fresh vacuum conversion and next modifier
            # pass as an explicit recovery check.
            c.a = 90
            c.execute(0x84f9, (0x84fe,), False)
            modifier(c)
            assert c.m[0x466] & 0x61 == 0x41
            assert c.sp == 0x4ff
            passes += 2
            depth = max(depth, 0x4ff - c.low_sp)
    print("Selected repeated cadence",
          json.dumps(dict(passes=passes, events=events,
                          allowed_command_writes=commands,
                          blocked_command_writes=blocked,
                          observed_stack_bytes=depth)), flush=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("image", type=Path)
    args = ap.parse_args()
    rom = args.image.read_bytes()
    assert len(rom) == 60928
    assert hashlib.sha256(rom).hexdigest() == SHA
    for pc in RPM_READS:
        assert rom[pc - 0x1200:pc - 0x1200 + 2] == bytes.fromhex("96 7a")
    assert rom[0x8565 - 0x1200:0x8567 - 0x1200] == bytes.fromhex("dd 7a")
    rpm_sweep(rom)
    edited_rpm_sweep(rom)
    selected_cadence(rom)


if __name__ == "__main__":
    main()
