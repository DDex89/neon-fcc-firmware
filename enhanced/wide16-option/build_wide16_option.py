#!/usr/bin/env python3
"""One wideband oxygen sensor instead of the upstream sensor (pin 8) or of the downstream one (pin 7), as an option on top of MAP16 or of any option above it, for all 17 images.

    python3 enhanced/wide16-option/build_wide16_option.py --sensor 0.5=0,4.5=250                  # all images, on the highest option that is in the repository
    python3 enhanced/wide16-option/build_wide16_option.py --on my.bin                              # on an image that you have built (and calibrated) already
    python3 enhanced/wide16-option/build_wide16_option.py --on my.bin --wideband 0.5=8.5,4.5=18   # another wideband controller: two points of its manual, volts = AFR or lambda
    python3 enhanced/wide16-option/build_wide16_option.py --on my.bin --pin 7                       # the upstream sensor stays, the wideband sensor replaces the downstream one

Needs the rebuilt originals in build/ (tools/build.py), vasm and the option MAP16. Source: wide16_option.asm. Output: build/oem-fast-wide16/, an image,
its TunerPro definition and a report. Images are not committed. Simulator only; README.md says what is proven and how.
Remove the option from the repository: python3 tools/remove_option.py wide16
"""
import argparse
import hashlib
import importlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "enhanced", "map16-option")]
import build_map16_option as m16  # noqa: E402  (sets the other paths)
from fcc_emu import BASES, Image  # noqa: E402
from generate_xdf import parse_symbols  # noqa: E402

off, COUNT = m16.off, m16.COUNT
BLOCK, LIMIT = 0xDF70, 0xE000                          # behind the RISE16 option: calibration and fuel cut
CODE, CODE_LIMIT = 0xB55A, 0xB600                      # the rest, behind code part 1. This much is free in all code bases
NAME = b"WIDE16"
SIGNATURE = NAME + b"\x02"
SW, LOWEST, HIGHEST, NO_SIGNAL, PIN, OFFSET, SLOPE, TARGET, LEAN, FROM, TIME = 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22
SWITCHES_AT = 784                                      # 24.5 counts of the narrowband voltage x 32: between the switching points 25 and 24 of the original
STOICH = 14.7
LINE = "0=7.35,5=22.39"                                # linear output of the Innovate LC-1 (brown wire), LC-2 (yellow) and LM-2 (output 1), factory setting by their manuals
START_LOWEST = 0.25                                    # V. The LC-2 and the LM-2 give 0 V while they heat up and on an error, which would read as a very rich mixture
START_HIGHEST = 5.0                                    # V. 5 V = no upper limit, some controllers signal an error that way
START_TARGET = 1.0                                     # lambda that closed loop holds
START_LEAN = 0.90                                      # lambda
START_SECONDS = 0.6
READERS = (0x231F, 0x3025, 0x3056, 0x3159, 0x31C4, 0x31D8, 0x320C, 0x4AAE, 0x5177, 0x6716, 0x9BD1, 0x9C30)     # every ldaa / ldab DownstreamO2Volts
MONITORS = {7: (("CATALYST_MONITOR", 0xD863), ("HEATER_MONITOR", 0xD82B)), 8: (("HEATER_MONITOR", 0xD81B),)}      # fault descriptors of P0422, P0141 and P0135: bit 7 of the 4th byte = monitor on
READINESS = 0xB820                                     # monitors that PID $01 reports as supported
NOT_READY = {7: 0x41, 8: 0x40}                         # bit 0 catalyst, bit 6 O2 heaters (one bit for both)
ADDRESSES = dict(RET_ON_CUT=0x70B6, RET_OFF_CUT=0x71E5, ScaleYbyA=0xFACF)
OTHERS = (("rise16", 0xDE50), ("spark16", 0xDCE0), ("fuel16", 0xDB20))             # options that can lie between, the highest first


