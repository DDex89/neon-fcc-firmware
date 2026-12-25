#!/usr/bin/env python3
"""16-bit MAP as an option on top of OEM Fast, for all 17 images, with a way back.

    python3 enhanced/map16-option/build_map16_option.py                                  # all images, original sensor
    python3 enhanced/map16-option/build_map16_option.py 5007033 --sensor 0.5=0,4.5=250   # other sensor: two points, volts = kPa absolute
    python3 enhanced/map16-option/build_map16_option.py --image 5007033=my.bin           # an edited calibration on the original program

Way back:
    python3 enhanced/map16-option/build_map16_option.py --switch off IMAGE               # original arithmetic, one byte and the checksum
    python3 enhanced/map16-option/build_map16_option.py --revert IMAGE                   # removes the option: OEM Fast with the calibration of IMAGE

Needs the rebuilt originals in build/ (tools/build.py) and vasm. Source: map16_option.asm. Output: build/oem-fast-map16/, an image, its TunerPro
definition and a report. Images are not committed. Simulator only; README.md says what is proven and how.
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
sys.path[:0] = [os.path.join(ROOT, x) for x in ("tools", "emulator", "enhanced/tools", "enhanced/oem-bugfix", "enhanced/oem-fast")]
from build import find_vasm  # noqa: E402
from build_oem_bugfix import build as build_bugfix, checksum, off  # noqa: E402
from build_oem_fast import apply as apply_fast  # noqa: E402
from fcc_emu import BASES, Image  # noqa: E402
from generate_xdf import parse_symbols  # noqa: E402

BLOCK, LIMIT = 0xDA20, 0xE000                          # free in all images; the calibration block stands first
SIGNATURE = b"MAP16\x01"
SW, SLP, OFS, MAX, CUT = 6, 7, 9, 11, 13               # offsets in the block
COUNT = 105 / 256                                      # kPa
STOCK = dict(slope=244, offset=5596, max=255)          # the original sensor line, Q8 counts
CUT_KPA = 111.6                                        # above every natural air pressure (record at sea level 108.5, Dead Sea about 107)
MAX_KPA = 255                                          # one byte in kPa: PID $0B
# name: address in B4CC, original bytes, new bytes. Two letters stand for the address of a label in the new code. All images have the
# same bytes here, B4C2 at other addresses.
NOP = "FF"
PLACES = {
    "TOC1_MAP": (0x1412, "C6 F4 3D C3 15 DC 24 02 86 FF", "20 08" + 8 * NOP, None),      # raw value for OBD-II, converted when read
    "PID_0B": (0x2273, "B6 02 19 C6 69 3D 89 00", "BD ?? ?? 20 03" + 3 * NOP, "ObdMapKpa"),
    "FREEZE_FRAME": (0xEC97, "B6 02 19", "BD ?? ??", "FreezeMap"),
    "FUEL_ON": (0x7086, "96 8B 90 33 25 10 20 15", "7E ?? ??" + 5 * NOP, "OverboostFuelOn"),
    "FUEL_CUT": (0x71C3, "96 8B 90 33 25 02 20 07", "7E ?? ??" + 5 * NOP, "OverboostFuelOff"),
    "CRANK_LIVE": (0x84F6, "9B 82 46", "7E ?? ??", "LiveMap"),
    "CRANK_SUBSTITUTE": (0x84F9, "BD E8 DF", "BD ?? ??", "SubstituteMap"),
    "RESET_DEFAULT": (0x8F3F, "BD E8 DF", "BD ?? ??", "ResetMap"),
    "RESET_READING": (0x8F60, "BD E8 DF", "BD ?? ??", "ResetMap"),
    "CONVERT": (0xE8DF, "C6 F4 3D C3 15 DC 24 02 86 FF 39", "7E ?? ??" + 8 * NOP, "SensorCount"),
}
RETURNS = dict(RET_LIVE=0x84FC, RET_ON_GAUGE=0x70A3, RET_ON_BELOW=0x709C, RET_ON_CUT=0x70B6, RET_OFF_GAUGE=0x71D2, RET_OFF_BELOW=0x71CB, RET_OFF_CUT=0x71E5, CAL_MAPHIG=0xCEC7)
# calibration bytes in A/D steps of the MAP signal: (address, name, difference or value)
AD_ITEMS = [(0xE023, "DefaultVoltsForBadMAP", False), (0xE025, "MinMAPVolts", False), (0xCECF, "MPDAGL", False), (0xCED0, "MPDAGH", False),
            (0xCAC7, "MAPOffsetForBaroRead", True), (0xCEC9, "MPDELT", True), (0xCECA, "MPDELA", True)]
FAULT_45 = (0xD51E, 0x80)                              # overboost, switched off by the factory: with another sensor the fuel cut must leave a code
SENSOR_BYTES = [n for _, n, _ in AD_ITEMS] + ["FAULT_45"]


def sensor_line(text):
    """'V1=kPa1,V2=kPa2' -> slope and offset in counts x 256 per A/D step."""
    (v1, p1), (v2, p2) = sorted(tuple(float(y) for y in x.split("=")) for x in text.split(","))
    if not (0 <= v1 < v2 <= 5 and v2 - v1 >= 1 and p2 > p1 >= 0):
        raise SystemExit("--sensor: two points, at least 1 V apart, pressure rising: 0.5=0,4.5=250")
    a1, a2, c1, c2 = v1 * 51, v2 * 51, p1 / COUNT, p2 / COUNT
    slope = round(256 * (c2 - c1) / (a2 - a1))
    offset = round(256 * c1 - a1 * slope)
    top = min((255 * slope + offset) >> 8, int(MAX_KPA / COUNT))
    if not (128 <= slope < 2048 and -32768 <= offset < 32768 and top > 255):
        raise SystemExit("--sensor: this line is outside of what the option can calculate, or ends below 105 kPa (then keep the original sensor)")
    return dict(slope=slope, offset=offset, max=top)


def pressure(adc, s):
    return max(0, min(s["max"], (adc * s["slope"] + s["offset"]) >> 8))


def in_new_steps(v, s, difference):
    if difference:
        return max(1, round(v * STOCK["slope"] / s["slope"]))
    return max(0, min(255, round((v * STOCK["slope"] + STOCK["offset"] - s["offset"]) / s["slope"])))


def is_stock(s):
    return s == STOCK


def assemble(img, vasm, s, cut, switch):
    equ = {k: img.addr(a) for k, a in RETURNS.items()}
    equ.update(AT_BLOCK=BLOCK, CAL_SWITCH=switch, CAL_SLOPE=s["slope"], CAL_OFFSET=s["offset"] + 32768, CAL_MAX=s["max"], CAL_CUT=cut)
    with tempfile.TemporaryDirectory() as d:
        src, lst, obj = (os.path.join(d, x) for x in ("a.asm", "a.lst", "a.bin"))
        with open(src, "w") as h:
            h.write("".join("%s equ $%04X\n" % (n, x) for n, x in equ.items()) + open(os.path.join(HERE, "map16_option.asm")).read())
        subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-L", lst, "-o", obj, src], check=True)
        return open(obj, "rb").read(), {k.upper(): v for k, v in parse_symbols(Path(lst)).items()}


def fix_checksum(new):
    c = off(0xFF50)
    new[c] = (new[c] + new[off(0xB805)] - checksum(new)) & 255
    assert checksum(new) == new[off(0xB805)]


def apply(rom, img, vasm, s=STOCK, cut_kpa=CUT_KPA, switch=1):
    """rom: OEM Fast image. Returns (image, symbols, list of (name, address, old, new))."""
    code, sym = assemble(img, vasm, s, round(cut_kpa / COUNT), switch)
    new, places = bytearray(rom), []
    assert BLOCK + len(code) <= LIMIT and set(rom[off(BLOCK):off(LIMIT)]) == {0xFF}, "%s: no free ROM at $%04X" % (img.part, BLOCK)
    jobs = [("NEW_CODE", BLOCK, b"\xff" * len(code), code)]
    for name, (a, old, text, label) in PLACES.items():
        t = sym[label.upper()] if label else 0
        jobs.append((name, img.addr(a), bytes.fromhex(old), bytes.fromhex(text.replace("?? ??", "%04X" % t))))
    if not is_stock(s):
        for a, name, diff in AD_ITEMS:
            a = img.addr(a)
            jobs.append((name, a, bytes([rom[off(a)]]), bytes([in_new_steps(rom[off(a)], s, diff)])))
        a = img.addr(FAULT_45[0])
        jobs.append(("FAULT_45", a, bytes([rom[off(a)]]), bytes([rom[off(a)] | FAULT_45[1]])))
    seen = set()
    for name, a, old, b in jobs:
        assert len(old) == len(b) and rom[off(a):off(a) + len(old)] == old, "%s: %s at $%04X is not the original code" % (img.part, name, a)
        r = set(range(a, a + len(b)))
        assert not r & seen, name
        seen |= r
        new[off(a):off(a) + len(b)] = b
        places.append((name, a, old, b))
    fix_checksum(new)
    assert new[off(0xFFD6):] == rom[off(0xFFD6):] and all(x == y or k + 0x1200 in seen | {0xFF50} for k, (x, y) in enumerate(zip(rom, new)))
    return bytes(new), sym, places


def block(rom):
    b = rom[off(BLOCK):off(BLOCK) + 16]
    if b[:6] != SIGNATURE:
        raise SystemExit("no MAP16 option in this image")
    w = lambda k: b[k] << 8 | b[k + 1]
    return dict(switch=b[SW], slope=w(SLP), offset=w(OFS) - 32768, max=w(MAX), cut=w(CUT))


def part_of(rom):
    """The original an image was made from: the one whose program differs least."""
    code = [(0x1200, 0xB4CD), (0xE22A, 0xFDDA)]
    return min((p for v in BASES.values() for p in v), key=lambda p: (sum(x != y for lo, hi in code for x, y in zip(rom[off(lo):off(hi)], Image(p).rom[off(lo):off(hi)])),
                                                                        sum(x != y for x, y in zip(rom[off(0xB800):off(0xE22A)], Image(p).rom[off(0xB800):off(0xE22A)]))))


def fast(part, vasm, path=None):
    img = Image(part, path)
    return img, apply_fast(build_bugfix(part, vasm, path)[0], img, vasm)[0]


def revert(rom, part, vasm):
    """MAP16 image -> OEM Fast with the calibration of the image. The A/D limits that belong to another sensor become those of the original again."""
    k = block(rom)
    s = {n: k[n] for n in STOCK}
    img, base = fast(part, vasm)
    _, _, places = apply(base, img, vasm, s, k["cut"] * COUNT, k["switch"])
    new = bytearray(rom)
    for name, a, old, b in places:
        if name in SENSOR_BYTES or name == "NEW_CODE":
            new[off(a):off(a) + len(old)] = old
            continue
        assert rom[off(a):off(a) + len(b)] == b, "%s at $%04X is not the code of this option (another version of the source?)" % (name, a)
        new[off(a):off(a) + len(old)] = old
    fix_checksum(new)
    lo, hi = off(0xB800), off(0xE22A)
    other = [k + 0x1200 for k, (x, y) in enumerate(zip(new, base)) if x != y and not lo <= k < hi and k != off(0xFF50)]
    return bytes(new), other


def write_xdf(rom, part, path, more=None):
    """The TunerPro definition of the original plus the items of the option. more(X, cal) adds those of a further option."""
    from xml.etree.ElementTree import SubElement
    from calib import Cal
    import gen_xdf
    c = Cal(rom, part)
    X, _ = gen_xdf.generate(c, path)
    cat = "MAP16 option"
    k = COUNT / 256 * 51
    for o, size, name, unit, eq, lo, hi, dec, text in (
            (SW, 1, "MAP16SW Switch", "", "X", 0, 255, 0, "0 = arithmetic of the original for the original sensor, 1 = sensor line below. Way back without a new build."),
            (SLP, 2, "MAP16SLP MAP sensor: pressure per volt", "kPa/V", "X*%.9f" % k, 128 * k, 2047 * k, 3, "Slope of the sensor. After a change make the image again with --sensor: the limits of the sensor check are in A/D steps and depend on it."),
            (OFS, 2, "MAP16OFS MAP sensor: pressure at 0 V", "kPa", "(X-32768)*%.9f" % (COUNT / 256), -52.5, 52.49, 2, "Where the straight line of the sensor meets 0 V; may be negative."),
            (MAX, 2, "MAP16MAX MAP sensor: end of range", "kPa", "X*%.9f" % COUNT, 0, 255, 1, "Higher results are limited to this. 104.6 kPa with the original sensor."),
            (CUT, 2, "MAP16CUT Fuel cut above this pressure", "kPa", "X*%.9f" % COUNT, 0, 255, 1, "Absolute pressure, without delay; stores code 45 if that is enabled (it is in images for another sensor). Fuel and spark of the original end at 104.6 kPa: do not raise it before extensions for boost are in and calibrated on the engine.")):
        a = BLOCK + o
        e = X.element("XDFCONSTANT", name, text + " $%04X." % a, [cat], "0xC")
        SubElement(e, "EMBEDDEDDATA", mmedaddress="0x%X" % (a - 0x1200), mmedelementsizebits=str(8 * size), mmedtypeflags="0x00")
        for n, v in (("units", unit), ("decimalpl", str(dec)), ("outputtype", "1"), ("rangelow", "%.6f" % lo), ("rangehigh", "%.6f" % hi)):
            SubElement(e, n).text = v
        X.math(e, eq)
        X.claim(range(a, a + size), name)
    if more:
        more(X, c)
    X.write(path)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("parts", nargs="*", help="part numbers, or an image with --switch and --revert")
    p.add_argument("--image", metavar="PART=FILE", action="append", help="an edited calibration on the unchanged program; PART is the original it was made from")
    p.add_argument("--sensor", metavar="V1=KPA1,V2=KPA2", help="two points of the data sheet of another MAP sensor, absolute pressure; default: the original sensor")
    p.add_argument("--cut", type=float, default=CUT_KPA, help="fuel cut above this absolute pressure, kPa (default %(default)s)")
    p.add_argument("--switch", choices=("on", "off"), help="sets the switch in an image")
    p.add_argument("--revert", action="store_true", help="removes the option from an image")
    p.add_argument("--part", help="with --revert: the original the image was made from (default: found by comparison)")
    p.add_argument("--out", default=os.path.join(ROOT, "build", "oem-fast-map16"), help="folder; with --switch and --revert a file name is possible")
    k = p.parse_args()
    vasm = find_vasm()
    if k.revert or k.switch:
        for path in k.parts:
            rom = open(path, "rb").read()
            block(rom)
            if k.revert:
                part = k.part or part_of(rom)
                new, other = revert(rom, part, vasm)
                word = "%s: option removed, OEM Fast of %s with the calibration of the image" % (path, part)
                if other:
                    word += "\n  %d bytes outside the calibration differ from the OEM Fast build and were kept, first $%04X" % (len(other), other[0])
                _, base = fast(part, vasm)
                if new == base:
                    word += ", byte for byte the OEM Fast build"
            else:
                new = bytearray(rom)
                new[off(BLOCK) + SW] = k.switch == "on"
                fix_checksum(new)
                s = block(rom)
                word = "%s: switch %s" % (path, k.switch)
                if k.switch == "off" and any(s[n] != STOCK[n] for n in STOCK):
                    word += "\n  WARNING: this image is made for another sensor. Switched off it reads the ORIGINAL sensor, but its sensor check still has the limits of the other one. Use --revert."
            out = k.out if k.out.endswith(".bin") else os.path.splitext(path)[0] + ("-REVERTED" if k.revert else "-SWITCH-" + k.switch.upper()) + ".bin"
            with open(out, "wb") as f:
                f.write(new)
            print("%s\n  %s, sha256 %s" % (word, out, hashlib.sha256(bytes(new)).hexdigest()))
        return
    s = sensor_line(k.sensor) if k.sensor else STOCK
    jobs = [(x, None) for x in k.parts] + [tuple(x.split("=", 1)) for x in k.image or []] or [(x, None) for v in BASES.values() for x in v]
    os.makedirs(k.out, exist_ok=True)
    summary = {}
    for part, path in jobs:
        img, base = fast(part, vasm, path)
        image, sym, places = apply(base, img, vasm, s, k.cut)
        name = (Path(path).stem if path else part) + "-OEM-FAST-MAP16" + ("" if is_stock(s) else "-SENSOR-%d-KPA" % round(s["max"] * COUNT))
        with open(os.path.join(k.out, name + ".bin"), "wb") as f:
            f.write(image)
        write_xdf(image, part, os.path.join(k.out, name + ".xdf"))
        summary[name] = dict(sha256=hashlib.sha256(image).hexdigest(), sensor=s, cut_kpa=k.cut, code="%04X-%04X" % (BLOCK, sym["END_OPTION"] - 1),
                             places=[dict(place=n, address="%04X" % a, old=o.hex(), new=b.hex()) for n, a, o, b in places if n != "NEW_CODE"])
        print("%s: option %d bytes, sha256 %s" % (name, sym["END_OPTION"] - BLOCK, summary[name]["sha256"]))
    with open(os.path.join(k.out, "report.json"), "w") as f:
        json.dump(summary, f, indent=1)


if __name__ == "__main__":
    main()
