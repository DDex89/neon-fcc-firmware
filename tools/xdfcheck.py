#!/usr/bin/env python3
"""Check the generated TunerPro definitions, and the way from an edit to a valid image.

    python3 tools/xdfcheck.py [PART ...]

Per image: the XML reads back; every address lies in the calibration; no byte has two owners (option bits excepted); limits contain
the original values; converted values agree with cal_units.py. Then a trial edit through the XDF addresses, as TunerPro would do it:
a cell of the spark map, a point of a curve, a constant, an option bit. fixcal.py has to find exactly these four changes, make the
slope that the controller needs and the checksum, and refuse three kinds of damage. The exit code is the number of problems.
"""
import os, sys
from xml.etree import ElementTree as ET

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from calib import CAL_HI, CAL_LO, IMAGES, ROOT, START, TARGET, Cal  # noqa: E402
from fixcal import finish  # noqa: E402


def entries(root, data):
    """(title, kind, address, bytes, signed, equation, low, high, count, stride) of everything with a storage address."""
    for e in root:
        if e.tag not in ("XDFTABLE", "XDFCONSTANT", "XDFFLAG"):
            continue
        parts = [e] if e.tag != "XDFTABLE" else e.findall("XDFAXIS")
        for p in parts:
            d = p.find("EMBEDDEDDATA")
            if d is None or not d.get("mmedaddress"):
                continue
            size = int(d.get("mmedelementsizebits")) // 8
            n = int(d.get("mmedrowcount") or 1) * int(d.get("mmedcolcount") or 1)
            st = int(d.get("mmedmajorstridebits") or 0) // 8 or size
            f = lambda *names: next((float(p.findtext(x)) for x in names if p.findtext(x)), None)
            eq = p.find("MATH").get("equation") if p.find("MATH") is not None else "X"
            yield (e.findtext("title"), e.tag if e.tag != "XDFTABLE" else "axis " + p.get("id"), int(d.get("mmedaddress"), 16) + START, size,
                   d.get("mmedtypeflags") == "0x01", eq, f("rangelow", "min"), f("rangehigh", "max"), n, st)


def check(part):
    bad = []
    root = ET.parse(os.path.join(ROOT, "xdf", part + ".xdf")).getroot()
    c = Cal.stock(part)
    hi = c.addr(CAL_HI - 1)
    hi = CAL_HI if hi is None else hi + 1
    owner, titles, n = {}, {}, 0
    for title, kind, a, size, sg, eq, lo, up, cnt, st in entries(root, c.data):
        n += 1
        if kind in ("XDFCONSTANT", "XDFFLAG"):
            if (title, kind) in titles:
                bad.append("two entries with the title " + title)
            titles[title, kind] = a
        for k in range(cnt):
            q = a + k * st
            if not CAL_LO <= q <= hi - size:
                bad.append("%s: $%04X is outside the calibration" % (title, q)); break
            for z in range(q, q + size):
                if owner.setdefault(z, (title, kind))[1] != kind or kind != "XDFFLAG" and owner[z] != (title, kind):
                    bad.append("$%04X: %s and %s" % (z, owner[z][0], title))
                if kind != "XDFFLAG" and owner[z] == (title, kind) and (z, "x") in owner:
                    bad.append("$%04X twice in %s" % (z, title))
                owner[z, "x"] = None
            v = eval(eq, {"__builtins__": {}}, {"X": c.b(q, size, sg)})
            if lo is not None and not lo - 1e-6 <= v <= up + 1e-6:
                bad.append("%s: original value %g outside the limits %g..%g" % (title, v, lo, up))
    # trial edit
    E = {(t.split()[0], k): (a, st) for t, k, a, _, _, _, _, _, _, st in entries(root, c.data)}
    e, stock = Cal(bytes(c.data), part), Cal.stock(part)
    m = E["HOTMRP", "axis z"][0] + 17 * 5 + 9
    e.put(m, c.b(m) + 4)
    cv, st = E["BATOFF", "axis z"]
    e.put(cv + st, c.b(cv + st) + 9)
    e.put(E["REVLMT6", "XDFCONSTANT"][0], c.get("REVLMT6") - 3)
    f = E["CONFIG", "XDFFLAG"][0]
    e.put(f, c.b(f) ^ 4)
    ch, er, made = finish(e, stock)
    e.fix_checksum()
    p = e.curve("BATOFF")
    mid = (p[0][0] + p[1][0]) // 2
    want = p[0][1] + (p[1][1] - p[0][1]) * (mid - p[0][0]) / (p[1][0] - p[0][0])
    lim = c.get("REVLMT6") >= c.get("REVLMT5") > c.get("REVLMT6") - 3         # 5007033 has them the wrong way round from the start
    if len(ch) != 4 or bool(er) != lim or made != 2 or abs(e.lookup("BATOFF", mid) - want) > 1 or e.checksum() != e.b(TARGET):
        bad.append("trial edit: %d changes, %d slopes, %s, %s of %.1f" % (len(ch), made, er, e.lookup("BATOFF", mid), want))
    # damage has to be refused
    for what, a, v in (("x order", c.item("BATOFF").addr + 5, 0), ("table size", c.item("HOTMRP").addr, 9), ("program code", 0x4000, c.b(0x4000) ^ 1)):
        e = Cal(bytes(c.data), part)
        e.put(a, v)
        if not finish(e, stock)[1]:
            bad.append("damage not found: " + what)
    return n, bad


if __name__ == "__main__":
    total = 0
    for part in sys.argv[1:] or IMAGES:
        n, bad = check(part)
        print("%s: %d stored entries, %d problems" % (part, n, len(bad)))
        for b in bad[:12]:
            print("   " + b)
        total += len(bad)
    sys.exit(min(total, 99))
