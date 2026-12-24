#!/usr/bin/env python3
"""Generate the TunerPro definitions xdf/<part>.xdf of the original images from the annotations.

    python3 tools/gen_xdf.py                         # all 17 images
    python3 tools/gen_xdf.py 5007033                 # one image
    python3 tools/gen_xdf.py --bin edited.bin out.xdf    # for an edited image (points of curves, axis labels)

One file per image, because addresses, numbers of points and axis labels differ. The layout is XDF 1.60, the same as in
neon-sbec3-firmware. After editing in TunerPro the image must go through tools/fixcal.py: TunerPro knows neither the stored
slopes of the curves nor the checksum. Text is plain ASCII, because TunerPro does not agree with itself about encodings.
"""
import argparse, bisect, os, sys
from xml.etree.ElementTree import Element, ElementTree, SubElement, indent

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from calib import IDENT, IMAGES, NFAULTS, ROOT, START, Cal, SIZE  # noqa: E402
from cal_units import UNITS  # noqa: E402
from gen_cal_docs import SECTIONS, XNAME, XUNIT  # noqa: E402
from gen_fault_docs import FLASH, PCODE  # noqa: E402

FIRST = "Start here"
MAPS = "Main maps"
MAIN = ["B829", "BAE6", "BEC9", "C0CA", "BFED", "B94D", "C1C3", "C220", "C166"]
RAWTEXT = {"direct": "", "raw": ""}
LISTS = {   # ref: (rows, columns, offset, row labels, column labels, unit, signed, text)
    "BD91": [(3, 3, 0, ["MAP band %d" % i for i in (1, 2, 3)], ["rpm band %d" % i for i in (1, 2, 3)], None, False,
              "Only codes that stand in the list at $8230-$823B work, any other code means 0. Bands: LBD8D-LBD90.")],
    "C477": [(1, 2, 0, ["limit"], ["low / middle", "middle / high"], "rpm", False, "Limits of the rpm bands."),
             (1, 2, 2, ["limit"], ["low / middle", "middle / high"], "map", False, "Limits of the MAP bands."),
             (10, 2, 4, None, ["towards rich", "towards lean"], "trim", False, "Trim added per pass until the total below is reached."),
             (10, 2, 24, None, ["towards rich", "towards lean"], "trim", False, "Total trim change after the sensor has switched.")],
    "C4A3": [(1, 2, 0, ["limit"], ["low / middle", "middle / high"], "rpm", False, "Limits of the rpm bands."),
             (1, 2, 2, ["limit"], ["low / middle", "middle / high"], "map", False, "Limits of the MAP bands."),
             (10, 2, 4, None, ["sensor lean", "sensor rich"], "trim", True, "Trim step while the sensor stays on one side."),
             (10, 2, 24, None, ["sensor lean", "sensor rich"], None, False, "Time on one side before each step.")],
    "C55F": [(1, 10, 0, ["skip count"], [str(i) for i in range(10)], None, False, "Column = number of the cylinder pattern.")],
    "CB64": [(2, 2, 0, ["MAP", "rpm"], ["high", "low"], None, False, "MAP x 0.41 kPa, rpm x 32.")],
    "CB68": [(2, 2, 0, ["MAP", "rpm"], ["high", "low"], None, False, "MAP x 0.41 kPa, rpm x 32.")],
    "CB76": [(3, 1, 0, ["count 0", "count 1", "count 2"], ["ratio"], "w256", False, "")],
    "CB7C": [(3, 1, 0, ["count 0", "count 1", "count 2"], ["ratio"], "w256", False, "")],
    "CB86": [(2, 2, 0, ["step", "total"], ["towards rich", "towards lean"], "trim", False, "")],
    "CB8A": [(2, 2, 0, ["step", "time"], ["sensor lean", "sensor rich"], None, True, "")],
    "CCB8": [(2, 2, 0, ["step", "total"], ["towards rich", "towards lean"], "trim", False, "")],
    "CCBC": [(2, 2, 0, ["step", "time"], ["sensor lean", "sensor rich"], None, True, "")],
    "CCE0": [(2, 2, 0, ["step", "total"], ["towards rich", "towards lean"], "trim", False, "")],
    "CCE4": [(2, 2, 0, ["step", "time"], ["sensor lean", "sensor rich"], None, True, "")]}
STEPS = {"C549": ("rpm", "rpm above target, from"), "C554": (None, "events, from"), "CDDE": ("rpm", "rpm, from")}
CELLS = ["%s rpm, %s MAP" % (r, m) for m in ("low", "middle", "high") for r in ("low", "middle", "high")] + ["throttle closed"]


