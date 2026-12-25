#!/usr/bin/env python3
"""Spark and knock retard above 104.6 kPa as an option on top of the FUEL16 option, for all 17 images.

    python3 enhanced/spark16-option/build_spark16_option.py --sensor 0.5=0,4.5=250                # all images; sensor: two points of its data sheet
    python3 enhanced/spark16-option/build_spark16_option.py 5007033 --sensor 0.5=0,4.5=250 --cut 180   # simulator only: see --cut
    python3 enhanced/spark16-option/build_spark16_option.py --image 5007033=my.bin --sensor ...    # an edited calibration on the original program

Needs the rebuilt originals in build/ (tools/build.py), vasm, enhanced/map16-option and enhanced/fuel16-option. Source: spark16_option.asm.
Output: build/oem-fast-spark16/, an image, its TunerPro definition and a report. Images are not committed. Simulator only; README.md says what
is proven and how. Remove the option from the repository: python3 tools/remove_option.py spark16
"""
import argparse
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "enhanced", "fuel16-option")]
import build_fuel16_option as f16  # noqa: E402  (sets the other paths)
from fcc_emu import BASES  # noqa: E402
from generate_xdf import parse_symbols  # noqa: E402

m16 = f16.m16
off, COUNT = m16.off, m16.COUNT
BLOCK, LIMIT = 0xDCE0, 0xE000                          # behind the FUEL16 option
SIGNATURE = b"SPARK16\x01"
SW, KNOCK, SENSOR, NOSIGNAL, KD, AD = 8, 9, 10, 11, 15, 35     # offsets in the block: four single values, first cell of both tables
ROWS, COLS, STEP = 7, 17, 64 * COUNT                   # kPa between two rows: 26.25
START_RETARD = [0, 6, 12, 18, 22, 26, 30]              # degrees at 104.6 kPa + n x 26.25: 1.6 degrees per psi, then 1.05. A careful start, no engine has run with it
KNOCK_DEGREES = 8                                      # the largest that a factory image allows (RETMAX of 4874162 and 4874165)
NO_SIGNAL, NO_SIGNAL_DEGREES = 5, 5                    # the monitor of code 16 calls 4 steps or less no signal
DLTKNK, KNARPM, KNARPX, KNACLT = 0xBB93, 0xBB89, 0xBB8A, 0xBB8B
FACTORY_DLTKNK = [(31, 15), (94, 36), (116, 64), (141, 86), (175, 130), (198, 168)]     # 5269709, from which Mopar made 5007033
FACTORY_AVERAGE = (18, 69, 155)                        # KNARPM, KNARPX, KNACLT of all factory images
PLACES = {
    "PATH": (0xA75A, "13 65 80 4E", "7E ?? ?? FF", "SparkPath"),
    "SUM": (0xA91B, "9B F4 28 09 4D 2A 04 86 7F 20 02 86 80", "BD ?? ?? 20 08" + 8 * " FF", "SparkSum"),
    "SCATTER": (0xABA1, "96 71 9A 65", "BD ?? ?? 01", "ScatterFlags"),
    "RETMAX": (0xAD04, "BD FA 9D", "BD ?? ??", "KnockLimit"),
    "DLTKNK": (0xAD0E, "BD FA 9D", "BD ?? ??", "KnockThreshold"),
    "MAXRTD": (0x8959, "BD FA 9D", "BD ?? ??", "KnockLimit"),
    "TIME49": (0x7E1E, "18 8F BD FA CF", "BD ?? ?? 01 01", "SparkTime"),
    "TIME29": (0x829C, "18 8F BD FA CF", "BD ?? ?? 01 01", "SparkTime"),
}
NEAR = (0x7EA2, 0x7F1E, 0x8311, 0x838A)                # edge 49: coil A, coil B; edge 29: coil A, coil B
for n, a in enumerate(NEAR):
    PLACES["NEAR%d" % n] = (a, "1A 83 00 20 25 0E", "BD ?? ?? 25 0F 01", "SparkNear")
    PLACES["AHEAD%d" % n] = (a + 14, "1A 83 00 20 24 03", "BD ?? ?? 24 04 01", "SparkAhead")
