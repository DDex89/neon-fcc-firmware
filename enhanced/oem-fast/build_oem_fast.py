#!/usr/bin/env python3
"""Builds the "OEM Fast" images: OEM Bugfix with faster arithmetic, same results.

    python3 enhanced/oem-fast/build_oem_fast.py                       # all images
    python3 enhanced/oem-fast/build_oem_fast.py 5007033 5269718
    python3 enhanced/oem-fast/build_oem_fast.py --image 5007033=build/edited/5007033-egr-knock.bin     # an edited calibration

Needs the rebuilt originals in build/ (tools/build.py) and vasm. Source: oem_fast.asm. Output: build/oem-fast/<part number>-OEM-FAST.bin
and a report; images are not committed. Without a test on a real controller; README.md says what is proven and how.
"""
import argparse
import hashlib
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [os.path.join(ROOT, "tools"), os.path.join(ROOT, "emulator"), os.path.join(ROOT, "enhanced", "tools"), os.path.join(ROOT, "enhanced", "oem-bugfix")]
from build import find_vasm  # noqa: E402
from build_oem_bugfix import build as build_bugfix, checksum, off  # noqa: E402
from fcc_emu import BASES, Image  # noqa: E402
from generate_xdf import parse_symbols  # noqa: E402

# name: first and last address in B4CC. The builder replaces these places completely; what the new code does not need becomes $FF
# (never reached: each piece ends with a return or a branch, or fills its place).
PLACES = dict(LOOKUP4=(0xFA9D, 0xFACE), SCALE_Y_BY_D=(0xFC0E, 0xFC3A), MAP_AXIS=(0xB3CA, 0xB436), MAP_EVEN=(0xB437, 0xB4BA), FILTERS_TPS=(0x897E, 0x89FE), FILTER_MAP=(0x89FF, 0x8A29),
              FILTERS_RPM=(0x8A2A, 0x8A94), FIND_CYLINDER=(0x7F35, 0x7F5B), PAST=(0x8B5C, 0x8B99))
# offsets inside a place whose bytes are addresses and differ between the code bases
MOVES = dict(MAP_AXIS=(2, 3, 10, 11), MAP_EVEN=(2, 3, 10, 11), FIND_CYLINDER=(11, 12, 27, 32), PAST=(36, 37))
NEW_CODE, NEW_CODE_LIMIT = 0xFDEC, 0xFF50              # behind the code of OEM Bugfix; $FF50 is the spare byte for the checksum
_ref = {}


def original(name):
    if not _ref:
        _ref["rom"] = Image("5007033").rom
    lo, hi = PLACES[name]
    return _ref["rom"][off(lo):off(hi) + 1]


