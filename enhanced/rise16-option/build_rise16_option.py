#!/usr/bin/env python3
"""Extra fuel while the pressure rises above 104.6 kPa, as an option on top of the SPARK16 option, for all 17 images.

    python3 enhanced/rise16-option/build_rise16_option.py --sensor 0.5=0,4.5=250                # all images; sensor: two points of its data sheet
    python3 enhanced/rise16-option/build_rise16_option.py 5007033 --sensor 0.5=0,4.5=250 --cut 180   # simulator only: see --cut
    python3 enhanced/rise16-option/build_rise16_option.py --image 5007033=my.bin --sensor ...    # an edited calibration on the original program

Needs the rebuilt originals in build/ (tools/build.py), vasm and the options MAP16, FUEL16 and SPARK16. Source: rise16_option.asm.
Output: build/oem-fast-rise16/, an image, its TunerPro definition and a report. Images are not committed. Simulator only; README.md says what
is proven and how. Remove the option from the repository: python3 tools/remove_option.py rise16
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
sys.path[:0] = [os.path.join(ROOT, "enhanced", "spark16-option")]
import build_spark16_option as s16  # noqa: E402  (sets the other paths)
from fcc_emu import BASES  # noqa: E402
from generate_xdf import parse_symbols  # noqa: E402

f16, m16 = s16.f16, s16.m16
off, COUNT = m16.off, m16.COUNT
BLOCK, LIMIT = 0xDE50, 0xE000                          # behind the SPARK16 option
SIGNATURE = b"RISE16\x01"
SW, LARGEST, SMALLEST, WEIGHT, GAIN = 7, 8, 9, 14, 26  # offsets in the block: three single values, first cell of both rows
TEMPERATURES = [-128 + 32 * k for k in range(9)]       # degrees C of the nine columns, the coolant sensor gives -40 to 125
START_WEIGHT = [5, 5, 5, 5, 6, 9, 16, 24, 24]          # filter, of 256 per pass of the main loop: 24 = about 11 passes, 0.15 s
START_AHEAD = [1.6, 1.6, 1.6, 1.6, 1.5, 1.2, 0.8, 0.5, 0.5]     # how far ahead, times the lag. Both rows fit the fuel film of the simulated engine, a real one is not known
START_LARGEST = 40                                     # percent
START_SMALLEST = 2                                     # kPa: more than one step of the A/D converter with a sensor to 250 kPa
IDLE_RPM_DELTA = 0x3B2C                                # std IdleRpmDelta: the original writes this word and never reads it
ADDRESSES = dict(ScaleYbyA=0xFACF, ScaleYbyD=0xFC0E, Lookup3D=0xB437, MAPMIN=0xBEB9)


def assemble(img, vasm, fsym, weight, ahead, largest, smallest, switch):
    equ = {k: img.addr(a) for k, a in ADDRESSES.items()}
    equ.update(AT_BLOCK=BLOCK, FuelPublish=fsym["FUELPUBLISH"], FUEL16DC=fsym["FUEL16DC"], CAL_SWITCH=switch, CAL_LARGEST=min(255, round(largest * 2.56)), CAL_SMALLEST=round(smallest / COUNT * 64))
    src = open(os.path.join(HERE, "rise16_option.asm")).read()
    for name, v in (("CAL_WEIGHT", weight), ("CAL_GAIN", [min(255, round(64 * x)) for x in ahead])):
        src = src.replace("        %s\n" % name, "        dc.b    " + ",".join(map(str, v)) + "\n")
    with tempfile.TemporaryDirectory() as d:
        a, lst, obj = (os.path.join(d, x) for x in ("a.asm", "a.lst", "a.bin"))
        with open(a, "w") as h:
            h.write("".join("%s equ $%04X\n" % (n, x) for n, x in equ.items()) + src)
        subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-L", lst, "-o", obj, a], check=True)
        return open(obj, "rb").read(), {k.upper(): v for k, v in parse_symbols(Path(lst)).items()}


def apply(rom, img, vasm, fsym, weight=None, ahead=None, largest=START_LARGEST, smallest=START_SMALLEST, switch=1):
    """rom: image with the FUEL16 option (with SPARK16 or without), fsym: symbols of FUEL16. Returns (image, symbols, list of (name, address, old, new))."""
    ahead, weight = ahead or START_AHEAD, weight or START_WEIGHT
    if not (len(weight) == len(ahead) == 9 and all(1 <= x <= 255 for x in weight) and all(0 <= x < 4 for x in ahead) and 0 <= largest <= 99 and 0 <= smallest <= 50):
        raise SystemExit("--filter nine numbers from 1 to 255, --ahead nine numbers from 0 to 3.98, --largest 0 to 99 percent, --smallest 0 to 50 kPa")
    code, sym = assemble(img, vasm, fsym, weight, ahead, largest, smallest, switch)
    new, places, seen = bytearray(rom), [], set()
    assert BLOCK + len(code) <= LIMIT and set(rom[off(BLOCK):off(LIMIT)]) == {0xFF}, "%s: no free ROM at $%04X" % (img.part, BLOCK)
    jobs = [("NEW_CODE", BLOCK, b"\xff" * len(code), code),
            ("NEUTRAL", fsym["FUELNEUTRAL"], bytes([0x4F, 0x5F, 0x20, fsym["FUELPUBLISH"] - fsym["FUELNEUTRAL"] - 4]), b"\x7E" + sym["RISENEUTRAL"].to_bytes(2, "big") + b"\xFF"),
            ("COMBINE", fsym["FUELPUBLISH"] - 4, b"\xBD" + img.addr(ADDRESSES["ScaleYbyD"]).to_bytes(2, "big"), b"\xBD" + sym["RISECOMBINE"].to_bytes(2, "big")),
            ("DUTY", rom.index(b"\x18\xBC" + fsym["FUEL16DC"].to_bytes(2, "big"), off(fsym["DUTYBELOWLIMIT"])) + 0x1200, b"\x18\xBC" + fsym["FUEL16DC"].to_bytes(2, "big"), b"\xBD" + sym["RISEDUTY"].to_bytes(2, "big") + b"\x01"),
            ("RAM", img.addr(IDLE_RPM_DELTA), bytes.fromhex("FD01BE"), b"\x01\x01\x01")]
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


def build(part, vasm, s=m16.STOCK, cut=m16.CUT_KPA, path=None, fuel=None, spark=None, **kw):
    """Everything from the original on. fuel, spark: arguments of the options below. Returns (image, symbols, places, SPARK16 image, Image)."""
    base, fsym, _, _, img = f16.build(part, vasm, s, cut, path, **fuel or {})
    base, _, _ = s16.apply(base, img, vasm, **spark or {})
    new, sym, places = apply(base, img, vasm, fsym, **kw)
    return new, sym, places, base, img


def xdf_items(X, cal):
    from xml.etree.ElementTree import SubElement
    from gen_xdf import START
    s16.xdf_items(X, cal)
    cat = "RISE16 option"
    for o, name, title, text, unit, eq, dec, hi in (
            (GAIN, "RISE16GN", "How far ahead while the pressure rises", "The fuel is calculated for the pressure plus the lag times this number. The lag is the distance of the pressure from its filtered value, both above 104.6 kPa. 0 = no extra fuel.", "x lag", "X*0.015625", 2, "3.98"),
            (WEIGHT, "RISE16TC", "Filter of the pressure", "Share of the lag that the filter takes up in one pass of the main loop (11 to 25 ms). Smaller = the extra fuel lasts longer.", "% per pass", "X*0.390625", 1, "99.6")):
        e = X.element("XDFTABLE", name + " " + title, text + " Over coolant temperature. $%04X." % (BLOCK + o), [cat])
        X.label_axis(e, "x", ["%d" % t for t in TEMPERATURES], "coolant, degrees C")
        X.label_axis(e, "y", ["value"], "")
        a = SubElement(e, "XDFAXIS", id="z")
        SubElement(a, "EMBEDDEDDATA", mmedtypeflags="0x00", mmedaddress="0x%X" % (BLOCK + o - START), mmedelementsizebits="8", mmedrowcount="1", mmedcolcount="9", mmedmajorstridebits="0", mmedminorstridebits="0")
        for n, v in (("units", unit), ("decimalpl", str(dec)), ("min", "0"), ("max", hi), ("outputtype", "1")):
            SubElement(a, n).text = v
        e.set("flags", "0x30")
        X.math(a, eq)
        X.claim(range(BLOCK + o, BLOCK + o + 9), name)
    for o, name, unit, eq, hi, dec, text in (
            (SW, "RISE16SW Switch", "", "X", 255, 0, "0 = fuel as with FUEL16 alone, 1 = extra fuel while the pressure rises above 104.6 kPa."),
            (LARGEST, "RISE16MX Largest addition", "%", "X*0.390625", 99.6, 1, "Upper limit of the extra fuel."),
            (SMALLEST, "RISE16MN Lag that does not count", "kPa", "X*%.9f" % (COUNT / 64), 50, 1, "Taken off the lag, so that a pressure that trembles adds no fuel.")):
        a, size = BLOCK + o, 2 if o == SMALLEST else 1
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
    p.add_argument("--cut", type=float, default=m16.CUT_KPA, help="fuel cut above this absolute pressure, kPa (default %(default)s). Everything above it is a starting value that no engine has seen; raise it step by step while calibrating")
    p.add_argument("--rail", default="mapfac", metavar="KPA|manifold|mapfac", help="as for the FUEL16 option")
    p.add_argument("--ve", metavar="JSON", help="as for the FUEL16 option")
    p.add_argument("--duty", type=float, default=f16.DUTY_PERCENT, help="as for the FUEL16 option (default %(default)s)")
    p.add_argument("--advance", metavar="JSON", help="as for the SPARK16 option")
    p.add_argument("--knock", type=float, default=s16.KNOCK_DEGREES, metavar="DEGREES", help="as for the SPARK16 option (default %(default)s)")
    p.add_argument("--ahead", metavar="A1,...,A9", help="row RISE16GN: how far ahead, times the lag, at %s degrees C of coolant (default %s)" % (", ".join(map(str, TEMPERATURES)), ",".join("%g" % x for x in START_AHEAD)))
    p.add_argument("--filter", metavar="N1,...,N9", help="row RISE16TC: share of the lag that the filter takes up per pass, of 256, at the same temperatures (default %s)" % ",".join(map(str, START_WEIGHT)))
    p.add_argument("--largest", type=float, default=START_LARGEST, metavar="PERCENT", help="largest addition (default %(default)s)")
    p.add_argument("--smallest", type=float, default=START_SMALLEST, metavar="KPA", help="lag that does not count (default %(default)s)")
    p.add_argument("--out", default=os.path.join(ROOT, "build", "oem-fast-rise16"))
    k = p.parse_args()
    vasm = m16.find_vasm()
    s = m16.sensor_line(k.sensor) if k.sensor else m16.STOCK
    rail = k.rail if k.rail == "mapfac" else None if k.rail == "manifold" else float(k.rail)
    ahead = [float(x) for x in k.ahead.split(",")] if k.ahead else START_AHEAD
    weight = [int(x) for x in k.filter.split(",")] if k.filter else START_WEIGHT
    jobs = [(x, None) for x in k.parts] + [tuple(x.split("=", 1)) for x in k.image or []] or [(x, None) for v in BASES.values() for x in v]
    os.makedirs(k.out, exist_ok=True)
    summary = {}
    for part, path in jobs:
        new, sym, places, base, img = build(part, vasm, s, k.cut, path, dict(rail=rail, ve=f16.ve_table(k.ve), duty=k.duty), dict(advance=s16.advance_table(k.advance), knock=k.knock), weight=weight, ahead=ahead, largest=k.largest, smallest=k.smallest)
        name = (Path(path).stem if path else part) + "-OEM-FAST-RISE16" + ("" if m16.is_stock(s) else "-SENSOR-%d-KPA" % round(s["max"] * COUNT))
        with open(os.path.join(k.out, name + ".bin"), "wb") as f:
            f.write(new)
        m16.write_xdf(new, part, os.path.join(k.out, name + ".xdf"), xdf_items)
        summary[name] = dict(sha256=hashlib.sha256(new).hexdigest(), sensor=s, cut_kpa=k.cut, ahead=ahead, filter=weight, largest=k.largest, smallest=k.smallest, code="%04X-%04X" % (BLOCK, sym["END_OPTION"] - 1),
                             places=[dict(place=n, address="%04X" % a, old=o.hex(), new=b.hex()) for n, a, o, b in places if n != "NEW_CODE"])
        print("%s: option %d bytes, sha256 %s" % (name, sym["END_OPTION"] - BLOCK, summary[name]["sha256"]))
    if k.cut > m16.CUT_KPA:
        print("Fuel cut at %.0f kPa: spark, knock threshold and fuel above 104.6 kPa are starting values until they are calibrated on this engine." % k.cut)
    with open(os.path.join(k.out, "report.json"), "w") as f:
        json.dump(summary, f, indent=1)


if __name__ == "__main__":
    main()
