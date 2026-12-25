#!/usr/bin/env python3
"""Fuel above 104.6 kPa as an option on top of the MAP16 option, for all 17 images.

    python3 enhanced/fuel16-option/build_fuel16_option.py --sensor 0.5=0,4.5=250                  # all images; sensor: two points of its data sheet
    python3 enhanced/fuel16-option/build_fuel16_option.py 5007033 --sensor 0.5=0,4.5=250 --cut 180   # simulator only: see --cut
    python3 enhanced/fuel16-option/build_fuel16_option.py --image 5007033=my.bin --sensor ...      # an edited calibration on the original program

Needs the rebuilt originals in build/ (tools/build.py), vasm and enhanced/map16-option. Source: fuel16_option.asm. Output: build/oem-fast-fuel16/,
an image, its TunerPro definition and a report. Images are not committed. Simulator only; README.md says what is proven and how.
Remove the option from the repository: python3 tools/remove_option.py fuel16
"""
import argparse
import hashlib
import json
import math
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "enhanced", "map16-option")]
import build_map16_option as m16  # noqa: E402  (sets the other paths)
from fcc_emu import BASES  # noqa: E402
from generate_xdf import parse_symbols  # noqa: E402

off, COUNT = m16.off, m16.COUNT
BLOCK, LIMIT = 0xDB20, 0xE000                          # behind the MAP16 option
SIGNATURE = b"FUEL16\x01"
SW, DUTY, FROM, PR, VE, BR = 7, 8, 10, 15, 27, 146     # offsets in the block: switch, limit, its pressure, first cell of both tables, speed for barometric pressure
PR_COLS, VE_ROWS, VE_COLS, STEP = 9, 7, 17, 64 * COUNT  # kPa between two columns or rows: 26.25
DUTY_PERCENT = 85                                      # of the time of a cycle, without dead time
BARO_RPM = 1536                                        # above this speed a higher manifold pressure is boost and not better air
BARO_DOWN = 64                                         # passes per step down of barometric pressure, about a second: longer than a turbocharger needs to fill the manifold
LCACA = 0xCACA
NOP = "FF"
PLACES = {
    "PRODUCT": (0x8A9F, "96 8B B0 BE B9 24 02 86 00 F6 BE B8 3D 01 01 01", "BD ?? ?? 20 0B" + 11 * NOP, "FuelProduct"),
    "CORRECT": (0x8AD3, "DD A1 96 9E", "BD ?? ?? 01", "FuelCorrect"),
    "PREPARE": (0x7828, "B7 04 52", "BD ?? ??", "FuelPrepare"),
    "ENRICH": (0x7402, "13 65 01 38", "7E ?? ?? FF", "EnrichSelect"),
    "DUTY_ON": (0x7086, "7E @@ON", "7E ?? ??", "DutyFuelOn"),
    "DUTY_OFF": (0x71C3, "7E @@OFF", "7E ?? ??", "DutyFuelOff"),
    "BARO": (0xE876, "96 81 B1 @@UP", "7E ?? ??" + 2 * NOP, "BaroHigher"),
}
ADDRESSES = dict(ScaleYbyA=0xFACF, ScaleYbyD=0xFC0E, Lookup3D=0xB437, MAPMIN=0xBEB9, DFPART=0xBEB8, RET_PART=0x743E, RET_FULL=0x7406, RET_ON_CUT=0x70B6, RET_OFF_CUT=0x71E5, BARO_UP_TIME=0xCAC9, RET_BARO_KEEP=0xE8C7, RET_BARO_HIGHER=0xE87B)
MAPFAC = 0xBEBA


def rail_pressure(rom, img):
    """Fuel pressure over the air outside, from the curve MAPFAC of the image: its two ends are the pulse at no and at full vacuum, and the flow
    of an injector goes with the root of the pressure across it. None: flat curve, the pressure regulator follows the manifold."""
    a = off(img.addr(MAPFAC))
    n = rom[a]                                         # number of points, then x, y, slope of each; the last one has no slope
    points = [(rom[a + 1 + 4 * k], rom[a + 2 + 4 * k]) for k in range(n)]
    if n == 1:
        return None
    if points[0][0] or points[-1][0] != 255:
        raise SystemExit("%s: MAPFAC does not run from 0 to 104.6 kPa, give the fuel pressure with --rail" % img.part)
    y0, y1 = points[0][1], points[-1][1]
    r = (y0 / y1) ** 2 if y1 else 1
    return 255 * COUNT / (r - 1) if r > 1.02 else None