def wideband_line(text):
    """'V1=x1,V2=x2', x = AFR of petrol or lambda -> offset and slope, lambda x 32768."""
    (v1, x1), (v2, x2) = sorted(tuple(float(y) for y in x.split("=")) for x in text.split(","))
    l1, l2 = (x / STOICH if max(x1, x2) > 3 else x for x in (x1, x2))
    if not (0 <= v1 < v2 <= 5 and v2 - v1 >= 1 and l2 > l1 > 0):
        raise SystemExit("--wideband: two points, at least 1 V apart, leaner = more volts, for example 0=7.35,5=22.39")
    slope = (l2 - l1) / ((v2 - v1) * 51) * 256 * 32768
    offset = l1 * 32768 - slope * v1 * 51 / 256
    if not (0 <= offset and slope < 65536 and offset + slope * 255 / 256 < 65535):
        raise SystemExit("--wideband: the line has to stay between lambda 0 and 2 from 0 to 5 V")
    return dict(offset=round(offset), slope=round(slope))


def lambda_of(adc, line):
    """What the new code makes of an A/D value."""
    return (line["offset"] + (line["slope"] * adc + 128) // 256) / 32768


def module(name):
    d = os.path.join(ROOT, "enhanced", name + "-option")
    if not os.path.exists(os.path.join(d, "option.json")):
        return None
    if d not in sys.path:
        sys.path.insert(0, d)
    return importlib.import_module("build_%s_option" % name)


def highest():
    """The highest option in the repository that this one can lie on."""
    return next((n for n, _ in OTHERS if module(n)), "map16")


def below(part, vasm, s=m16.STOCK, cut=m16.CUT_KPA, path=None, name=None):
    """The image under this option with the starting values of all others. name: its highest option. Returns (image, Image)."""
    name = name or highest()
    if name == "map16":
        img, fast = m16.fast(part, vasm, path)
        return m16.apply(fast, img, vasm, s, cut)[0], img
    r = module(name).build(part, vasm, s, cut, path)
    return r[0], r[-1]


def assemble(img, vasm, pin, following, line, target, lean, kpa, seconds, lowest, highest, no_signal, switch):
    equ = {k: img.addr(a) for k, a in ADDRESSES.items()}
    equ.update(PIN=pin, AT_BLOCK=BLOCK, AT_CODE=CODE, NEXT_ON=following[0], NEXT_OFF=following[1], CAL_SWITCH=switch, CAL_LOWEST=round(lowest * 51), CAL_HIGHEST=round(highest * 51), CAL_TARGET=round(target * 32768) + SWITCHES_AT, CAL_NO_SIGNAL=int(no_signal), CAL_OFFSET=line["offset"],
               CAL_SLOPE=line["slope"], CAL_LIMIT=round(lean * 32768), CAL_PRESSURE=round(kpa / COUNT), CAL_TIME=round(seconds / 0.000512))
    with tempfile.TemporaryDirectory() as d:
        a, lst, obj = (os.path.join(d, x) for x in ("a.asm", "a.lst", "a.bin"))
        with open(a, "w") as h:
            h.write("".join("%s equ $%04X\n" % (n, x) for n, x in equ.items()) + open(os.path.join(HERE, "wide16_option.asm")).read())
        subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-L", lst, "-o", obj, a], check=True)
        sym = {k.upper(): v for k, v in parse_symbols(Path(lst)).items()}
        b = open(obj, "rb").read()                     # from the lowest address on, the gap is filled
        return b[:sym["END_CODE"] - CODE], b[BLOCK - CODE:sym["END_BLOCK"] - CODE], sym


def apply(rom, img, vasm, pin=8, line=None, target=START_TARGET, lean=START_LEAN, kpa=m16.CUT_KPA, seconds=START_SECONDS, lowest=START_LOWEST, highest=START_HIGHEST, no_signal=True, switch=1):
    """rom: image with the MAP16 option and perhaps others. pin: 8 or 7. Returns (image, symbols, list of (name, address, old, new))."""
    m16.block(rom)                                     # ends here without MAP16
    if rom[off(BLOCK):off(BLOCK) + 6] == NAME:
        raise SystemExit("this image has the WIDE16 option already")
    if not (0.5 <= lean < 1.5 and 104.6 <= kpa < 255 and 0.05 <= seconds < 16 and 0 <= lowest <= 2 < highest <= 5 and 0.9 <= target <= 1.1 and pin in MONITORS):
        raise SystemExit("--target 0.9 to 1.1, --lean 0.5 to 1.5, --from 104.6 to 255 kPa, --seconds 0.05 to 16, --lowest 0 to 2 V, --highest 2 to 5 V")
    line = line or wideband_line(LINE)
    on, cut = img.addr(0x7086), img.addr(0x71C3)       # "jmp" of MAP16 to its overboost test, or to that of FUEL16
    assert rom[off(on)] == rom[off(cut)] == 0x7E
    word = lambda a: rom[off(a)] << 8 | rom[off(a) + 1]
    code, cal, sym = assemble(img, vasm, pin, (word(on + 1), word(cut + 1)), line, target, lean, kpa, seconds, lowest, highest, no_signal, switch)
    new, places, seen = bytearray(rom), [], set()
    for a, b, end in ((BLOCK, cal, LIMIT), (CODE, code, CODE_LIMIT)):
        assert a + len(b) <= end and set(rom[off(a):off(a) + len(b)]) == {0xFF}, "%s: no free ROM at $%04X" % (img.part, a)
    jobs = [("NEW_CODE", BLOCK, b"\xff" * len(cal), cal), ("NEW_CODE", CODE, b"\xff" * len(code), code),
            ("READ", img.addr(0xE238), bytes.fromhex("DD8C0E"), b"\x7E" + sym["WIDEREAD"].to_bytes(2, "big")) if pin == 8 else
            ("READ", img.addr(0xE277), bytes.fromhex("FD01740E"), b"\x7E" + sym["WIDEREAD"].to_bytes(2, "big") + b"\x01"),
            ("FUEL_ON", on, rom[off(on):off(on) + 3], b"\x7E" + sym["WIDEFUELON"].to_bytes(2, "big")),
            ("FUEL_CUT", cut, rom[off(cut):off(cut) + 3], b"\x7E" + sym["WIDEFUELOFF"].to_bytes(2, "big"))]
    if pin == 7:
        jobs += [("READER", img.addr(a) + 1, b"\x01\x6F", sym["WIDEO2"].to_bytes(2, "big")) for a in READERS]
        assert all(rom[off(img.addr(a))] in (0xB6, 0xF6) for a in READERS)
    jobs += [(n, a, bytes([rom[off(a)]]), bytes([rom[off(a)] & 0x7F])) for n, a in ((n, img.addr(a) + 3) for n, a in MONITORS[pin])]
    a = img.addr(READINESS)
    jobs.append(("READINESS", a, bytes([rom[off(a)]]), bytes([rom[off(a)] & ~NOT_READY[pin]])))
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
    """Everything from the original on. Returns (image, symbols, places, image below, Image)."""
    base, img = below(part, vasm, s, cut, path)
    new, sym, places = apply(base, img, vasm, **kw)
    return new, sym, places, base, img


def items_for(rom):
    """TunerPro items: those of the options in the image, then these."""
    m = next((module(n) for n, a in OTHERS if rom[off(a):off(a) + 7] == n.upper().encode() + b"\x01"), None)

    def items(X, cal):
        from xml.etree.ElementTree import SubElement
        from gen_xdf import START
        if m:
            m.xdf_items(X, cal)
        volt = 51 / 256 / 32768
        for o, size, name, unit, eq, hi, dec, text in (
                (SW, 1, "WIDE16SW Switch", "", "X", 255, 0, "0 = a narrowband sensor is connected again and nothing is cut, 1 = wideband sensor."),
                (SLOPE, 2, "WIDE16SL Wideband: lambda per volt", "lambda/V", "X*%.12f" % volt, 65535 * volt, 4, "From the manual of the wideband controller."),
                (OFFSET, 2, "WIDE16OF Wideband: lambda at 0 V", "lambda", "X/32768", 2, 4, "From the manual of the wideband controller."),
                (LOWEST, 1, "WIDE16LO Wideband: lowest voltage of a signal", "V", "X/51", 5, 2, "Below it the sensor is cold, broken or not connected. The Innovate controllers give 0 V then."),
                (HIGHEST, 1, "WIDE16HI Wideband: highest voltage of a signal", "V", "X/51", 5, 2, "Above it the controller of the sensor reports an error. 5 V = no upper limit."),
                (TARGET, 2, "WIDE16TG Lambda that closed loop holds", "lambda", "(X-%d)/32768" % SWITCHES_AT, 1.1, 4, "Where a narrowband sensor would switch. 1 = as with the original sensor."),
                (LEAN, 2, "WIDE16LM Lambda that is too lean under boost", "lambda", "X/32768", 2, 3, "Leaner than this under boost for the time below: the fuel is cut."),
                (FROM, 2, "WIDE16GP Pressure from which that counts", "kPa", "X*%.9f" % COUNT, 255, 1, "Absolute. The fuel comes back when the pressure is down at this value. Without effect as long as MAP16CUT is not higher."),
                (TIME, 2, "WIDE16TM Time until the fuel is cut", "s", "X*0.000512", 16.7, 3, "Exhaust and sensor need some tenths of a second to show a new mixture. Shorter than that cuts for nothing after a gear change."),
                (NO_SIGNAL, 1, "WIDE16NS No signal under boost", "", "X", 1, 0, "1 = fuel cut as if too lean, 0 = drive on without protection.")):
            a = BLOCK + o
            e = X.element("XDFCONSTANT", name, text + " $%04X." % a, ["WIDE16 option"], "0xC")
            SubElement(e, "EMBEDDEDDATA", mmedaddress="0x%X" % (a - START), mmedelementsizebits=str(8 * size), mmedtypeflags="0x00")
            for n, v in (("units", unit), ("decimalpl", str(dec)), ("outputtype", "1"), ("rangelow", "0.000000"), ("rangehigh", "%.6f" % hi)):
                SubElement(e, n).text = v
            X.math(e, eq)
            X.claim(range(a, a + size), name)
    return items


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("parts", nargs="*")
    p.add_argument("--on", metavar="FILE", action="append", help="put the option on this image, which has MAP16 or more in it already. Its calibration, MAP sensor and fuel cut stay")
    p.add_argument("--below", choices=["map16"] + [n for n, _ in OTHERS if module(n)], default=highest(), help="without --on: the highest option under this one (default %(default)s)")
    p.add_argument("--image", metavar="PART=FILE", action="append", help="an edited calibration on the unchanged program; PART is the original it was made from")
    p.add_argument("--sensor", metavar="V1=KPA1,V2=KPA2", help="without --on: two points of the data sheet of the MAP sensor, absolute pressure")
    p.add_argument("--cut", type=float, default=m16.CUT_KPA, help="without --on: fuel cut above this absolute pressure, kPa (default %(default)s)")
    p.add_argument("--pin", type=int, choices=(8, 7), default=8, help="8 = instead of the upstream sensor, closed loop works with it; 7 = instead of the downstream sensor (default %(default)s)")
    p.add_argument("--target", type=float, default=START_TARGET, metavar="LAMBDA", help="lambda that closed loop holds with pin 8 (default %(default)s)")
    p.add_argument("--wideband", default=LINE, metavar="V1=X1,V2=X2", help="two points of the analog output of the wideband controller, volts = AFR (petrol) or lambda (default %(default)s, Innovate)")
    p.add_argument("--lowest", type=float, default=START_LOWEST, metavar="V", help="below this voltage there is no signal (default %(default)s)")
    p.add_argument("--highest", type=float, default=START_HIGHEST, metavar="V", help="above this voltage there is no signal, for controllers that go to 5 V on an error (default %(default)s = no limit)")
    p.add_argument("--lean", type=float, default=START_LEAN, metavar="LAMBDA", help="too lean under boost (default %(default)s)")
    p.add_argument("--from", dest="kpa", type=float, default=m16.CUT_KPA, metavar="KPA", help="pressure from which that counts (default %(default)s)")
    p.add_argument("--seconds", type=float, default=START_SECONDS, help="time until the fuel is cut (default %(default)s)")
    p.add_argument("--no-signal", choices=("cut", "ignore"), default="cut", help="sensor without a signal under boost (default %(default)s)")
    p.add_argument("--out", default=os.path.join(ROOT, "build", "oem-fast-wide16"))
    k = p.parse_args()
    if k.on and (k.sensor or k.image or k.parts or k.cut != m16.CUT_KPA):
        p.error("--on takes these from the image")
    vasm, line = m16.find_vasm(), wideband_line(k.wideband)
    kw = dict(pin=k.pin, line=line, target=k.target, lean=k.lean, kpa=k.kpa, seconds=k.seconds, lowest=k.lowest, highest=k.highest, no_signal=k.no_signal == "cut")
    s = m16.sensor_line(k.sensor) if k.sensor else m16.STOCK
    os.makedirs(k.out, exist_ok=True)
    jobs, mine = [], "-WIDE16" + ("" if k.pin == 8 else "-PIN7")
    for f in k.on or []:
        rom = open(f, "rb").read()
        m16.block(rom)
        jobs.append((Path(f).stem + mine, m16.part_of(rom), rom, None))
    if not k.on:
        end = "" if m16.is_stock(s) else "-SENSOR-%d-KPA" % round(s["max"] * COUNT)
        jobs = [((Path(f).stem if f else part) + "-OEM-FAST-%s" % k.below.upper() + mine + end, part, None, f) for part, f in [(x, None) for x in k.parts] + [tuple(x.split("=", 1)) for x in k.image or []] or [(x, None) for v in BASES.values() for x in v]]
    summary = {}
    for name, part, rom, path in jobs:
        base, img = (rom, Image(part)) if rom else below(part, vasm, s, k.cut, path, k.below)
        new, sym, places = apply(base, img, vasm, **kw)
        with open(os.path.join(k.out, name + ".bin"), "wb") as f:
            f.write(new)
        m16.write_xdf(new, part, os.path.join(k.out, name + ".xdf"), items_for(new))
        summary[name] = dict(sha256=hashlib.sha256(new).hexdigest(), wideband=dict(line, lambda_at_0_V=round(lambda_of(0, line), 4), lambda_at_5_V=round(lambda_of(255, line), 4)), pin=k.pin, target=k.target, lean=k.lean, from_kpa=k.kpa, seconds=k.seconds, no_signal=k.no_signal,
                             code=["%04X-%04X" % (BLOCK, sym["END_BLOCK"] - 1), "%04X-%04X" % (CODE, sym["END_CODE"] - 1)], places=[dict(place=n, address="%04X" % a, old=o.hex(), new=b.hex()) for n, a, o, b in places if n != "NEW_CODE"])
        print("%s: option %d bytes, sensor on pin %d, 0 V = lambda %.3f, 5 V = lambda %.3f, sha256 %s" % (name, sym["END_BLOCK"] - BLOCK + sym["END_CODE"] - CODE, k.pin, lambda_of(0, line), lambda_of(255, line), summary[name]["sha256"]))
    with open(os.path.join(k.out, "report.json"), "w") as f:
        json.dump(summary, f, indent=1)


if __name__ == "__main__":
    main()
