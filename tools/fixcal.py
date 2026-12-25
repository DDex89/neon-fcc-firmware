#!/usr/bin/env python3
"""Finish and check an image that was edited in TunerPro (or anywhere else).

    python3 tools/fixcal.py edited.bin                 # check only, nothing is written
    python3 tools/fixcal.py edited.bin fixed.bin       # make the slopes and the checksum, check, write fixed.bin
    python3 tools/fixcal.py edited.bin fixed.bin --part 5007033     # when the part number in the image was changed
    python3 tools/fixcal.py edited.bin fixed.bin --against build/oem-fast/5007033-OEM-FAST.bin     # edited on one of our builds instead of the original

What it does:
  1. finds the original by the part number (or takes the image given with --against) and lists every difference by name, old and new value;
  2. makes the slopes of all changed curve points again. TunerPro changes only x and y, but the controller uses the stored slope;
     untouched curves stay byte for byte, the staircase curves of the idle control keep slope 0;
  3. writes the checksum correction byte $FF50, so that the 8-bit sum of $1200-$B5FF and $B800-$FFFF is the byte at $B805.
     5269718 and 5007033 do not report a wrong sum, the 15 other images store code 53;
  4. reports as an error: changed program code, changed table sizes, x values that do not rise, values that the code cannot use,
     pairs in the wrong order (limiter on below off ...). With an error nothing is written, unless --force.

The exit code is the number of errors.
"""
import argparse, os, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from calib import NFAULTS, SPARE, START, TAG, TAGLEN, TARGET, Cal, slope  # noqa: E402
from cal_units import UNITS, convert  # noqa: E402
from gen_cal_docs import XUNIT  # noqa: E402

PAIRS = [   # (lower or equal, higher, what)
    ("REVLMT5", "REVLMT6", "rev limit: fuel returns above the cut"), ("SPDLML", "SPDLMH", "speed limit: fuel returns above the cut"),
    ("DCLRPL", "DCLRPH", "fuel cut on deceleration: return above the cut"), ("O2LIML", "O2LIMH", "limits of the short-term trim"),
    ("AMLIML", "AMLIMH", "limits of the long-term trim"), ("CB35", "CB36", "EGR: coolant limits")]


def show(unit, v):
    s = convert(unit, v & 0xFF if UNITS[unit][0] == 1 else v) if unit in UNITS and UNITS[unit][1] is not None else ""
    return "%d" % v + (" = " + s if s else "")


MAP16 = (0xDA20, b"MAP16\x01", (("switch", 6, 1), ("slope", 7, 2), ("offset", 9, 2), ("end of range", 11, 2), ("fuel cut", 13, 2)))   # block of enhanced/map16-option