ADDRESSES = dict(ScaleYbyA=0xFACF, Lookup3D=0xB437, Lookup4Byte=0xFA9D, RET_IDLE=0xA7AC, RET_OPEN=0xA75E)


def rpm_columns(part):
    from calib import Cal
    from gen_xdf import axis_labels
    cal = Cal.stock(part)
    return [int(x) for x in axis_labels(cal, next(i for i in cal.items if i.name == "WOTMRP").ann["cols"], COLS)[0]]


def curve(points, x):
    if x <= points[0][0]:
        return points[0][1]
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        if x <= x1:
            return y0 + (y1 - y0) * (x - x0) / (x1 - x0)
    return points[-1][1]


def threshold_row(rom, img):
    """Knock threshold over the average signal at the speeds of the columns, as the image has it below 104.6 kPa. Without knock control
    (5007033: 254 steps everywhere) that of the factory image from which it was made. Returns (row, where from)."""
    a = off(img.addr(DLTKNK))
    points = [(rom[a + 1 + 4 * k], rom[a + 2 + 4 * k]) for k in range(rom[a])]
    own = min(y for _, y in points) < 200
    return [round(curve(points if own else FACTORY_DLTKNK, x / 32)) for x in rpm_columns(img.part)], "DLTKNK of the image" if own else "DLTKNK of 5269709"


def advance_table(path):
    if not path:
        return [[-x] * COLS for x in START_RETARD]
    t = json.load(open(path))
    if len(t) != ROWS or any(len(r) != COLS or any(not -60 <= x <= 20 for x in r) for r in t):
        raise SystemExit("--advance: %d rows of %d numbers, degrees from -60 to 20, negative = later" % (ROWS, COLS))
    return t


def assemble(img, vasm, threshold, advance, knock, switch):
    equ = {k: img.addr(a) for k, a in ADDRESSES.items()}
    equ.update(AT_BLOCK=BLOCK, CAL_SWITCH=switch, CAL_KNOCK_LIMIT=round(knock * 2), CAL_SENSOR_MIN=NO_SIGNAL, CAL_SENSOR_RETARD=2 * NO_SIGNAL_DEGREES)
    src = open(os.path.join(HERE, "spark16_option.asm")).read()
    row = lambda v: "        dc.b    " + ",".join(str(x & 255) for x in v)
    src = src.replace("        CAL_THRESHOLD\n", row(threshold) + "\n").replace("        CAL_ADVANCE\n", "\n".join(row([round(2 * x) for x in r]) for r in advance) + "\n")
    with tempfile.TemporaryDirectory() as d:
        a, lst, obj = (os.path.join(d, x) for x in ("a.asm", "a.lst", "a.bin"))
        with open(a, "w") as h:
            h.write("".join("%s equ $%04X\n" % (n, x) for n, x in equ.items()) + src)
        subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-L", lst, "-o", obj, a], check=True)
        return open(obj, "rb").read(), {k.upper(): v for k, v in parse_symbols(Path(lst)).items()}


def apply(rom, img, vasm, advance=None, knock=KNOCK_DEGREES, switch=1):
    """rom: image with the FUEL16 option. Returns (image, symbols, list of (name, address, old, new))."""
    if not 0 <= knock <= 20:
        raise SystemExit("--knock: 0 to 20 degrees")
    code, sym = assemble(img, vasm, threshold_row(rom, img)[0], advance or advance_table(None), knock, switch)
    new, places, seen = bytearray(rom), [], set()
    assert BLOCK + len(code) <= LIMIT and set(rom[off(BLOCK):off(LIMIT)]) == {0xFF}, "%s: no free ROM at $%04X" % (img.part, BLOCK)
    jobs = [("NEW_CODE", BLOCK, b"\xff" * len(code), code)]
    for name, (a, old, text, label) in PLACES.items():
        jobs.append((name, img.addr(a), bytes.fromhex(old), bytes.fromhex(text.replace("?? ??", "%04X" % sym[label.upper()]))))
    window = [off(img.addr(a)) for a in (KNARPM, KNARPX, KNACLT)]
    if rom[window[0]] >= 0xF0 and rom[window[2]] >= 0xF0:       # 5007033: the average of the signal is never measured. Below 104.6 kPa its threshold is 255 all the same
        jobs += [("AVERAGE%d" % n, a + 0x1200, rom[a:a + 1], bytes([v])) for n, (a, v) in enumerate(zip(window, FACTORY_AVERAGE))]
    for name, a, old, b in jobs:
        assert len(old) == len(b) and rom[off(a):off(a) + len(old)] == old, "%s: %s at $%04X is not the expected code" % (img.part, name, a)
        r = set(range(a, a + len(b)))
        assert not r & seen, name
        seen |= r
        new[off(a):off(a) + len(b)] = b
        places.append((name, a, old, b))
    m16.fix_checksum(new)
    assert new[off(BLOCK):off(BLOCK) + 8] == SIGNATURE and all(x == y or k + 0x1200 in seen | {0xFF50} for k, (x, y) in enumerate(zip(rom, new)))
    return bytes(new), sym, places