def apply(rom, img, vasm, new_code=(NEW_CODE, NEW_CODE_LIMIT), skip=(), keep_interp=False):
    """rom: program with the original code at PLACES (minus skip); img gives the addresses of the code base."""
    at = {n: img.addr(lo) for n, (lo, hi) in PLACES.items() if n not in skip}
    for n, a in at.items():
        want = original(n)
        have = rom[off(a):off(a) + len(want)]
        assert all(w == h or k in MOVES.get(n, ()) for k, (w, h) in enumerate(zip(want, have))), "%s: %s at $%04X is not the original code" % (img.part, n, a)
    assert set(rom[off(new_code[0]):off(new_code[1])]) == {0xFF}, "%s: no free ROM at $%04X" % (img.part, new_code[0])
    word = lambda a: rom[off(a)] << 8 | rom[off(a) + 1]
    f, r = at["FILTERS_TPS"], at["FILTERS_RPM"]
    equ = dict({"AT_" + n: a for n, a in at.items()}, AT_NEW_CODE=new_code[0], AT_SCALE_Y_BY_A=img.addr(0xFACF), AT_PAST_NEGATIVE=img.addr(0x8BAE), INJ_TABLE=word(at["FIND_CYLINDER"] + 11),
               TPSF1=word(f + 4), TPSFL1=word(f + 9), TPSF2=word(f + 0x31), TPSFL2=word(f + 0x36), RPMFC1=word(r + 10), RPMFC2=word(r + 0x33))
    if "FILTER_MAP" in at:
        equ["FILTER_MAP"] = 1
    if keep_interp:
        equ["KEEP_INTERP"] = 1
    with tempfile.TemporaryDirectory() as d:
        src, lst, obj = (os.path.join(d, x) for x in ("a.asm", "a.lst", "a.bin"))
        with open(src, "w") as h:
            h.write("".join("%s equ $%04X\n" % (n, x) for n, x in equ.items()) + open(os.path.join(HERE, "oem_fast.asm")).read())
        subprocess.run([vasm, "-m68hc11", "-Fbin", "-quiet", "-L", lst, "-o", obj, src], check=True)
        code, sym = open(obj, "rb").read(), {k.upper(): v for k, v in parse_symbols(Path(lst)).items()}
    low = min(list(at.values()) + [new_code[0]])
    new, report, touched = bytearray(rom), [], set()

    def write(name, a, end, size):
        b = code[a - low:end - low]
        assert 0 < len(b) <= size, "%s: %s needs %d of %d bytes" % (img.part, name, len(b), size)
        assert len(b) == size or name in ("LOOKUP4", "MAP_AXIS", "FILTERS_TPS", "FILTERS_RPM"), name
        r = set(range(a, a + size))
        assert not r & touched
        touched.update(r)
        new[off(a):off(a) + size] = b + b"\xff" * (size - len(b))
        report.append((name, a, len(b), size))

    for n, a in at.items():
        write(n, a, sym["END_" + n], len(original(n)))
    write("NEW_CODE", new_code[0], sym["END_NEW_CODE"], sym["END_NEW_CODE"] - new_code[0])
    assert sym["END_NEW_CODE"] <= new_code[1], "%s: new code ends at $%04X" % (img.part, sym["END_NEW_CODE"])
    c = 0xFF50
    new[off(c)] = (new[off(c)] + rom[off(0xB805)] - checksum(new)) & 255
    touched.add(c)
    assert checksum(new) == rom[off(0xB805)] and new[off(0xFFD6):] == rom[off(0xFFD6):] and len(new) == len(rom)
    assert all(x == y or k + 0x1200 in touched for k, (x, y) in enumerate(zip(rom, new)))
    return bytes(new), report, sym


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("parts", nargs="*")
    p.add_argument("--out", default=os.path.join(ROOT, "build", "oem-fast"))
    p.add_argument("--image", metavar="PART=FILE", action="append", help="an edited calibration on the unchanged program; PART is the original it was made from")
    k = p.parse_args()
    jobs = [(x, None) for x in k.parts] + [tuple(x.split("=", 1)) for x in k.image or []] or [(x, None) for v in BASES.values() for x in v]
    os.makedirs(k.out, exist_ok=True)
    vasm, summary = find_vasm(), {}
    for part, path in jobs:
        old = Image(part, path)
        base, _ = build_bugfix(part, vasm, path)
        image, report, _ = apply(base, old, vasm)
        name = Path(path).stem if path else part
        with open(os.path.join(k.out, name + "-OEM-FAST.bin"), "wb") as f:
            f.write(image)
        summary[name] = dict(sha256=hashlib.sha256(image).hexdigest(), changed_bytes=sum(x != y for x, y in zip(old.rom, image)), places=[dict(place=n, address="%04X" % a, used=u, size=s) for n, a, u, s in report])
        print("%s: %d bytes changed, new code %d bytes, sha256 %s" % (name, summary[name]["changed_bytes"], report[-1][2], summary[name]["sha256"]))
    with open(os.path.join(k.out, "report.json"), "w") as f:
        json.dump(summary, f, indent=1)


if __name__ == "__main__":
    main()