def finish(c, stock):
    """Makes the slopes of c again where points differ from stock. Returns (changes, errors, number of slopes made)."""
    changes, errors, made = [], [], 0
    covered = set()
    a, sign, items = MAP16
    if all(bytes(x.data[a - START:a - START + 6]) == sign for x in (c, stock)):
        for name, o, n in items:
            u, v = (int.from_bytes(x.data[a + o - START:a + o + n - START], "big") for x in (stock, c))
            covered.update(range(a + o, a + o + n))
            if u != v:
                changes.append("MAP16 option, %s: %d   was %d" % (name, v, u))
    for i in c.items:
        rng = range(i.addr, i.addr + (i.size if i.unit in ("2d", "3d", "list", "step") or i.size < i.bytes else i.bytes))
        covered.update(rng)
        old, new = (bytes(d[i.addr - START:rng.stop - START]) for d in (stock.data, c.data))
        if old == new:
            continue
        if i.unit == "2d" and stock.curve(i):
            p, q = stock.curve(i), c.curve(i)
            if q is None:
                errors.append("%s: the number of points (%d) is impossible" % (i.name, c.b(i.addr)))
                continue
            so = stock.slopes(i)
            for k in range(len(q) - 1):
                (x0, y0), (x1, y1) = q[k], q[k + 1]
                if k + 1 < len(p) and p[k:k + 2] == q[k:k + 2]:
                    want = so[k]
                elif x1 <= x0:
                    if not (k + 1 < len(p) and p[k + 1][0] <= p[k][0]):
                        errors.append("%s: x does not rise from point %d (%d) to point %d (%d)" % (i.name, k + 1, x0, k + 2, x1))
                    continue
                elif len(p) == len(q) and so[k] == 0 and p[k][1] != p[k + 1][1]:
                    want = 0                        # a stair of the original
                else:
                    want = slope(x0, y0, x1, y1, i.interp)
                if abs(c.slopes(i)[k] - want) > (want != 0):         # the factory rounds some slopes the other way
                    c.put(i.addr + 3 + 4 * k, want, 2)
                    made += 1
            if p != q:
                xu, yu = XUNIT.get(i.ann.get("x"), "n"), i.ann.get("y") or "n"
                f = lambda pts: "; ".join("%s -> %s" % (convert(xu, x) or x, convert(yu, y) or y) for x, y in pts)
                changes.append("%s %s: %s   was %s" % (i.name, i.ann["en"], f(q), f(p)))
            lo, hi, why = i.limits()
        elif i.unit == "3d":
            if old[:3] != new[:3]:
                errors.append("%s: the size of the table was changed" % i.name)
                continue
            m = c.map3(i)
            if m[3]:
                ax = [c.b(m[3] + k) for k in range(m[1])]
                if any(a >= b for a, b in zip(ax, ax[1:])):
                    errors.append("%s: the column axis does not rise" % i.name)
            a, b = stock.grid(i), c.grid(i)
            n = sum(u != v for ra, rb in zip(a, b) for u, v in zip(ra, rb))
            d = [v - u for ra, rb in zip(a, b) for u, v in zip(ra, rb)]
            changes.append("%s %s: %d of %d cells, raw change %+d .. %+d" % (i.name, i.ann["en"], n, len(d), min(d), max(d)))
        elif i.bytes:
            if new[:i.bytes] != old[:i.bytes]:
                u, v = stock.get(i), c.get(i)
                changes.append("%s %s: %s   was %s" % (i.name, i.ann["en"], show(i.unit, v), show(i.unit, u)))
                lo, hi, why = i.limits()
                if not lo <= v <= hi:
                    errors.append("%s = %d is outside %d..%d (%s)" % (i.name, v, lo, hi, why))
        else:
            changes.append("%s %s: %s   was %s" % (i.name, i.ann["en"], new.hex(" "), old.hex(" ")))
    for n in range(NFAULTS):
        (a, u), (_, v) = stock.fault(n), c.fault(n)
        covered.update((a + 1, a + 3))
        if u != v:
            changes.append("Fault %d, code %X: count %d, flags $%02X   was count %d, flags $%02X" % (n, u[2], v[1], v[3], u[1], u[3]))
    for lo, hi, text in PAIRS:
        if c.get(lo) > c.get(hi) and not stock.get(lo) > stock.get(hi):
            errors.append("%s (%s > %s): %s" % (text, lo, hi, "%d > %d" % (c.get(lo), c.get(hi))))
    other = [a for a in range(START, 0x10000) if a not in covered and a != SPARE and not TAG <= a < TAG + TAGLEN and not 0xB600 <= a < 0xB800
             and c.data[a - START] != stock.data[a - START]]
    if other:
        errors.append("%d bytes outside the calibration were changed, first at $%04X" % (len(other), other[0]))
    return changes, errors, made


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("image"), ap.add_argument("out", nargs="?"), ap.add_argument("--part"), ap.add_argument("--force", action="store_true")
    ap.add_argument("--against", help="image the edit started from, when it was not the original")
    a = ap.parse_args()
    c = Cal(open(a.image, "rb").read(), a.part)
    stock = Cal(open(a.against, "rb").read(), c.part) if a.against else Cal.stock(c.part)
    ok = c.checksum() == c.b(TARGET)
    changes, errors, made = finish(c, stock)
    print("%s, base %s%s: %d items differ from %s" % (c.part, c.base, ", name in the image: " + c.tag if c.tag else "", len(changes), os.path.basename(a.against) if a.against else "the original"))
    for x in changes:
        print("  " + x)
    if c.checksum() != c.b(TARGET):
        c.fix_checksum()
    print("slopes to make: %d; checksum %s, $FF50 = $%02X" % (made, "was right" if ok and not made else "had to be made", c.b(SPARE)))
    for e in errors:
        print("ERROR: " + e)
    if a.out and (not errors or a.force):
        open(a.out, "wb").write(c.data)
        print("written: " + a.out)
    elif not a.out and (made or not ok):
        print("nothing was written: give a second file name")
    sys.exit(min(len(errors), 99))


if __name__ == "__main__":
    main()