def build(part, vasm, s=m16.STOCK, cut=m16.CUT_KPA, path=None, fuel=None, **kw):
    """Everything from the original on. fuel: arguments of the FUEL16 option. Returns (image, symbols, places, FUEL16 image, Image)."""
    base, _, _, _, img = f16.build(part, vasm, s, cut, path, **fuel or {})
    new, sym, places = apply(base, img, vasm, **kw)
    return new, sym, places, base, img


def xdf_items(X, cal):
    from xml.etree.ElementTree import SubElement
    from gen_xdf import START, axis_labels
    f16.xdf_items(X, cal)
    cat = "SPARK16 option"
    cols, text = axis_labels(cal, next(i for i in cal.items if i.name == "WOTMRP").ann["cols"], COLS)

    def table(title, desc, addr, rows, rt, signed, units, dec, lo, hi, eq, name):
        e = X.element("XDFTABLE", title, desc + " $%04X." % addr, [cat])
        X.label_axis(e, "x", cols, text)
        X.label_axis(e, "y", rows, rt)
        a = SubElement(e, "XDFAXIS", id="z")
        SubElement(a, "EMBEDDEDDATA", mmedtypeflags="0x01" if signed else "0x00", mmedaddress="0x%X" % (addr - START), mmedelementsizebits="8",
                   mmedrowcount=str(len(rows)), mmedcolcount=str(COLS), mmedmajorstridebits="0", mmedminorstridebits="0")
        for n, v in (("units", units), ("decimalpl", dec), ("min", lo), ("max", hi), ("outputtype", "1")):
            SubElement(a, n).text = v
        e.set("flags", "0x30")
        X.math(a, eq)
        X.claim(range(addr, addr + len(rows) * COLS), name)

    table("SPARK16AD Spark change above 104.6 kPa", "Added to the full-throttle map WOTMRP at its top row (or to HOTMRP where that is later). Negative = later. Row 104.6 should stay 0, otherwise the spark jumps there. "
          "The values of the build are a careful start, not a calibration. Used above 104.6 kPa only.", BLOCK + AD, ["%.1f" % (255 * COUNT + STEP * r) for r in range(ROWS)], "MAP, kPa absolute", True, "degrees", "1", "-64.0", "63.5", "X*0.5", "SPARK16AD")
    table("SPARK16KD Knock threshold above 104.6 kPa", "Knock signal over the average signal that counts as knock. Lower = more sensitive.", BLOCK + KD, ["threshold"], "", False, "V", "2", "0.00", "5.00", "X*0.019608", "SPARK16KD")
    for o, name, unit, eq, hi, dec, text in (
            (SW, "SPARK16SW Switch", "", "X", 255, 0, "0 = spark and knock retard as without this option, 1 = own values above 104.6 kPa."),
            (KNOCK, "SPARK16KL Largest knock retard", "degrees", "X*0.5", 127.5, 1, "Above 104.6 kPa instead of MAXRTD and RETMAX."),
            (SENSOR, "SPARK16KM Knock signal below this is none", "V", "X*0.019608", 5, 2, "Broken wire or missing knock sensor. 0 = no check."),
            (NOSIGNAL, "SPARK16KF Retard without knock signal", "degrees", "X*0.5", 63.5, 1, "Taken off the spark above 104.6 kPa as long as the knock sensor gives no signal.")):
        a = BLOCK + o
        e = X.element("XDFCONSTANT", name, text + " $%04X." % a, [cat], "0xC")
        SubElement(e, "EMBEDDEDDATA", mmedaddress="0x%X" % (a - START), mmedelementsizebits="8", mmedtypeflags="0x00")
        for n, v in (("units", unit), ("decimalpl", str(dec)), ("outputtype", "1"), ("rangelow", "0.000000"), ("rangehigh", "%.6f" % hi)):
            SubElement(e, n).text = v
        X.math(e, eq)
        X.claim(range(a, a + 1), name)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("parts", nargs="*")
    p.add_argument("--image", metavar="PART=FILE", action="append", help="an edited calibration on the unchanged program; PART is the original it was made from")
    p.add_argument("--sensor", metavar="V1=KPA1,V2=KPA2", help="two points of the data sheet of the MAP sensor, absolute pressure. Without it the original sensor: then nothing above 104.6 kPa is ever seen and the option rests")
    p.add_argument("--cut", type=float, default=m16.CUT_KPA, help="fuel cut above this absolute pressure, kPa (default %(default)s). The tables above it are starting values that no engine has seen; raise it step by step while calibrating")
    p.add_argument("--rail", default="mapfac", metavar="KPA|manifold|mapfac", help="as for the FUEL16 option")
    p.add_argument("--ve", metavar="JSON", help="as for the FUEL16 option")
    p.add_argument("--duty", type=float, default=f16.DUTY_PERCENT, help="as for the FUEL16 option (default %(default)s)")
    p.add_argument("--advance", metavar="JSON", help="table SPARK16AD, degrees, negative = later: 7 rows of 17 numbers")
    p.add_argument("--knock", type=float, default=KNOCK_DEGREES, metavar="DEGREES", help="largest knock retard above 104.6 kPa (default %(default)s)")
    p.add_argument("--out", default=os.path.join(ROOT, "build", "oem-fast-spark16"))
    k = p.parse_args()
    vasm = m16.find_vasm()
    s = m16.sensor_line(k.sensor) if k.sensor else m16.STOCK
    rail = k.rail if k.rail == "mapfac" else None if k.rail == "manifold" else float(k.rail)
    jobs = [(x, None) for x in k.parts] + [tuple(x.split("=", 1)) for x in k.image or []] or [(x, None) for v in BASES.values() for x in v]
    os.makedirs(k.out, exist_ok=True)
    summary = {}
    for part, path in jobs:
        new, sym, places, base, img = build(part, vasm, s, k.cut, path, dict(rail=rail, ve=f16.ve_table(k.ve), duty=k.duty), advance=advance_table(k.advance), knock=k.knock)
        name = (Path(path).stem if path else part) + "-OEM-FAST-SPARK16" + ("" if m16.is_stock(s) else "-SENSOR-%d-KPA" % round(s["max"] * COUNT))
        with open(os.path.join(k.out, name + ".bin"), "wb") as f:
            f.write(new)
        m16.write_xdf(new, part, os.path.join(k.out, name + ".xdf"), xdf_items)
        row, source = threshold_row(base, img)
        summary[name] = dict(sha256=hashlib.sha256(new).hexdigest(), sensor=s, cut_kpa=k.cut, knock_degrees=k.knock, knock_threshold=row, knock_threshold_from=source, code="%04X-%04X" % (BLOCK, sym["END_OPTION"] - 1),
                             places=[dict(place=n, address="%04X" % a, old=o.hex(), new=b.hex()) for n, a, o, b in places if n != "NEW_CODE"])
        print("%s: option %d bytes, knock threshold from %s%s, sha256 %s" % (name, sym["END_OPTION"] - BLOCK, source, ", average signal measured again" if any(n == "AVERAGE0" for n, *_ in places) else "", summary[name]["sha256"]))
    if k.cut > m16.CUT_KPA:
        print("Fuel cut at %.0f kPa: spark, knock threshold and fuel above 104.6 kPa are starting values until they are calibrated on this engine." % k.cut)
    with open(os.path.join(k.out, "report.json"), "w") as f:
        json.dump(summary, f, indent=1)


if __name__ == "__main__":
    main()