def pressure_row(rail):
    """Longer pulse at 0, 26.25 ... 210 kPa of boost, in 1/256."""
    if rail is None:
        return [0] * PR_COLS
    out = []
    for k in range(PR_COLS):
        left = max(rail - k * STEP, 1)
        out.append(min(255, round(256 * (math.sqrt(rail / left) - 1))))
    return out


def ve_table(path):
    if not path:
        return [[0] * VE_COLS for _ in range(VE_ROWS)]
    t = json.load(open(path))
    if len(t) != VE_ROWS or any(len(r) != VE_COLS or any(not -50 <= x <= 49.6 for x in r) for r in t):
        raise SystemExit("--ve: %d rows of %d numbers, percent from -50 to 49.6" % (VE_ROWS, VE_COLS))
    return [[round(x * 2.56) for x in r] for r in t]


def assemble(img, vasm, sym16, rail, ve, duty, switch, baro_rpm):
    equ = {k: img.addr(a) for k, a in ADDRESSES.items()}
    equ.update(AT_BLOCK=BLOCK, CAL_SWITCH=switch, CAL_DUTY=round(duty / 100 * 120 / (4e-6 * 32 * 256)), CAL_DUTY_FROM=round(m16.CUT_KPA / COUNT), CAL_BARO_RPM=baro_rpm // 32, OverboostOn=sym16["OVERBOOSTFUELON"], OverboostOff=sym16["OVERBOOSTFUELOFF"])
    src = open(os.path.join(HERE, "fuel16_option.asm")).read()
    row = lambda v: "        dc.b    " + ",".join(str(x & 255) for x in v)
    src = src.replace("        CAL_PRESSURE\n", row(pressure_row(rail)) + "\n").replace("        CAL_VE\n", "\n".join(map(row, ve)) + "\n")
    with tempfile.TemporaryDirectory() as d:
        a, lst, obj = (os.path.join(d, x) for x in ("a.asm", "a.lst", "a.bin"))
        with open(a, "w") as h:
            h.write("".join("%s equ $%04X\n" % (n, x) for n, x in equ.items()) + src)
        subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-L", lst, "-o", obj, a], check=True)
        return open(obj, "rb").read(), {k.upper(): v for k, v in parse_symbols(Path(lst)).items()}


def apply(rom, img, vasm, sym16, rail="mapfac", ve=None, duty=DUTY_PERCENT, switch=1, baro_rpm=None):
    """rom: image with the MAP16 option, sym16: its symbols. baro_rpm: None = the original way, for a sensor that cannot show boost.
    Returns (image, symbols, list of (name, address, old, new))."""
    rail = rail_pressure(rom, img) if rail == "mapfac" else rail
    code, sym = assemble(img, vasm, sym16, rail, ve or ve_table(None), duty, switch, baro_rpm or 8160)
    new, places, seen = bytearray(rom), [], set()
    assert BLOCK + len(code) <= LIMIT and set(rom[off(BLOCK):off(LIMIT)]) == {0xFF}, "%s: no free ROM at $%04X" % (img.part, BLOCK)
    jobs = [("NEW_CODE", BLOCK, b"\xff" * len(code), code)]
    for name, (a, old, text, label) in PLACES.items():
        old = old.replace("@@ON", "%04X" % sym16["OVERBOOSTFUELON"]).replace("@@OFF", "%04X" % sym16["OVERBOOSTFUELOFF"]).replace("@@UP", "%04X" % img.addr(ADDRESSES["BARO_UP_TIME"]))
        jobs.append((name, img.addr(a), bytes.fromhex(old), bytes.fromhex(text.replace("?? ??", "%04X" % sym[label.upper()]))))
    a = img.addr(LCACA)
    if baro_rpm and rom[off(a)] < BARO_DOWN:            # one pass per step until now: every opened throttle would lower the value, and nothing raises it at speed
        jobs.append(("BARO_DOWN", a, rom[off(a):off(a) + 1], bytes([BARO_DOWN])))
    for name, a, old, b in jobs:
        assert len(old) == len(b) and rom[off(a):off(a) + len(old)] == old, "%s: %s at $%04X is not the expected code" % (img.part, name, a)
        r = set(range(a, a + len(b)))
        assert not r & seen, name
        seen |= r
        new[off(a):off(a) + len(b)] = b
        places.append((name, a, old, b))
    m16.fix_checksum(new)
    assert new[off(BLOCK):off(BLOCK) + 7] == SIGNATURE and all(x == y or k + 0x1200 in seen | {0xFF50} for k, (x, y) in enumerate(zip(rom, new)))
    return bytes(new), sym, places


def build(part, vasm, s=m16.STOCK, cut=m16.CUT_KPA, path=None, **kw):
    """Everything from the original on. Returns (image, symbols, places, MAP16 image, Image)."""
    img, fast = m16.fast(part, vasm, path)
    base, sym16, _ = m16.apply(fast, img, vasm, s, cut)
    kw.setdefault("baro_rpm", None if m16.is_stock(s) else BARO_RPM)
    new, sym, places = apply(base, img, vasm, sym16, **kw)
    return new, sym, places, base, img


def xdf_items(X, cal):
    from xml.etree.ElementTree import SubElement
    from gen_xdf import START, axis_labels
    cat = "FUEL16 option"
    k = COUNT * 100 / 256
    prt = next(i for i in cal.items if i.name == "PRTTBL")
    cols, text = axis_labels(cal, prt.ann["cols"], VE_COLS)
    kpa = lambda first, n: ["%.1f" % (first + STEP * r) for r in range(n)]

    def table(title, desc, addr, rows, cols, rt, ct, signed, name):
        e = X.element("XDFTABLE", title, desc + " $%04X." % addr, [cat])
        X.label_axis(e, "x", cols, ct)
        X.label_axis(e, "y", rows, rt)
        a = SubElement(e, "XDFAXIS", id="z")
        SubElement(a, "EMBEDDEDDATA", mmedtypeflags="0x01" if signed else "0x00", mmedaddress="0x%X" % (addr - START), mmedelementsizebits="8",
                   mmedrowcount=str(len(rows)), mmedcolcount=str(len(cols)), mmedmajorstridebits="0", mmedminorstridebits="0")
        for n, v in (("units", "%"), ("decimalpl", "1"), ("min", "-50.0" if signed else "0.0"), ("max", "49.6" if signed else "99.6"), ("outputtype", "1")):
            SubElement(a, n).text = v
        e.set("flags", "0x30")
        X.math(a, "X*0.390625")
        X.claim(range(addr, addr + len(rows) * len(cols)), name)

    table("FUEL16VE Fuel correction above 104.6 kPa", "Added to the fuel that MAP, DFPART and the top row of PRTTBL give. Volumetric efficiency and the richer mixture for boost go in here. "
          "Row 104.6 should stay 0, otherwise the fuel jumps there. Used above 104.6 kPa only.", BLOCK + VE, kpa(255 * COUNT, VE_ROWS), cols, "MAP, kPa absolute", text, True, "FUEL16VE")
    table("FUEL16PR Longer pulse against boost", "Less pressure is left across the injector when the manifold is above the air outside. Made from the fuel pressure that the curve MAPFAC contains. All 0 with a pressure regulator that follows the manifold.",
          BLOCK + PR, ["longer"], kpa(0, PR_COLS), "", "boost over barometric pressure, kPa", False, "FUEL16PR")
    for o, size, name, unit, eq, hi, dec, text in (
            (SW, 1, "FUEL16SW Switch", "", "X", 255, 0, "0 = fuel as without this option, 1 = fuel for the real pressure above 104.6 kPa."),
            (DUTY, 2, "FUEL16DC Fuel cut at this injector duty", "%", "X*%.9f" % (100 * 4e-6 * 32 * 256 / 120), 100, 1, "Share of the cycle, without the dead time of the injector. Beyond it the mixture would become lean without any sign."),
            (BR, 1, "FUEL16BR Barometric pressure goes up below this speed", "rpm", "X*32", 8160, 0, "Manifold pressure above the stored barometric pressure means a lower road, or boost. Above this speed it counts as boost and the stored value stays. 8160 = as in the original."),
            (FROM, 2, "FUEL16DP Injector duty counts above this pressure", "kPa", "X*%.9f" % COUNT, 255, 1, "Below it the fuel is not cut for the duty, as in the original: at high speed its injectors are near their limit without boost.")):
        a = BLOCK + o
        e = X.element("XDFCONSTANT", name, text + " $%04X." % a, [cat], "0xC")
        SubElement(e, "EMBEDDEDDATA", mmedaddress="0x%X" % (a - START), mmedelementsizebits=str(8 * size), mmedtypeflags="0x00")
        for n, v in (("units", unit), ("decimalpl", str(dec)), ("outputtype", "1"), ("rangelow", "0.000000"), ("rangehigh", "%.6f" % hi)):
            SubElement(e, n).text = v
        X.math(e, eq)
        X.claim(range(a, a + size), name)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("parts", nargs="*")
    p.add_argument("--image", metavar="PART=FILE", action="append", help="an edited calibration on the unchanged program; PART is the original it was made from")
    p.add_argument("--sensor", metavar="V1=KPA1,V2=KPA2", help="two points of the data sheet of the MAP sensor, absolute pressure. Without it the original sensor: then nothing above 104.6 kPa is ever seen and the option rests")
    p.add_argument("--cut", type=float, default=m16.CUT_KPA, help="fuel cut above this absolute pressure, kPa (default %(default)s). Leave it: spark is still calculated for 104.6 kPa, more is for the simulator")
    p.add_argument("--rail", default="mapfac", metavar="KPA|manifold|mapfac", help="fuel pressure over the air outside, or 'manifold' for a regulator that follows the manifold (default: from the curve MAPFAC of the image)")
    p.add_argument("--ve", metavar="JSON", help="table FUEL16VE, percent: 7 rows of 17 numbers")
    p.add_argument("--duty", type=float, default=DUTY_PERCENT, help="fuel cut at this injector duty, percent (default %(default)s)")
    p.add_argument("--out", default=os.path.join(ROOT, "build", "oem-fast-fuel16"))
    k = p.parse_args()
    vasm = m16.find_vasm()
    s = m16.sensor_line(k.sensor) if k.sensor else m16.STOCK
    rail = k.rail if k.rail == "mapfac" else None if k.rail == "manifold" else float(k.rail)
    jobs = [(x, None) for x in k.parts] + [tuple(x.split("=", 1)) for x in k.image or []] or [(x, None) for v in BASES.values() for x in v]
    os.makedirs(k.out, exist_ok=True)
    summary = {}
    for part, path in jobs:
        new, sym, places, base, img = build(part, vasm, s, k.cut, path, rail=rail, ve=ve_table(k.ve), duty=k.duty)
        name = (Path(path).stem if path else part) + "-OEM-FAST-FUEL16" + ("" if m16.is_stock(s) else "-SENSOR-%d-KPA" % round(s["max"] * COUNT))
        with open(os.path.join(k.out, name + ".bin"), "wb") as f:
            f.write(new)
        m16.write_xdf(new, part, os.path.join(k.out, name + ".xdf"), xdf_items)
        used = rail_pressure(base, img) if rail == "mapfac" else rail
        summary[name] = dict(sha256=hashlib.sha256(new).hexdigest(), sensor=s, cut_kpa=k.cut, rail_kpa=used and round(used, 1), pressure_row=pressure_row(used), code="%04X-%04X" % (BLOCK, sym["END_OPTION"] - 1),
                             places=[dict(place=n, address="%04X" % a, old=o.hex(), new=b.hex()) for n, a, o, b in places if n != "NEW_CODE"])
        print("%s: option %d bytes, fuel pressure %s, sha256 %s" % (name, sym["END_OPTION"] - BLOCK, "%.0f kPa" % used if used else "follows the manifold", summary[name]["sha256"]))
    if k.cut > m16.CUT_KPA:
        print("Fuel cut at %.0f kPa: for the simulator only. The spark is still calculated for 104.6 kPa." % k.cut)
    with open(os.path.join(k.out, "report.json"), "w") as f:
        json.dump(summary, f, indent=1)


if __name__ == "__main__":
    main()