def ascii(s):
    for a, b in (("\u00b0C", "deg C"), ("\u00b0", " deg"), ("\u2013", "-"), ("\u2014", "-"), ("\u00d7", "x"), ("\u2192", "->"), ("`", ""), ("\u03bb", "lambda"),
                 ("\u2019", "'"), ("\u00b1", "+-"), ("\u2011", "-")):
        s = s.replace(a, b)
    return s.encode("ascii", "replace").decode()


def scale(unit):
    """(factor, offset, decimals, text) of a unit; raw numbers without scale."""
    if unit == "w256":
        return 1 / 256.0, 0, 3, ""
    if unit is None:
        return 1, 0, 0, ""
    _, k, off, dec, en, _, _, _ = UNITS[unit]
    return (1, 0, 0, "") if k is None else (k, off, dec, ascii(en).strip())


def equation(unit):
    k, off, _, _ = scale(unit)
    s = "X" if k == 1 else "X*%.10g" % k
    return s + ("%+g" % off if off else "")


class Xdf:
    def __init__(self, cal, title):
        self.cal = cal
        self.root = Element("XDFFORMAT", version="1.60")
        h = self.header = SubElement(self.root, "XDFHEADER")
        SubElement(h, "flags").text = "0x1"
        SubElement(h, "deftitle").text = title
        SubElement(h, "description").text = ("1995 Neon FCC, base %s. Generated by tools/gen_xdf.py of github.com/DDex89/neon-fcc-firmware. "
                                             "After every edit run tools/fixcal.py on the saved image: it makes the slopes of the curves and the checksum." % cal.base)
        SubElement(h, "author").text = "neon-fcc-firmware"
        SubElement(h, "BASEOFFSET", offset="0", subtract="0")
        SubElement(h, "DEFAULTS", datasizeinbits="8", sigdigits="4", outputtype="1", signed="0", lsbfirst="0", float="0")
        SubElement(h, "REGION", type="0xFFFFFFFF", startaddress="0x0", size="0x%X" % SIZE, regionflags="0x0", name="Binary",
                   desc="ROM $1200-$FFFF, file offset = address - $1200")
        self.cats, self.uid, self.used = [], 0x100, {}
        self.count = {"XDFTABLE": 0, "XDFCONSTANT": 0, "XDFFLAG": 0}

    def category(self, name):
        name = ascii(name)
        if name not in self.cats:
            SubElement(self.header, "CATEGORY", index="0x%X" % len(self.cats), name=name)
            self.cats.append(name)
        return self.cats.index(name) + 1

    def element(self, tag, title, desc, cats, flags="0x0"):
        self.uid += 1
        self.count[tag] += 1
        e = SubElement(self.root, tag, uniqueid="0x%X" % self.uid, flags=flags)
        SubElement(e, "title").text = ascii(title)
        SubElement(e, "description").text = ascii(desc)
        for i, c in enumerate(cats):
            SubElement(e, "CATEGORYMEM", index=str(i), category=str(self.category(c)))
        return e

    def claim(self, addrs, title):
        for a in addrs:
            if a in self.used:
                raise ValueError("$%04X belongs to %s and %s" % (a, self.used[a], title))
            self.used[a] = title

    @staticmethod
    def math(e, eq):
        SubElement(SubElement(e, "MATH", equation=eq), "VAR", id="X")

    def stored_axis(self, t, axis, addr, count, unit, stride, title):
        _, _, dec, text = scale(unit)
        a = SubElement(t, "XDFAXIS", id=axis, uniqueid="0x0")
        SubElement(a, "EMBEDDEDDATA", mmedtypeflags="0x00", mmedaddress="0x%X" % (addr - START), mmedelementsizebits="8", mmedcolcount=str(count),
                   mmedmajorstridebits=str(stride), mmedminorstridebits="0")
        SubElement(a, "units").text = text
        SubElement(a, "indexcount").text = str(count)
        SubElement(a, "decimalpl").text = str(dec)
        SubElement(a, "embedinfo", type="1")
        SubElement(a, "outputtype").text = "1"
        SubElement(a, "DALINK", index="0")
        self.math(a, equation(unit))
        self.claim(range(addr, addr + count * stride // 8, stride // 8), title)

    def label_axis(self, t, axis, labels, text=""):
        a = SubElement(t, "XDFAXIS", id=axis, uniqueid="0x0")
        SubElement(a, "units").text = ascii(text)
        SubElement(a, "indexcount").text = str(len(labels))
        SubElement(a, "outputtype").text = "4"
        SubElement(a, "DALINK", index="0")
        self.math(a, "X")
        for i, v in enumerate(labels):
            SubElement(a, "LABEL", index=str(i), value=ascii(v))

    def cells(self, t, addr, rows, cols, unit, sg, lim, title, stride=0, size=1):
        k, off, dec, text = scale(unit)
        a = SubElement(t, "XDFAXIS", id="z")
        SubElement(a, "EMBEDDEDDATA", mmedtypeflags="0x01" if sg else "0x00", mmedaddress="0x%X" % (addr - START), mmedelementsizebits=str(8 * size),
                   mmedrowcount=str(rows), mmedcolcount=str(cols), mmedmajorstridebits=str(stride), mmedminorstridebits="0")
        SubElement(a, "units").text = text
        SubElement(a, "decimalpl").text = str(dec)
        t.set("flags", "0x30")
        for tag, v in zip(("min", "max"), sorted((lim[0] * k + off, lim[1] * k + off))):
            SubElement(a, tag).text = "%.6f" % v
        SubElement(a, "outputtype").text = "1"
        self.math(a, equation(unit))
        step = stride // 8 or size
        self.claim([addr + step * i + j for i in range(rows * cols) for j in range(size)], title)

    def constant(self, title, desc, cats, addr, unit, size, sg, lim):
        k, off, dec, text = scale(unit)
        e = self.element("XDFCONSTANT", title, desc, cats, "0xC")
        SubElement(e, "EMBEDDEDDATA", mmedaddress="0x%X" % (addr - START), mmedelementsizebits=str(8 * size), mmedtypeflags="0x01" if sg else "0x00")
        SubElement(e, "units").text = text
        SubElement(e, "decimalpl").text = str(dec)
        SubElement(e, "outputtype").text = "1"
        lo, hi = sorted((lim[0] * k + off, lim[1] * k + off))
        SubElement(e, "rangelow").text = "%.6f" % lo
        SubElement(e, "rangehigh").text = "%.6f" % hi
        self.math(e, equation(unit))
        self.claim(range(addr, addr + size), title)

    def flag(self, title, desc, cats, addr, bit):
        e = self.element("XDFFLAG", title, desc, cats)
        SubElement(e, "EMBEDDEDDATA", mmedaddress="0x%X" % (addr - START), mmedelementsizebits="8")
        SubElement(e, "mask").text = "0x%02X" % (1 << bit)
        self.used[addr] = title

    def write(self, path):
        indent(self.root, space=" ")
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        ElementTree(self.root).write(path, encoding="utf-8", xml_declaration=True)


def xname(v):
    return XNAME[v][0] if v in XNAME else {"CoolantTemp": "coolant", "MapValue": "MAP", "EngineRpm_HB": "engine speed", "ChargeTemp": "intake air", "BaroPressure": "barometric pressure",
                                           "BatteryVolts": "battery voltage", "TPSOverMINTHR": "throttle opening", "TpsVolts": "throttle voltage"}.get(v, v)


def axis_labels(cal, src, n):
    var, via = src
    if via == "direct":
        return [str(i + 1) for i in range(n)], "step"
    unit = XUNIT.get(var)
    k, off, dec, text = scale(unit)
    lab = ["not reached" if p is None else "%.*f" % (dec, p * k + off) for p in cal.positions(src, n)]
    return lab, (xname(var) + (", " + text if text else ""))


def short(s, n=95):
    s = s.split("; ")[0]
    return s if len(s) <= n else s[:n].rsplit(" ", 1)[0] + " ..."


def generate(cal, path):
    X = Xdf(cal, "FCC %s (%s)" % (cal.part, cal.base))
    X.category(FIRST), X.category(MAPS)
    starts = [s[0] for s in SECTIONS]
    absent, inside = [], []
    for i in cal.items:
        ref = i.ref
        if IDENT[0] <= ref < IDENT[1] and not i.extra:
            continue
        if i.addr in X.used:                    # second byte of a 16-bit item that also has a name of its own
            inside.append(i.name)
            continue
        en = i.ann["en"]
        sect = SECTIONS[max(bisect.bisect_right(starts, ref) - 1, 0)][1]
        cats = [sect]
        key = "%04X" % ref
        real = not (i.name.startswith("L") and i.name[1:] == key)
        title = "%s %s" % (i.name, short(en)) if real or i.extra else "%s %s" % (i.name, short(en))
        where = "$%04X" % i.addr + ("" if i.addr == ref or i.extra else " ($%04X in the documentation)" % ref)
        desc = "%s. %s." % (en.rstrip("."), where)
        lo, hi, why = i.limits()
        if why:
            desc += " Entry limited: %s." % why
        if i.unit == "2d":
            p = cal.curve(i)
            if p is None:
                absent.append(i.name)
                continue
            y, x = i.ann.get("y"), i.ann.get("x")
            sg = i.interp == "signed" or y in ("deg", "trim", "stepsS")
            how = {"steps": " Staircase: the value holds until the next x (the factory stores slope 0).", "zero256": " 0 stands for 256, a factor of 1."}.get(i.interp, "")
            e = X.element("XDFTABLE", title, desc + " x = %s. Below the first and above the last x the end value holds; x must rise. Room for %d points.%s" % (
                xname(x), cal.room(i), how), cats)
            X.label_axis(e, "x", ["value"])
            X.stored_axis(e, "y", i.addr + 1, len(p), XUNIT.get(x), 32, title)
            X.cells(e, i.addr + 2, len(p), 1, y, sg, (-128, 127) if sg else (0, 255), title, stride=32)
        elif i.unit == "3d":
            m = cal.map3(i)
            if m is None or any(s[1] not in (None, "raw", "direct") and cal.curve(s[1]) is None for s in (i.ann["rows"], i.ann["cols"])):
                absent.append(i.name)
                continue
            r, c, sg, ax, a = m
            if key in MAIN:
                cats = [MAPS, sect]
            rl, rt = axis_labels(cal, i.ann["rows"], r)
            via = [s[1] for s in (i.ann["rows"], i.ann["cols"]) if s[1] not in (None, "raw", "direct")]
            e = X.element("XDFTABLE", title, desc + " Rows: %s.%s" % (
                rt, " Labels come from the coordinate curves %s; after a change of those curves make the XDF again." % " and ".join(cal.item(v).name for v in via) if via else ""), cats)
            if ax:
                X.stored_axis(e, "x", ax, c, XUNIT.get(i.ann["cols"][0]), 8, title)
            else:
                cl, ct = axis_labels(cal, i.ann["cols"], c)
                X.label_axis(e, "x", cl, ct)
            X.label_axis(e, "y", rl, rt)
            X.cells(e, a, r, c, i.ann.get("y"), sg, (-128, 127) if sg else (0, 255), title)
        elif i.unit == "step":
            n = cal.b(i.addr)
            u, t = STEPS[key]
            e = X.element("XDFTABLE", title, desc + " From the highest limit downwards; the first line whose limit is reached counts.", cats)
            X.label_axis(e, "x", ["pattern"])
            X.stored_axis(e, "y", i.addr + 1, n, u, 16, title)
            X.cells(e, i.addr + 2, n, 1, None, False, (0, 9), title, stride=16)
        elif i.unit == "list":
            for r, c, o, rl, cl, u, sg, text in LISTS[key]:
                size = 2 if u == "w256" else 1
                e = X.element("XDFTABLE", title + ("" if len(LISTS[key]) == 1 else ": " + text.rstrip(".")), desc + (" " + text if text else ""), cats)
                X.label_axis(e, "x", cl)
                X.label_axis(e, "y", rl or CELLS)
                X.cells(e, i.addr + o, r, c, u, sg, (0, 65535) if size == 2 else (-128, 127) if sg else (0, 255), title, size=size)
        elif i.ann.get("bits"):
            for bit, (bt, _) in i.ann["bits"].items():
                X.flag("%s bit %s: %s" % (i.name, bit, short(bt)), bt + ". " + where + ".", [FIRST, sect] if key in ("B811", "B812") else cats, i.addr, int(bit))
        else:
            X.constant(title, desc, cats, i.addr, i.unit if UNITS[i.unit][1] is not None else None, i.bytes, i.signed, (lo, hi))
    for n in range(NFAULTS):
        a, d = cal.fault(n)
        code = "P%02X%02X" % (d[6], d[7]) if d[6] or d[7] else ""
        if not d[2] and not code or not d[3] and not code:
            continue
        name = "Fault %d: code %X%s %s" % (n, d[2], " / " + code if code else "", PCODE[code][0] if code in PCODE else FLASH[d[2]][0] if d[2] in FLASH else "")
        X.flag(name + ", enabled", "Without this bit the fault is never stored. $%04X." % (a + 3), ["Fault codes"], a + 3, 7)
        X.constant(name + ", count", "Failed checks before the fault is stored (0 or 1: at once). $%04X." % (a + 1), ["Fault codes"], a + 1, None, 1, False, (0, 255))
    X.write(path)
    X.inside = inside
    return X, absent


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("parts", nargs="*")
    ap.add_argument("--bin", nargs=2, metavar=("BIN", "XDF"))
    ap.add_argument("--part", help="with --bin: the original the image was made from")
    a = ap.parse_args()
    if a.bin:
        jobs = [(Cal(open(a.bin[0], "rb").read(), a.part), a.bin[1])]
    else:
        jobs = [(Cal.stock(p), os.path.join(ROOT, "xdf", p + ".xdf")) for p in (a.parts or IMAGES)]
    for cal, path in jobs:
        X, absent = generate(cal, path)
        print("%s: %d tables and curves, %d constants, %d flags, %d bytes%s" % (
            os.path.relpath(path), X.count["XDFTABLE"], X.count["XDFCONSTANT"], X.count["XDFFLAG"], len(X.used),
            ("; not used by this image: " + ", ".join(absent) if absent else "") + ("; part of a 16-bit item: " + ", ".join(X.inside) if X.inside else "")))


if __name__ == "__main__":
    main()
