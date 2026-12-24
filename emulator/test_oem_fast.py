#!/usr/bin/env python3
"""Proves that the faster routines of enhanced/oem-fast give the same results as the original, and measures what they save.

    python3 enhanced/oem-bugfix/build_oem_bugfix.py && python3 enhanced/oem-fast/build_oem_fast.py && python3 emulator/test_oem_fast.py [PART ...]

Both images run the same routine on the same inputs in the 68HC11 core of the simulator (equal_check.c): every curve and map of the
calibration with every possible coordinate, random curves and maps, all products with multiplier 1.x, and the rewritten pieces of the
crank interrupt with random RAM and random filter factors. After that the load of the whole controller is compared.
The exit code is the number of failed checks. That everything else still works: test_stock.py --image PART=FILE and test_enhanced.py --part PART FILE.
"""
import argparse, os, subprocess, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fcc_emu import BASES, HERE, ROOT, Image  # noqa: E402
import load_profile  # noqa: E402

sys.path.insert(0, os.path.join(ROOT, "tools"))
failed = 0
CURVE, EVEN, AXIS, SCALE = 0xFA9D, 0xB437, 0xB3CA, 0xFC0E
PIECES = (  # name, start, ends, scratch bytes, calibration bytes, limits, registers that count at the end
    ("which cylinder gets fuel now", 0x7F35, (0x7F5C,), "FB", (), ("449:0F",)),
    ("filters of the throttle", 0x897E, (0x89FF,), "FA", (0xBC17, 0xBC26), ()),
    ("filter of MAP", 0x89FF, (0x8A2A,), "FA", (), ()),
    ("filters of the engine speed", 0x8A2A, (0x8A95,), "FA", (0xBC37, 0xBC38), ()),
    ("cylinders already past the timing", 0x8B5C, (0x8B9A, 0x8BAE), "FB", (), ("449:0F", "+AB")),
)


def check(part, text, ok, measured):
    global failed
    failed += not ok
    print("%-8s %-4s %s: %s" % (part, "ok" if ok else "FAIL", text, measured), flush=True)


def tables():
    """Curves and maps that the program names in front of its calls, addresses of code base B4CC."""
    import liveness
    p = liveness.Program(Image("5007033").path)
    out, order = {}, sorted(p.insn)
    pos = {a: k for k, a in enumerate(order)}
    for f in (CURVE, EVEN, AXIS):
        out[f] = set()
        for c in p.calls[f]:
            for b in reversed(order[max(0, pos[c] - 8):pos[c]]):
                if p.insn[b].mn == "ldx":
                    out[f] |= {p.insn[b].ops[0][1]} if p.insn[b].ops[0][0] == "imm" else set()
                    break
    return out


def tool():
    exe, src = os.path.join(ROOT, "build", "emulator", "equal_check"), os.path.join(HERE, "equal_check.c")
    if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime(src):
        os.makedirs(os.path.dirname(exe), exist_ok=True)
        subprocess.run([os.environ.get("CC", "cc"), "-O2", "-o", exe, src, "-lm"], check=True)
    return exe


def equal(exe, a, b, *args):
    q = subprocess.run([exe, a.path, b.path] + [str(x) for x in args], capture_output=True, text=True, check=True).stdout.split(None, 6)
    return int(q[0]), int(q[1]), float(q[2]), float(q[3]), int(q[4]), int(q[5]), (q[6:] or [""])[0].strip()


def compare(exe, part, a, b, name, *args):
    n, bad, x, y, xm, ym, first = equal(exe, a, b, *args)
    check(part, name + ": same result, less time", bad == 0 and y < x, "%d inputs, %d differences%s; %.0f -> %.0f cycles, longest %d -> %d" % (n, bad, " (%s)" % first if bad else "", x, y, xm, ym))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("parts", nargs="*"); ap.add_argument("--quick", action="store_true", help="fewer random inputs, no load table")
    ap.add_argument("--old", help="compare this image instead of OEM Bugfix (one part)"); ap.add_argument("--new", help="with this one, for example Enhanced C4 with and without the faster routines")
    ap.add_argument("--skip", default="", help="pieces not to compare, comma separated words")
    k = ap.parse_args()
    exe, t = tool(), tables()
    for part in k.parts or [p for ps in BASES.values() for p in ps]:
        a = Image(part, k.old or os.path.join(ROOT, "build", "oem-bugfix", part + "-OEM-BUGFIX.bin")); b = Image(part, k.new or os.path.join(ROOT, "build", "oem-fast", part + "-OEM-FAST.bin"))
        real = {f: ["%04X" % a.addr(x) for x in sorted(v)] for f, v in t.items()}
        compare(exe, part, a, b, "curves, %d of the calibration and 40,000 random ones" % len(real[CURVE]), "curve", "%04X" % a.addr(CURVE), *real[CURVE])
        compare(exe, part, a, b, "maps, %d of the calibration and 3,000 random ones" % len(real[EVEN]), "map", "%04X" % a.addr(EVEN), "even", *real[EVEN])
        compare(exe, part, a, b, "maps with axis, %d of the calibration and 3,000 random ones" % len(real[AXIS]), "map", "%04X" % a.addr(AXIS), "axis", *real[AXIS])
        compare(exe, part, a, b, "16-bit scaling", "scale", "%04X" % a.addr(SCALE))
        for name, lo, ends, skip, cal, more in PIECES:
            if any(w and w in name for w in k.skip.split(",")):
                continue
            compare(exe, part, a, b, "crank interrupt, " + name, "piece", "%04X" % a.addr(lo), ",".join("%04X" % a.addr(e) for e in ends), 200000 if k.quick else 2000000, skip,
                    ",".join("%04X" % a.addr(c) for c in cal) or "-", *more)
        if k.quick:
            continue
        rows = []
        for rpm in (900, 3000, 6000, 7000):
            s = [i.run(load_profile.scenario(rpm, 30), step_ms=100).stats for i in (a, b)]
            rows.append((rpm, *[100 * sum(x["isr_load"].values()) for x in s], *[4000 / x["loops"] for x in s], s[1]["capture_overruns"][0]))
        check(part, "whole controller: interrupts and main loop faster at every speed, no lost crank edge", all(r[2] < r[1] and r[4] < r[3] and r[5] == 0 for r in rows),
              "; ".join("%d rpm %.0f -> %.0f %%, %.1f -> %.1f ms" % r[:5] for r in rows))
    print("%d failed" % failed)
    sys.exit(min(failed, 99))


if __name__ == "__main__":
    main()
